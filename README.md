# PR Roaster 🔥

Paste a GitHub PR URL, get an AI-generated roast and code review — part comedian, part 10x engineer.

## Stack

Next.js 15 (App Router) + TypeScript + Tailwind, deployed on Vercel. Single-repo for UI and API routes: no separate backend, no database, no auth in v0. The GitHub diff API and Anthropic streaming are stateless, so the whole product is a Next.js API route + one page. Vercel gives push-to-deploy on the free tier with zero config.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For the roasting API (v0), set env vars:

```
ANTHROPIC_API_KEY=sk-ant-...
GITHUB_TOKEN=ghp_...   # optional but recommended (5k req/hr vs 60)
```

## CI

GitHub Actions on every push: ESLint + `next build`. PRs block merge on red CI. Vercel deploys automatically from the `main` branch via the Vercel GitHub integration.

## Project structure

```
app/
  page.tsx          # Landing page / input form
  api/roast/        # Roasting API route (v0)
public/
```
