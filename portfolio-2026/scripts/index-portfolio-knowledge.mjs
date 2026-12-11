import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const GOOGLE_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;
const CHUNK_WORDS = 180;
const CHUNK_OVERLAP_WORDS = 24;
const UPSERT_BATCH_SIZE = 32;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const geminiApiKey = process.env.GEMINI_API_KEY;

if (!supabaseUrl || !supabaseKey || !geminiApiKey) {
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY), and GEMINI_API_KEY before indexing.",
  );
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function plainText(value) {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map(plainText).filter(Boolean).join("; ");
  if (typeof value === "object") return Object.entries(value).map(([key, item]) => `${key}: ${plainText(item)}`).join("; ");
  return String(value).trim();
}

function splitIntoChunks(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  const step = CHUNK_WORDS - CHUNK_OVERLAP_WORDS;

  for (let start = 0; start < words.length; start += step) {
    const chunk = words.slice(start, start + CHUNK_WORDS).join(" ").trim();
    if (chunk) chunks.push(chunk);
    if (start + CHUNK_WORDS >= words.length) break;
  }

  return chunks;
}

function documentChunks(sourceType, sourceId, title, sourcePath, fields) {
  const body = Object.entries(fields)
    .map(([label, value]) => {
      const text = plainText(value);
      return text ? `${label}: ${text}` : "";
    })
    .filter(Boolean)
    .join("\n");
  const fullText = `Title: ${title}\n${body}`.trim();

  return splitIntoChunks(fullText).map((content, index) => {
    const id = `${sourceType}:${sourceId}:${index}`;
    const contentHash = createHash("sha256").update(`${title}\n${content}`).digest("hex");
    return { id, source_type: sourceType, title, content, source_path: sourcePath, content_hash: contentHash };
  });
}

async function fetchRows(table, columns) {
  const rows = [];
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from(table).select(columns).range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Could not read ${table}: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }

  return rows;
}

async function loadDocuments() {
  const [projects, blogs, certifications, experiences, education] = await Promise.all([
    fetchRows("projects", "id, title, description, long_description, category, tech_stack"),
    fetchRows("blogs", "slug, title, excerpt, content, category, date"),
    fetchRows("certifications", "id, title, description, issuer, issue_date, expire_date, platform, tags"),
    fetchRows("experiences", "id, role, company, location, period, description, tags"),
    fetchRows("education", "id, institution, degree, date, description, cgpa, skills"),
  ]);
  const skills = JSON.parse(await readFile(new URL("../src/data/skillsCatalog.json", import.meta.url), "utf8"));

  const documents = [
    ...projects.flatMap((row) => documentChunks("project", row.id, row.title, "/#projects", {
      description: row.description,
      details: row.long_description,
      category: row.category,
      technologies: row.tech_stack,
    })),
    ...blogs.flatMap((row) => documentChunks("blog", row.slug, row.title, "/#blog", {
      excerpt: row.excerpt,
      article: row.content,
      category: row.category,
      date: row.date,
    })),
    ...certifications.flatMap((row) => documentChunks("certification", row.id, row.title, "/#certifications", {
      description: row.description,
      issuer: row.issuer,
      issueDate: row.issue_date,
      expiration: row.expire_date,
      platform: row.platform,
      skills: row.tags,
    })),
    ...experiences.flatMap((row) => documentChunks("experience", row.id, `${row.role} at ${row.company}`, "/#about", {
      location: row.location,
      period: row.period,
      description: row.description,
      skills: row.tags,
    })),
    ...education.flatMap((row) => documentChunks("education", row.id, `${row.degree} at ${row.institution}`, "/#about", {
      date: row.date,
      description: row.description,
      CGPA: row.cgpa,
      skills: row.skills,
    })),
    ...skills.flatMap((row, index) => documentChunks("skill", String(index), row.title, "/#skills", {
      description: row.description,
      technologies: row.skills.map((skill) => `${skill.name} (${skill.level})`),
    })),
    ...documentChunks("profile", "abdullah-nazmus-sakib", "Abdullah Nazmus Sakib", "/#about", {
      background: "Computer Science and Engineering graduate from Jahangirnagar University with a CGPA of 3.67 out of 4.00.",
      focus: "Full-stack and mobile application development, AI/ML and LLM engineering, and software quality assurance.",
      availability: "Available for Software Engineering internship opportunities.",
    }),
  ];

  return documents;
}

function normalizeEmbedding(values) {
  if (!Array.isArray(values) || values.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(`Gemini returned an invalid embedding dimension; expected ${EMBEDDING_DIMENSIONS}.`);
  }
  const magnitude = Math.sqrt(values.reduce((total, value) => total + value * value, 0));
  if (!magnitude) throw new Error("Gemini returned an empty embedding.");
  return values.map((value) => value / magnitude);
}

async function embedDocument(content) {
  const response = await fetch(`${GOOGLE_API_BASE}/${EMBEDDING_MODEL}:embedContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": geminiApiKey,
    },
    body: JSON.stringify({
      model: `models/${EMBEDDING_MODEL}`,
      content: { parts: [{ text: content }] },
      taskType: "RETRIEVAL_DOCUMENT",
      outputDimensionality: EMBEDDING_DIMENSIONS,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Gemini embedding request failed (${response.status}): ${data.error?.message || "unknown error"}`);
  }
  return normalizeEmbedding(data.embedding?.values);
}

async function embedBatch(batch) {
  const records = [];
  const concurrency = 4;

  for (let offset = 0; offset < batch.length; offset += concurrency) {
    const group = batch.slice(offset, offset + concurrency);
    records.push(...await Promise.all(group.map(async (document) => ({
      ...document,
      embedding: await embedDocument(document.content),
      updated_at: new Date().toISOString(),
    }))));
  }

  return records;
}

async function loadExistingHashes() {
  const existing = new Map();
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("portfolio_knowledge")
      .select("id, content_hash")
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Could not read the knowledge index: ${error.message}`);
    for (const row of data ?? []) existing.set(row.id, row.content_hash);
    if (!data || data.length < pageSize) break;
  }

  return existing;
}

async function main() {
  const documents = await loadDocuments();
  const existing = await loadExistingHashes();
  const wantedIds = new Set(documents.map((document) => document.id));
  const changed = documents.filter((document) => existing.get(document.id) !== document.content_hash);
  const staleIds = [...existing.keys()].filter((id) => !wantedIds.has(id));

  for (let offset = 0; offset < changed.length; offset += UPSERT_BATCH_SIZE) {
    const batch = changed.slice(offset, offset + UPSERT_BATCH_SIZE);
    const records = await embedBatch(batch);
    const { error } = await supabase.from("portfolio_knowledge").upsert(records, { onConflict: "id" });
    if (error) throw new Error(`Could not save an indexed batch: ${error.message}`);
    console.log(`Indexed ${Math.min(offset + batch.length, changed.length)} / ${changed.length} changed passages.`);
  }

  for (let offset = 0; offset < staleIds.length; offset += 100) {
    const { error } = await supabase.from("portfolio_knowledge").delete().in("id", staleIds.slice(offset, offset + 100));
    if (error) throw new Error(`Could not remove stale passages: ${error.message}`);
  }

  console.log(`Knowledge index ready: ${documents.length} passages (${changed.length} updated, ${staleIds.length} removed).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Knowledge indexing failed.");
  process.exitCode = 1;
});
