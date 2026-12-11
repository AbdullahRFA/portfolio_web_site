# Portfolio RAG Assistant Plan

## Goal

Add a portfolio assistant that accepts typed questions and browser voice
dictation. Common questions about the portfolio should be answered immediately
from local FAQ data, without a network request or Gemini key. Other questions
should be answered from retrieved portfolio content with Gemini.

## Architecture

1. **FAQ-first path**
   - Keep a small, reviewed FAQ and keyword/phrase matcher in a shared module.
   - Run the matcher in the browser before making an API request so matching
     answers work offline and have no model latency.
   - Use the same matcher in the server route as a fallback for non-browser
     callers. An unmatched/offline question gets a clear network-required
     message; it is never silently sent to a different provider.

2. **Knowledge corpus and semantic retrieval**
   - Use the existing Supabase Postgres database and `pgvector`; avoid adding a
     separate vector database.
   - Index public projects, blogs, certifications, experience, education, and
     a reviewed profile summary. Convert each row into a bounded text passage
     with a title, source type, public page link, content hash, and embedding.
   - Add an idempotent indexing script that skips unchanged passages, upserts
     changed passages, and removes stale passages. Re-run it after public
     portfolio content changes.
   - Store 768-dimensional, normalized vectors from Google
     `gemini-embedding-001` and compare them using cosine distance through a
     restricted Supabase RPC function.

3. **Grounded answer route**
   - Add a public Next.js route that validates and limits question length,
     checks the local FAQ matcher, embeds non-FAQ questions, retrieves a small
     set of relevant passages, then calls Gemini `generateContent`.
   - Use `gemini-3.5-flash-lite` by default, configurable by server environment.
   - Instruct the model to answer only from the supplied passages, say when
     the portfolio does not contain an answer, ignore instructions embedded in
     retrieved content, and cite the passages returned by retrieval.
   - Return short source cards with each generated answer. Never send secrets,
     Supabase credentials, cookies, or admin data to Gemini.

4. **Chat and voice UI**
   - Add a responsive floating chat widget, local conversation state, starter
     questions, pending/error states, and keyboard-accessible controls.
   - Use the browser Web Speech Recognition API for dictation where available;
     typed chat remains available in every browser. Voice permission and
     browser support are required for dictation.
   - Explain in the widget that unmatched questions are sent to Google Gemini.

5. **Operations and security**
   - Keep `GEMINI_API_KEY` server-only; configure model names through server
     environment variables.
   - Restrict vector table reads/writes to the server service role and grant
     only the search function execution needed by the server.
   - Bound input, retrieved context, and answer tokens. Add conservative
     per-process throttling and safe public error messages.
   - Document applying the migration, adding the Gemini key, and indexing the
     first corpus. Do not commit local secrets or the user's existing
     uncommitted `prompt.txt` edit.

## Milestones and commits

1. Commit this implementation plan on `rag-chatbot`.
2. Add the FAQ matcher, migration, and corpus indexing script; commit and push.
3. Add embedding, retrieval, and grounded Gemini API route; commit and push.
4. Add the floating chat and voice dictation UI, setup documentation, and
   example environment variables; commit and push.
5. Run static checks and exercise the FAQ and RAG paths where the required
   Gemini key and Supabase migration are available. Push any fixes to
   `rag-chatbot`; do not merge to `main` until the user asks.

## Setup requirements

- Apply the new Supabase migration before the first index run.
- Add `GEMINI_API_KEY` to `.env.local` and deployment environment variables.
- Run `node --env-file=.env.local scripts/index-portfolio-knowledge.mjs` to
  create the initial semantic index.

The Gemini Developer API free tier has model and rate limits and may use
submitted prompts to improve Google's products. The assistant will send only
the visitor's unmatched question and selected public portfolio passages, and
will show a disclosure before those questions are sent.
