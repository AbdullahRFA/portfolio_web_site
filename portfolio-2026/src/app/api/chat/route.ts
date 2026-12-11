import { NextResponse, type NextRequest } from "next/server";
import { classifyChatQuestion, type PortfolioCatalogType } from "../../../lib/chat/offlineFaq";
import {
  embedQuestion,
  generateGeneralAnswer,
  generatePortfolioAnswer,
  type RetrievedPortfolioSource,
} from "../../../lib/chat/gemini";
import { createSupabaseAdminClient } from "../../../lib/supabaseServer";
import skillsCatalog from "../../../data/skillsCatalog.json";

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
      if (chunkCount >= 3) continue;
      existing.content = `${existing.content}\n${row.content}`;
      chunksPerSource.set(key, chunkCount + 1);
      continue;
    }
    if (grouped.size >= 12) break;
    grouped.set(key, { ...row });
    chunksPerSource.set(key, 1);
  }

  return [...grouped.values()];
}

function serializeCatalogRow(row: Record<string, unknown>) {
  return Object.entries(row)
    .filter(([key, value]) => key !== "id" && value != null && value !== "")
    .map(([key, value]) => `${key}: ${typeof value === "string" ? value : JSON.stringify(value)}`)
    .join("\n");
}

async function loadCompleteCatalog(catalogType: Exclude<PortfolioCatalogType, "overview">) {
  if (catalogType === "skill") {
    return skillsCatalog.map((category) => ({
      source_type: "skill",
      title: category.title,
      content: [
        category.description,
        `Skills: ${category.skills.map((skill) => `${skill.name} (${skill.level})`).join(", ")}`,
      ].join("\n"),
      source_path: "/#skills",
      similarity: 1,
    } satisfies RetrievedPortfolioSource));
  }

  const adminClient = createSupabaseAdminClient();
  const queries = {
    project: () => adminClient.from("projects").select("id, title, description, category, tech_stack").order("created_at", { ascending: false }),
    certification: () => adminClient.from("certifications").select("id, title, description, issuer, issue_date, expire_date, platform, tags").order("title"),
    experience: () => adminClient.from("experiences").select("id, role, company, location, period, description, tags"),
    education: () => adminClient.from("education").select("id, institution, degree, date, description, cgpa, skills"),
    blog: () => adminClient.from("blogs").select("slug, title, excerpt, category, date"),
  } as const;
  const { data, error } = await queries[catalogType]();
  if (error) throw error;

  return (data ?? []).map((row) => {
    const record = row as unknown as Record<string, unknown>;
    const title = catalogType === "experience"
      ? `${String(record.role ?? "Experience")} at ${String(record.company ?? "")}`.trim()
      : catalogType === "education"
        ? `${String(record.degree ?? "Education")} at ${String(record.institution ?? "")}`.trim()
        : String(record.title ?? "Portfolio entry");
    const sourcePath = catalogType === "experience" || catalogType === "education"
      ? "/#about"
      : catalogType === "certification" ? "/#certifications"
        : catalogType === "blog" ? "/#blog" : "/#projects";
    return {
      source_type: catalogType,
      title,
      content: serializeCatalogRow(record),
      source_path: sourcePath,
      similarity: 1,
    } satisfies RetrievedPortfolioSource;
  });
}

async function loadPortfolioOverview() {
  const catalogTypes: Array<Exclude<PortfolioCatalogType, "overview" | "blog">> = [
    "project",
    "skill",
    "certification",
    "experience",
    "education",
  ];
  const catalogs = await Promise.all(catalogTypes.map(loadCompleteCatalog));
  const profile: RetrievedPortfolioSource = {
    source_type: "profile",
    title: "About Abdullah Nazmus Sakib",
    content: "Abdullah Nazmus Sakib is a Computer Science and Engineering graduate from Jahangirnagar University. His portfolio focuses on full-stack and mobile application development, AI/ML and LLM engineering, and software quality assurance. He is available for Software Engineering internship opportunities.",
    source_path: "/#about",
    similarity: 1,
  };
  const allEntries = [profile, ...catalogs.flat()];
  const sections = new Map<string, RetrievedPortfolioSource>();

  for (const entry of allEntries) {
    const section = sections.get(entry.source_type);
    if (section) {
      section.content += `\n\n${entry.title}\n${entry.content}`;
    } else {
      sections.set(entry.source_type, {
        ...entry,
        title: entry.source_type === "profile" ? "About and profile" : `${entry.source_type[0].toUpperCase()}${entry.source_type.slice(1)} overview`,
      });
    }
  }

  return [...sections.values()];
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

  const route = classifyChatQuestion(question);
  if (route.kind === "faq") {
    return NextResponse.json({
      answer: route.faq.answer,
      kind: "faq",
      sources: route.faq.href ? [{ title: route.faq.title, href: route.faq.href }] : [],
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "AI answers are not configured yet. Common portfolio FAQs still work offline." },
      { status: 503 },
    );
  }

  try {
    if (route.kind === "general") {
      const answer = await generateGeneralAnswer(question);
      return NextResponse.json({ answer, kind: "general", sources: [] });
    }

    if (route.catalogType === "overview") {
      const sources = await loadPortfolioOverview();
      const answer = await generatePortfolioAnswer(question, sources, {
        ownerOverview: true,
        maxOutputTokens: 750,
      });
      return NextResponse.json({
        answer,
        kind: "portfolio",
        sources: sources.map(({ title, source_path }) => ({ title, href: source_path })),
      });
    }

    if (route.catalogType) {
      const sources = await loadCompleteCatalog(route.catalogType);
      if (!sources.length) {
        return NextResponse.json({
          answer: `There is no ${route.catalogType} information published in the portfolio right now.`,
          kind: "portfolio",
          sources: [],
        });
      }
      const answer = await generatePortfolioAnswer(question, sources, {
        includeEverySource: true,
        catalogType: route.catalogType,
        maxOutputTokens: route.catalogType === "skill"
          ? 2400
          : Math.min(3000, Math.max(700, sources.length * 100)),
      });
      const section = sources[0].source_path;
      return NextResponse.json({
        answer,
        kind: "portfolio",
        sources: [{ title: "View portfolio section", href: section }],
      });
    }

    const embedding = await embedQuestion(question);
    const adminClient = createSupabaseAdminClient();
    const { data, error } = await adminClient.rpc("match_portfolio_knowledge", {
      query_embedding: embedding,
      match_count: 32,
      match_threshold: 0.3,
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
