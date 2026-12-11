<div align="center">

# Abdullah Nazmus Sakib — Portfolio

**A data-driven portfolio for software engineering, full-stack development, AI/ML, and quality engineering.**

[![Next.js](https://img.shields.io/badge/Next.js-16.2.9-000000?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.4-149ECA?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Database%20%7C%20Auth%20%7C%20Storage-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Gemini](https://img.shields.io/badge/Google%20Gemini-RAG-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/gemini-api)

[Repository](https://github.com/AbdullahRFA/portfolio_web_site) · [Features](#features) · [Architecture](#architecture) · [Getting Started](#getting-started)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Supabase Setup](#supabase-setup)
- [Admin Account Setup](#admin-account-setup)
- [Portfolio Assistant Setup](#portfolio-assistant-setup)
- [Project Structure](#project-structure)
- [API Routes](#api-routes)
- [Available Commands](#available-commands)
- [Security and Privacy](#security-and-privacy)
- [Deployment](#deployment)
- [Contributing](#contributing)

---

## Overview

This repository contains Abdullah Nazmus Sakib’s portfolio website and its administration tools. The public site presents profile and education information, experience, projects, technical skills, certifications, technical articles, a guestbook, contact options, and downloadable resume versions.

Most public content is stored in Supabase and can be maintained from the protected admin area. The technical skills grid is shared from a checked-in JSON catalog so the website and assistant use the same skill list. A portfolio-focused assistant supports local FAQ answers, Gemini responses, portfolio retrieval, voice input, and spoken replies.

The Next.js application is in the `portfolio-2026/` directory at the repository root. Run package and application commands from that directory.

## Features

### Public portfolio

- Responsive single-page portfolio with Home, About, Projects, Skills, Certifications, Blog, Guestbook, and Contact sections.
- Project cards with category filtering, technology tags, and project detail views.
- About section populated with education and experience records from Supabase.
- Technical Skills Bento grid backed by the shared `src/data/skillsCatalog.json` catalog.
- Certification and blog showcases populated from Supabase.
- Visitor counter, guestbook, and contact form. Contact submissions are stored in Supabase; an email notification is sent when `RESEND_API_KEY` is configured.
- Resume menu that loads available display names, previews selected PDFs, and downloads through short-lived signed links.

### Protected admin area

Admin access is provisioned by a super admin; there is no public account registration. The admin console supports managing:

- Home page introduction, roles, and primary links.
- Projects, experience, education, blogs, certifications, and guestbook entries.
- Contact messages and the resume library, including multiple PDF uploads, display-name edits, replacements, and deletions.
- Admin accounts and roles. Super admins can create, edit, and remove accounts.
- Password changes and password recovery.

Newly provisioned accounts receive a temporary password and must change it after signing in. The username is the account email address.

> **Skills data note:** The public Skills grid and RAG assistant use `src/data/skillsCatalog.json`. The Admin Skills page stores records in the Supabase `skills` table; those records do not currently replace the public JSON catalog.

### Portfolio assistant

- Common, reviewed FAQs are matched in the browser and can work without a network request or Gemini key.
- General questions are routed to Gemini with owner and skills context; replies are kept focused on Abdullah’s portfolio.
- Portfolio questions use semantic search over indexed public portfolio content and include source links where available.
- Requests for a complete category load the full category before generating the answer, rather than relying on only the nearest vector matches.
- Supports typed questions, browser speech recognition for voice input, and browser speech synthesis with a **Listen / Stop** control for each assistant reply.
- The interface discloses that non-FAQ questions are sent to Google Gemini.

## Technology Stack

| Area | Technology |
| --- | --- |
| Web framework | Next.js 16 App Router |
| UI | React 19, TypeScript 5, Tailwind CSS 4, Framer Motion |
| Database and authentication | Supabase PostgreSQL, Supabase Auth, `@supabase/ssr`, `@supabase/supabase-js` |
| File storage | Supabase Storage with a private PDF resume bucket and signed preview/download routes |
| Portfolio assistant | Google Gemini API, `gemini-3.5-flash-lite` by default |
| Embeddings and retrieval | `gemini-embedding-001`, PostgreSQL `pgvector`, cosine similarity search |
| Email notifications | Resend (optional) |
| Browser voice | Web Speech Recognition and Speech Synthesis APIs where supported |
| Hosting | Compatible with Vercel and other Next.js hosting platforms |

## Architecture

```mermaid
flowchart LR
  Visitor[Visitor browser] --> Next[Next.js portfolio]
  Next --> PublicData[(Supabase public portfolio data)]
  Next --> Admin[Protected admin routes]
  Admin --> Auth[Supabase Auth]
  Admin --> Data[(Supabase PostgreSQL)]
  Admin --> Storage[Private resume storage]
  Next --> Chat[Chat API]
  Chat --> Router{Question route}
  Router -->|FAQ| Local[Local FAQ matcher]
  Router -->|General| Gemini[Google Gemini]
  Router -->|Portfolio| Search[pgvector retrieval]
  Search --> Knowledge[(Private portfolio knowledge index)]
  Search --> Gemini
  Chat --> BrowserVoice[Browser speech APIs]
  Next --> Resend[Resend email notification]
```

Public content reads use the Supabase client. Admin operations use an authenticated session and server-side authorization checks. The Gemini key and Supabase secret key are used only on the server. The portfolio knowledge index is private; only the server-side chat route can query it.

## Getting Started

### Prerequisites

- Node.js **20.9 or newer** and npm.
- A Supabase project with the portfolio’s base content tables. This repository contains feature migrations, but does not include a full initial schema/data dump for a blank Supabase project.
- A Google AI Studio API key for Gemini answers, embeddings, and portfolio retrieval. The local FAQ path works without it.

### Install and run

```bash
git clone https://github.com/AbdullahRFA/portfolio_web_site.git
cd portfolio_web_site/portfolio-2026
npm ci
cp .env.example .env.local
```

Fill in the Supabase values in `.env.local`, complete the database setup below, and start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

Create `.env.local` in `portfolio-2026/`. It is ignored by Git; never commit actual credentials.

| Variable | Required | Purpose |
| --- | :---: | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Public Supabase key used by browser/server clients. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is accepted as a fallback by the client helper. |
| `NEXT_PUBLIC_SITE_URL` | Yes for auth links | Base URL used to build local and deployed authentication links. Use `http://localhost:3000` locally. |
| `SUPABASE_SECRET_KEY` | Admin/server features | Server-only key for admin account management, private storage operations, and portfolio indexing/retrieval. Legacy `SUPABASE_SERVICE_ROLE_KEY` is accepted as a fallback. |
| `SUPER_ADMIN_EMAIL` | Admin bootstrap | Email address of the initial super admin. |
| `GEMINI_API_KEY` | AI features | Server-only Gemini API key. Do not add the `NEXT_PUBLIC_` prefix. |
| `GEMINI_CHAT_MODEL` | No | Gemini answer model. Defaults to `gemini-3.5-flash-lite`. |
| `GEMINI_EMBEDDING_MODEL` | No | Gemini embedding model. Defaults to `gemini-embedding-001`. |
| `RESEND_API_KEY` | No | Enables email notifications for contact form submissions. The message is still stored when this key is absent. |

Use `.env.example` as the current template. Add each secret to the matching production environment as well as local development when required.

## Supabase Setup

The website expects existing portfolio tables for projects, blogs, certifications, experiences, education, contact messages, guestbook entries, and resume records. Apply the SQL migrations in `supabase/migrations/` in chronological order using the Supabase SQL Editor or Supabase CLI:

| Migration | Purpose |
| --- | --- |
| `202612110001_disable_public_auth_signup.sql` | Adds an Auth trigger that rejects public account registration. |
| `202612110002_invite_token_auth_signup.sql` | Allows one-time, server-authorized admin invitations while keeping public registration closed. Apply after the first migration; it replaces the initial trigger function. |
| `202612110003_resume_library.sql` | Creates the public resume-name table and private PDF storage bucket (25 MB per file). |
| `202612120001_portfolio_knowledge.sql` | Enables `pgvector`, creates the private knowledge table, and adds the similarity-search function. |
| `202612130001_expand_portfolio_knowledge_search.sql` | Expands the similarity-search limit for broader portfolio answers. |

The RAG migrations use the `vector` extension and grant knowledge-index access to the Supabase `service_role` only. Do not expose a server key in browser code.

For Auth redirects, configure the local callback (`http://localhost:3000/auth/callback`) and the deployed callback (`https://your-domain.example/auth/callback`) in Supabase Auth URL Configuration. Disable **Allow new users to sign up** in Supabase Auth settings as additional protection.

## Admin Account Setup

1. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (or the legacy service-role variable), `SUPER_ADMIN_EMAIL`, and `NEXT_PUBLIC_SITE_URL` in `.env.local`.
2. Apply the first two Auth migrations above before provisioning an account.
3. Create or reset the configured super-admin account:

   ```bash
   node --env-file=.env.local scripts/bootstrap-super-admin.mjs
   ```

4. Save the temporary password printed by the script. It is shown only once. Sign in at [http://localhost:3000/admin/login](http://localhost:3000/admin/login) and change the password when prompted.
5. Create additional admin accounts from **Admin Accounts** in the console. Share temporary credentials privately.

The bootstrap script resets the configured account’s password when that account already exists, so run it only when you intend to provision or reset the super-admin account.

## Portfolio Assistant Setup

1. Create an API key in [Google AI Studio](https://aistudio.google.com/api-keys) and set `GEMINI_API_KEY` locally and in deployment settings.
2. Apply both RAG migrations listed above.
3. Build or refresh the knowledge index:

   ```bash
   node --env-file=.env.local scripts/index-portfolio-knowledge.mjs
   ```

The indexer reads public projects, blogs, certifications, experience, education, a profile summary, and the shared skills catalog. It embeds content with `gemini-embedding-001`, updates changed passages, and removes stale ones. Run it again after updating portfolio content or `src/data/skillsCatalog.json`.

### Assistant request flow

1. The client checks the offline FAQ matcher. A match is answered locally without calling the chat API.
2. General questions go to Gemini with a short portfolio-owner and skills context.
3. Portfolio questions are embedded and matched against the private Supabase knowledge index. The retrieved public passages and the question are sent to Gemini to produce a grounded answer.
4. Complete-category questions (for example, listing all projects, skills, or certifications) load the full category and pass it to Gemini so it can include every entry.

The free Gemini tier has usage and data-use terms that may differ from paid usage. Review [Google’s current Gemini API pricing and data-use terms](https://ai.google.dev/gemini-api/docs/pricing) before production use. The chat advises visitors not to submit sensitive information. Conversation history is not persisted by this application.

## Project Structure

```text
portfolio-2026/
├── src/
│   ├── app/                  # Public page, admin routes, route handlers, auth callback
│   ├── components/           # Portfolio sections, admin UI, chat widget
│   ├── data/                 # Shared skills catalog used by the UI and assistant
│   └── lib/                  # Supabase clients, auth helpers, chat routing and Gemini calls
├── scripts/                  # Super-admin bootstrap and portfolio knowledge indexer
├── supabase/migrations/      # Auth, resume library, and RAG migrations
├── docs/                     # RAG implementation plan
├── public/                   # Static assets
├── .env.example              # Environment variable template
└── package.json
```

## API Routes

| Route | Purpose |
| --- | --- |
| `POST /api/chat` | Routes offline FAQ, general Gemini answers, and portfolio RAG requests. |
| `POST /api/contact` | Validates and stores contact messages; optionally sends a Resend notification. |
| `GET /api/projects` | Returns project records. Admin-only `POST` creates a project. |
| `GET /api/resumes` | Returns public resume display names. |
| `/api/resumes/[id]/preview` | Creates a short-lived URL to preview a private PDF. |
| `/api/resumes/[id]/download` | Creates a short-lived download URL for a private PDF. |
| `/api/admin/resumes` | Admin resume metadata management. |
| `/api/admin/resumes/upload` | Validates and uploads PDF resume files. |
| `GET /api/views` | Reads or updates the portfolio view counter. |
| `GET /api/health` | Checks connectivity to the Supabase projects table. |
| `/auth/callback` | Exchanges the Supabase Auth callback code for a session. |

## Available Commands

Run these from `portfolio-2026/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Next.js development server. |
| `npm run build` | Creates a production build. |
| `npm start` | Serves the production build; run `npm run build` first. |
| `npm run lint` | Runs ESLint. |
| `npx tsc --noEmit` | Checks TypeScript types without emitting files. |
| `node --env-file=.env.local scripts/bootstrap-super-admin.mjs` | Creates or resets the configured super-admin account. |
| `node --env-file=.env.local scripts/index-portfolio-knowledge.mjs` | Synchronizes portfolio content into the RAG index. |

## Security and Privacy

- Keep `.env.local`, `SUPABASE_SECRET_KEY`, and `GEMINI_API_KEY` out of source control and client bundles.
- The RAG table is private and accessible to the server using the Supabase secret key.
- Public account registration is blocked by a database trigger. Only server-authorized invite-token account creation is allowed.
- Resume PDFs are stored in a private bucket and served using short-lived signed URLs. The upload bucket accepts PDF files up to 25 MB.
- Contact messages are validated and escaped before they are included in notification email HTML.
- Non-FAQ chat prompts are sent to Google Gemini. Portfolio queries also include retrieved public portfolio passages; general queries include a brief owner profile and skills context.
- Voice input uses the browser’s speech-recognition support and may be unavailable or require network access. Reply audio uses browser speech synthesis.

## Deployment

The application can be deployed to Vercel or another platform that supports Next.js 16.

1. Set the deployment’s **Root Directory** to `portfolio-2026/` in this repository.
2. Add the required variables from [Environment Variables](#environment-variables) to the hosting provider. Keep server-only keys in server environment variables.
3. Apply Supabase migrations and configure the deployed Auth callback URL.
4. Run the indexer after the RAG migrations have been applied and the required keys are configured.
5. Deploy the `main` branch. After changing public Supabase content or the skills catalog, refresh the RAG index.

## Contributing

1. Create a feature branch from `main`.
2. Keep secrets out of commits and add database changes as a new migration.
3. Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` from `portfolio-2026/`.
4. Include a concise description of the change and screenshots for visual updates.

---

<div align="center">

**Built by Abdullah Nazmus Sakib · Software Engineering · CSE, Jahangirnagar University**

</div>
