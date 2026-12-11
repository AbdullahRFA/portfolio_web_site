<div align="center">

# Abdullah Nazmus-Sakib — Engineering Portfolio

**A cyberpunk-inspired, content-managed portfolio with an AI assistant, built with Next.js, Supabase and Google Gemini.**

<p>
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Google_Gemini-RAG-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini RAG" />
</p>

[Live Site](https://portfolio-web-site-tau-three.vercel.app/) ·
[Features](#features) ·
[Architecture](#architecture) ·
[Getting Started](#getting-started)

</div>

---

## Table of Contents

- [Abdullah Nazmus-Sakib — Engineering Portfolio](#abdullah-nazmus-sakib--engineering-portfolio)
  - [Table of Contents](#table-of-contents)
  - [Overview](#overview)
  - [Features](#features)
    - [Public site](#public-site)
    - [Admin dashboard](#admin-dashboard)
    - [AI assistant](#ai-assistant)
  - [Screenshots](#screenshots)
    - [Home](#home)
  - [Technology Stack](#technology-stack)
  - [Architecture](#architecture)
  - [Getting Started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Installation](#installation)
    - [Scripts](#scripts)
  - [Environment Variables](#environment-variables)
  - [Supabase Setup](#supabase-setup)
    - [1. Base schema](#1-base-schema)
    - [2. Migrations](#2-migrations)
    - [3. Authentication](#3-authentication)
  - [Admin Account Setup](#admin-account-setup)
  - [AI Assistant](#ai-assistant-1)
    - [Setup](#setup)
    - [Question routing](#question-routing)
  - [Project Structure](#project-structure)
  - [API Reference](#api-reference)
    - [Example: contact submission](#example-contact-submission)
  - [Testing and Quality Checks](#testing-and-quality-checks)
  - [Security and Privacy](#security-and-privacy)
  - [Deployment](#deployment)
  - [Roadmap](#roadmap)
  - [Contributing](#contributing)
  - [Author](#author)
  - [License](#license)

## Overview

This repository contains Abdullah Nazmus-Sakib's personal engineering portfolio and its administration dashboard.

Projects, experience, education, certifications, blog posts and resumes are stored in Supabase and managed through a protected dashboard, so routine updates need no code changes or redeployment. An assistant powered by Google Gemini and Retrieval-Augmented Generation (RAG) answers visitors' questions about the portfolio.

The application lives in the [`portfolio-2026/`](portfolio-2026) directory.

## Features

### Public site

- Responsive single-page layout with Framer Motion animations
- Project showcase with category filters, detail views, and repository and demo links
- Technical skills grid driven by a shared JSON catalog
- Experience and education timeline, certifications and technical blog
- Guestbook and visitor counter
- Contact form with server-side validation and optional email notifications
- Resume picker with PDF preview and download

### Admin dashboard

| Module         | Operations                                      |
| -------------- | ----------------------------------------------- |
| Home Page      | Manage introduction, roles and primary links    |
| Projects       | Create, update and delete                       |
| Experience     | Create, update and delete                       |
| Education      | Create, update and delete                       |
| Blogs          | Create, edit and delete articles                |
| Certifications | Manage certification records                    |
| Skills         | Manage skill records                            |
| Guestbook      | Moderate entries                                |
| Messages       | Review contact submissions                      |
| Resume Library | Upload, rename, replace and delete PDFs         |
| Admin Accounts | Create and manage accounts (super admin only)   |
| Security       | Password change and recovery                    |

Authentication uses Supabase Auth. There is no public registration: a super admin provisions each account with a temporary password that must be changed at first sign-in.

> **Note:** The public hero section and skills grid do not currently read from the database. Hero text is defined in `src/components/Hero.tsx`, and skills come from `src/data/skillsCatalog.json`. Changes made in the **Home Page** and **Skills** admin modules are stored but do not appear on the public site.

### AI assistant

- Instant answers to common questions through a local FAQ matcher
- Gemini responses for general questions
- Semantic search over portfolio content using `pgvector`
- Full-category retrieval for questions such as "list all projects"
- Source links alongside portfolio answers
- Voice input and spoken replies in supported browsers

## Screenshots

### Home

![Home page](portfolio-2026/public/Screenshots/Screenshot%202026-06-20%20at%209.37.53%E2%80%AFAM.png)

| About | Projects |
| :---: | :------: |
| ![About section](portfolio-2026/public/Screenshots/Screenshot%202026-06-20%20at%205.43.58%E2%80%AFPM.png) | ![Projects section](portfolio-2026/public/Screenshots/Screenshot%202026-06-20%20at%205.44.27%E2%80%AFPM.png) |

| Technical Skills | Certifications |
| :--------------: | :------------: |
| ![Skills section](portfolio-2026/public/Screenshots/Screenshot%202026-06-20%20at%205.44.52%E2%80%AFPM.png) | ![Certifications section](portfolio-2026/public/Screenshots/Screenshot%202026-06-20%20at%205.45.16%E2%80%AFPM.png) |

| Blog | Guestbook and Contact |
| :--: | :-------------------: |
| ![Blog section](portfolio-2026/public/Screenshots/Screenshot%202026-06-20%20at%205.45.36%E2%80%AFPM.png) | ![Guestbook and contact sections](portfolio-2026/public/Screenshots/Screenshot%202026-06-20%20at%205.46.14%E2%80%AFPM.png) |

## Technology Stack

| Area           | Technology                                           |
| -------------- | ---------------------------------------------------- |
| Framework      | Next.js 16 (App Router), React 19                    |
| Language       | TypeScript 5                                         |
| Styling        | Tailwind CSS 4, Framer Motion                        |
| Backend        | Server Actions, Route Handlers                       |
| Database       | Supabase PostgreSQL with `pgvector`                  |
| Authentication | Supabase Auth, `@supabase/ssr`                       |
| Storage        | Supabase Storage                                     |
| AI             | Gemini (`gemini-3.5-flash-lite` by default)          |
| Embeddings     | `gemini-embedding-001` (768 dimensions)              |
| Email          | Resend                                               |
| Voice          | Web Speech Recognition and Speech Synthesis APIs     |
| Hosting        | Vercel                                               |

## Architecture

```mermaid
flowchart TB
    Visitor["Visitor browser"]

    subgraph Client["Client"]
        UI["Portfolio UI"]
        Chat["Chat interface"]
        FAQ["Local FAQ matcher"]
        Speech["Browser speech APIs"]
    end

    subgraph Server["Next.js server"]
        Proxy["Admin route protection (proxy.ts)"]
        Pages["Server Components"]
        Actions["Server Actions"]
        API["Route Handlers"]
    end

    subgraph Supabase["Supabase"]
        Auth["Auth"]
        DB[("PostgreSQL")]
        Vector[("pgvector index")]
        Storage["Private resume storage"]
    end

    Gemini["Google Gemini API"]
    Resend["Resend"]

    Visitor --> UI
    Visitor --> Chat
    Chat --> FAQ
    Chat --> Speech
    Chat --> API
    UI --> Pages
    UI --> Actions
    UI --> API
    Proxy --> Auth
    Pages --> DB
    Actions --> Auth
    Actions --> DB
    API --> DB
    API --> Vector
    API --> Storage
    API --> Gemini
    API --> Resend
```

The landing page is a Server Component that loads projects, blogs, certifications, experience and education concurrently with `Promise.all`.

## Getting Started

### Prerequisites

- Node.js 20.9 or later, with npm
- Git
- A Supabase project
- A Google AI Studio API key (for AI features)
- A Resend API key (optional, for email notifications)

> **Important:** The included migrations cover authentication, resumes and the knowledge index only. They do **not** create the base content tables. See [Supabase Setup](#supabase-setup).

### Installation

```bash
git clone https://github.com/AbdullahRFA/portfolio_web_site.git
cd portfolio_web_site/portfolio-2026
npm ci
cp .env.example .env.local
```

Fill in `.env.local`, complete the Supabase setup, then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). All commands in this document run from `portfolio-2026/`.

### Scripts

| Command            | Description                    |
| ------------------ | ------------------------------ |
| `npm run dev`      | Start the development server   |
| `npm run build`    | Create a production build      |
| `npm start`        | Serve the production build     |
| `npm run lint`     | Run ESLint                     |
| `npx tsc --noEmit` | Type-check without emitting    |

## Environment Variables

| Variable                               | Required            | Description                                    |
| -------------------------------------- | ------------------- | ---------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Yes                 | Supabase project URL                           |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes                 | Public Supabase key                            |
| `NEXT_PUBLIC_SITE_URL`                 | Yes in production   | Base URL for authentication links              |
| `SUPABASE_SECRET_KEY`                  | For server features | Server-only key for privileged operations      |
| `SUPER_ADMIN_EMAIL`                    | For admin setup     | Email of the initial super admin               |
| `GEMINI_API_KEY`                       | For AI features     | Google Gemini API key                          |
| `GEMINI_CHAT_MODEL`                    | No                  | Defaults to `gemini-3.5-flash-lite`            |
| `GEMINI_EMBEDDING_MODEL`               | No                  | Defaults to `gemini-embedding-001`             |
| `RESEND_API_KEY`                       | No                  | Enables contact email notifications            |

`.env.example` provides a template. `RESEND_API_KEY` is not listed there, so add it manually if needed.

Legacy Supabase names are also accepted: `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`.

The notification recipient is hard-coded in `src/app/api/contact/route.ts`. Change it before deploying your own copy.

Never commit `.env.local` or real credentials.

## Supabase Setup

### 1. Base schema

Create these objects to match the application's queries:

- Content tables: `home_page`, `projects`, `blogs`, `certifications`, `experiences`, `education`, `skills`
- Visitor tables: `messages`, `guestbook`, `site_analytics`
- Database function: `increment_visitor_count`

Configure Row Level Security (RLS) policies for each table.

### 2. Migrations

Apply the files in `supabase/migrations/` in filename order, using the SQL Editor or Supabase CLI.

| Migration                                            | Purpose                                            |
| ---------------------------------------------------- | -------------------------------------------------- |
| `202612110001_disable_public_auth_signup.sql`        | Rejects public account registration                |
| `202612110002_invite_token_auth_signup.sql`          | Adds server-authorized, one-time admin invitations |
| `202612110003_resume_library.sql`                    | Creates resume metadata and a private PDF bucket   |
| `202612120001_portfolio_knowledge.sql`               | Enables `pgvector`, the index and search function  |
| `202612130001_expand_portfolio_knowledge_search.sql` | Raises the similarity-search result limit          |

### 3. Authentication

Under **Authentication → URL Configuration**, allow these redirect URLs:

```text
http://localhost:3000/auth/callback
https://your-domain.example/auth/callback
```

Also disable public sign-ups in the Supabase Auth settings.

## Admin Account Setup

1. Set the Supabase variables, `SUPER_ADMIN_EMAIL` and `NEXT_PUBLIC_SITE_URL`.
2. Apply the first two migrations.
3. Provision the super admin:

   ```bash
   node --env-file=.env.local scripts/bootstrap-super-admin.mjs
   ```

4. Sign in at `/admin/login` with the temporary password printed by the script.
5. Change the password when prompted.

Create further accounts from the **Admin Accounts** section.

> **Warning:** Re-running the bootstrap script resets the existing super admin's password. The temporary password is shown only once.

## AI Assistant

### Setup

1. Create a key at [Google AI Studio](https://aistudio.google.com/api-keys) and set `GEMINI_API_KEY`.
2. Apply the two knowledge-index migrations.
3. Build the index:

   ```bash
   node --env-file=.env.local scripts/index-portfolio-knowledge.mjs
   ```

Run the indexer again whenever portfolio content or the skills catalog changes. It updates changed passages and removes stale ones.

### Question routing

```mermaid
flowchart TD
    Q["Question"] --> F{"FAQ match?"}
    F -->|Yes| L["Local answer"]
    F -->|No| R{"Server-side classification"}
    R -->|General| G["Gemini answer"]
    R -->|Overview or full category| C["Load complete records"]
    R -->|Specific portfolio question| E["Embed question"]
    E --> V["pgvector similarity search"]
    C --> P["Grounded Gemini answer"]
    V --> P
```

FAQ answers need no Gemini request. The chat API limits questions to 500 characters and applies an in-memory limit of 12 requests per minute per IP address, tracked separately by each server instance.

## Project Structure

```text
portfolio_web_site/
├── README.md
└── portfolio-2026/
    ├── src/
    │   ├── actions/        # Server Actions
    │   ├── app/            # Pages, admin dashboard, API routes, auth callback
    │   ├── components/     # UI components
    │   ├── data/           # Shared skills catalog
    │   ├── lib/            # Supabase, auth and AI utilities
    │   ├── types/          # TypeScript types
    │   └── proxy.ts        # Admin route protection
    ├── scripts/            # Super-admin bootstrap and knowledge indexer
    ├── supabase/migrations/
    ├── docs/               # RAG implementation plan
    ├── public/             # Static assets and screenshots
    ├── .env.example
    └── package.json
```

## API Reference

| Endpoint                     | Methods         | Access | Description                              |
| ---------------------------- | --------------- | ------ | ---------------------------------------- |
| `/api/chat`                  | `POST`          | Public | Assistant questions                      |
| `/api/contact`               | `POST`          | Public | Save a message and optionally send email |
| `/api/projects`              | `GET`           | Public | List projects                            |
| `/api/projects`              | `POST`          | Admin  | Create a project                         |
| `/api/resumes`               | `GET`           | Public | List available resumes                   |
| `/api/resumes/[id]/preview`  | `GET`           | Public | Temporary preview link (10 minutes)      |
| `/api/resumes/[id]/download` | `GET`           | Public | Temporary download link (60 seconds)     |
| `/api/admin/resumes`         | `GET`, `POST`   | Admin  | List and register resumes                |
| `/api/admin/resumes/[id]`    | `PATCH`, `DELETE` | Admin | Update or delete a resume               |
| `/api/admin/resumes/upload`  | `POST`, `DELETE` | Admin | Prepare an upload or remove an orphan    |
| `/api/views`                 | `GET`, `POST`   | Public | Read or increment the visitor count      |
| `/api/health`                | `GET`           | Public | Check Supabase connectivity              |
| `/auth/callback`             | `GET`           | Public | Exchange an auth code for a session      |

### Example: contact submission

```http
POST /api/contact
Content-Type: application/json

{
  "name": "Alex Mercer",
  "email": "alex@example.com",
  "message": "I would like to discuss a software engineering opportunity."
}
```

Success response (`201 Created`):

```json
{
  "success": true,
  "message": "Message received and transmission synchronized!"
}
```

Field limits are 100 characters for `name`, 254 for `email` and 5,000 for `message`.

## Testing and Quality Checks

The repository does not yet include an automated test suite. Before submitting changes, run:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Then check these flows manually:

- Navigation and layouts on mobile, tablet and desktop
- Contact form and guestbook submissions
- Admin sign-in, role restrictions and password recovery
- Resume upload, preview, download and deletion
- FAQ, general and portfolio-specific assistant questions

## Security and Privacy

- Admin routes require an authenticated account with an admin role.
- Admin Server Actions verify the session before running.
- Public registration is rejected by a database trigger.
- Secret and Gemini keys stay on the server.
- Resume PDFs are kept in a private bucket (PDF only, 25 MB maximum) and served through expiring signed URLs.
- Contact input is validated and escaped before being placed in email HTML.
- The knowledge index is accessible only to the service role.
- Non-FAQ questions are sent to Google Gemini. The application does not store chat history, but Google's free tier may use prompts to improve its products. Do not submit sensitive information.

## Deployment

1. Import the repository into Vercel and set the root directory to `portfolio-2026`.
2. Add the environment variables, using your production URL for `NEXT_PUBLIC_SITE_URL`.
3. Apply the migrations and configure the redirect URLs in Supabase.
4. Deploy.
5. Run the knowledge indexer against the production database.

## Roadmap

- Multi-factor authentication for admin accounts
- Better AI retrieval through ranking, filtering and evaluation
- Optional session-based conversation context
- Markdown or MDX blog rendering with syntax highlighting
- Visitor analytics
- Playwright end-to-end and API regression tests
- Image, caching and accessibility improvements

## Contributing

1. Fork the repository on GitHub.
2. Clone your fork and create a branch: `git checkout -b feature/your-feature-name`
3. Make your changes and run the [quality checks](#testing-and-quality-checks).
4. Commit: `git commit -m "feat: describe your change"`
5. Push: `git push origin feature/your-feature-name`
6. Open a pull request, including screenshots for UI changes.

## Author

**Abdullah Nazmus-Sakib**
Software Engineer · Full-Stack Developer · AI/ML and SQA Enthusiast

- B.Sc. in Computer Science and Engineering, Jahangirnagar University, Bangladesh
- Currently pursuing an M.Sc. in Computer Science and Engineering

[Portfolio](https://portfolio-web-site-tau-three.vercel.app/) · [GitHub](https://github.com/AbdullahRFA) · [LinkedIn](https://www.linkedin.com/in/abdullahrfa/)

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.