This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Admin account setup

Admin sign-in uses Supabase Auth. There is no public registration page; the migration below also rejects direct public Supabase Auth sign-up requests.

1. Copy `.env.example` to `.env.local` and set the Supabase project URL, publishable key, server-only secret key (or legacy service-role key), `SUPER_ADMIN_EMAIL`, and `NEXT_PUBLIC_SITE_URL`. Never expose the server-only key in a `NEXT_PUBLIC_` variable.
2. Apply all SQL files in `supabase/migrations` in order using the Supabase SQL editor or CLI. The second migration replaces the initial registration guard with one-time server-generated invite tokens, which allows Supabase Admin API account creation while rejecting public sign-ups. The resume migration creates a public resume-name table and a private PDF storage bucket.
3. Run `node --env-file=.env.local scripts/bootstrap-super-admin.mjs` once. Save the temporary password printed by the script; the super admin will be required to change it on first sign-in.
4. Sign in at `/admin/login`. The super admin can create additional accounts from **Admin Accounts**. Their email is their username, and the generated temporary password is shown once. Share it privately; the new user must change it after signing in.

The application does not expose account registration. Also turn off **Allow new users to sign up** in Supabase Authentication settings for defense in depth. Configure `http://localhost:3000/auth/callback` and your deployed site's `/auth/callback` URL under Supabase Auth's allowed redirect URLs so password recovery links can return to the app. Provisioning accounts through the admin page requires the server-only Supabase key to be configured in every deployment environment.

Existing admin users can request a recovery email from **Forgot password?** on `/admin/login`. Supabase redirects the one-time recovery link through `/auth/callback`, where the app exchanges it for a session before allowing a new password to be set.

Admins can manage the downloadable resume library at `/admin/resumes`. The public **Download Resume** button reads its display names from Supabase and downloads each selected PDF through a short-lived signed URL. The private storage bucket accepts PDFs up to 25 MB.

## Portfolio assistant and RAG setup

The floating portfolio assistant routes reviewed FAQ questions locally in the browser, so those answers work without a Gemini key or network request. Other questions are kept focused on the portfolio owner: general questions go to Gemini with a brief owner profile and skills context, while portfolio questions retrieve relevant public content; requests to list a complete category load that full catalog first. Typed input is available in all browsers; voice dictation uses the browser's Web Speech Recognition API where supported and may require microphone permission and internet access.

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/api-keys). Add `GEMINI_API_KEY` to `.env.local` and the server environment for each deployment. Do not prefix it with `NEXT_PUBLIC_`.
2. Apply `supabase/migrations/202612120001_portfolio_knowledge.sql` and `supabase/migrations/202612130001_expand_portfolio_knowledge_search.sql` to the Supabase project. They create the private `pgvector` knowledge table and a service-role-only similarity search function with broader retrieval for portfolio questions.
3. Build the first index from public projects, blogs, certifications, experience, education, and the profile summary:

   ```bash
   node --env-file=.env.local scripts/index-portfolio-knowledge.mjs
   ```

4. Re-run the indexing command after public portfolio content changes so updated passages and removed records are reflected in search. The index includes project, blog, certification, experience, education, and the shared skill catalog used by the Skills section.

The assistant uses `gemini-3.5-flash-lite` for answer generation and `gemini-embedding-001` for embeddings by default; both can be changed with `GEMINI_CHAT_MODEL` and `GEMINI_EMBEDDING_MODEL`. The free Gemini tier has usage limits and may use submitted prompts to improve Google's products. The widget discloses that non-FAQ questions are sent to Google and advises visitors not to include sensitive information. No conversation history is stored by the application.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
