import { NextResponse, type NextRequest } from "next/server";
import { isProjectCatalogQuestion, matchOfflineFaq } from "../../../lib/chat/offlineFaq";
import {
  embedQuestion,
  generatePortfolioAnswer,
  type RetrievedPortfolioSource,
} from "../../../lib/chat/gemini";
import { createSupabaseAdminClient } from "../../../lib/supabaseServer";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_QUESTION_LENGTH = 500;
const MAX_REQUEST_BYTES = 4096;
const RATE_LIMIT = 12;
const RATE_WINDOW_MS = 60_000;
const rateLimitBuckets = new Map<string, number[]>();

function isRateLimited(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientIp = forwardedFor || request.headers.get("x-real-ip") || "unknown";
  const now = Date.now();
  const recentRequests = (rateLimitBuckets.get(clientIp) ?? []).filter(
    (timestamp) => now - timestamp < RATE_WINDOW_MS,
  );

  if (recentRequests.length >= RATE_LIMIT) {
    rateLimitBuckets.set(clientIp, recentRequests);
    return true;
  }

  recentRequests.push(now);
  rateLimitBuckets.set(clientIp, recentRequests);

  if (rateLimitBuckets.size > 5000) {
    for (const [ip, timestamps] of rateLimitBuckets) {
      if (!timestamps.some((timestamp) => now - timestamp < RATE_WINDOW_MS)) {
        rateLimitBuckets.delete(ip);
      }
    }
  }

  return false;
}

function groupSources(rows: RetrievedPortfolioSource[]) {
  const grouped = new Map<string, RetrievedPortfolioSource>();
  const chunksPerSource = new Map<string, number>();

  for (const row of rows) {
    const key = `${row.source_type}:${row.source_path}:${row.title}`;
    const existing = grouped.get(key);
    if (existing) {
      const chunkCount = chunksPerSource.get(key) ?? 1;
      if (chunkCount >= 2) continue;
      existing.content = `${existing.content}\n${row.content}`;
      chunksPerSource.set(key, chunkCount + 1);
      continue;
    }
    if (grouped.size >= 4) break;
    grouped.set(key, { ...row });
    chunksPerSource.set(key, 1);
  }

  return [...grouped.values()];
}

export async function POST(request: NextRequest) {
  if (isRateLimited(request)) {
    return NextResponse.json(
      { error: "Please wait a moment before sending another question." },
      { status: 429 },
    );
  }

  let payload: { question?: unknown };
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: "The question is too large." }, { status: 413 });
    }
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Send a valid JSON question." }, { status: 400 });
    }
    payload = parsed as { question?: unknown };
  } catch {
    return NextResponse.json({ error: "Send a valid JSON question." }, { status: 400 });
  }

  const question = typeof payload.question === "string" ? payload.question.trim() : "";
  if (!question || question.length > MAX_QUESTION_LENGTH) {
    return NextResponse.json(
      { error: `Enter a question up to ${MAX_QUESTION_LENGTH} characters.` },
      { status: 400 },
    );
  }

  if (isProjectCatalogQuestion(question)) {
    try {
      const adminClient = createSupabaseAdminClient();
      const { data: projects, error } = await adminClient
        .from("projects")
        .select("title, description, category")
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (!projects?.length) {
        return NextResponse.json({
          answer: "There are no projects published in the portfolio right now.",
          kind: "catalog",
          sources: [{ title: "Projects section", href: "/#projects" }],
        });
      }

      const projectList = projects.map((project, index) => {
        const title = typeof project.title === "string" ? project.title.trim() : "Untitled project";
        const description = typeof project.description === "string"
          ? project.description.replace(/\s+/g, " ").trim()
          : "";
        const summary = description.length > 180 ? `${description.slice(0, 177).trimEnd()}…` : description;
        const category = typeof project.category === "string" ? project.category.trim() : "";
        const detail = [category, summary].filter(Boolean).join(" · ");
        return `${index + 1}. **${title}**${detail ? ` — ${detail}` : ""}`;
      });

      return NextResponse.json({
        answer: `Here are all ${projects.length} projects currently published in the portfolio:\n\n${projectList.join("\n")}`,
        kind: "catalog",
        sources: [{ title: "Projects section", href: "/#projects" }],
      });
    } catch (error) {
      console.error("Portfolio project catalog lookup failed", {
        name: error instanceof Error ? error.name : "UnknownError",
      });
      return NextResponse.json(
        { error: "The project list is temporarily unavailable. Please try again." },
        { status: 503 },
      );
    }
  }

  const faq = matchOfflineFaq(question);
  if (faq) {
    return NextResponse.json({
      answer: faq.answer,
      kind: "faq",
      sources: faq.href ? [{ title: faq.title, href: faq.href }] : [],
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "AI answers are not configured yet. Common portfolio FAQs still work offline." },
      { status: 503 },
    );
  }

  try {
    const embedding = await embedQuestion(question);
    const adminClient = createSupabaseAdminClient();
    const { data, error } = await adminClient.rpc("match_portfolio_knowledge", {
      query_embedding: embedding,
      match_count: 8,
      match_threshold: 0.32,
    });

    if (error) {
      console.error("Portfolio knowledge retrieval failed", { code: error.code });
      return NextResponse.json(
        { error: "The portfolio knowledge base is unavailable. Please try again later." },
        { status: 503 },
      );
    }

    const sources = groupSources((data ?? []) as RetrievedPortfolioSource[]);
    if (!sources.length) {
      return NextResponse.json({
        answer: "I couldn’t find enough information about that in the portfolio. Try asking about Abdullah’s projects, skills, experience, education, or certifications.",
        kind: "no_match",
        sources: [],
      });
    }

    const answer = await generatePortfolioAnswer(question, sources);
    return NextResponse.json({
      answer,
      kind: "rag",
      sources: sources.map(({ title, source_path }) => ({ title, href: source_path })),
    });
  } catch (error) {
    console.error("Portfolio assistant request failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "The portfolio assistant is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
}
