import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";

const DIFF_SIZE_LIMIT = 50_000; // ~10k tokens, keeps cost bounded

function parsePrUrl(url: string): { owner: string; repo: string; number: number } | null {
  try {
    const u = new URL(url.trim());
    if (u.hostname !== "github.com") return null;
    const [, owner, repo, pulls, numberStr] = u.pathname.split("/");
    if (pulls !== "pull" || !numberStr) return null;
    const number = parseInt(numberStr, 10);
    if (isNaN(number)) return null;
    return { owner, repo, number };
  } catch {
    return null;
  }
}

async function fetchPrDiff(owner: string, repo: string, number: number): Promise<string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3.diff",
    "User-Agent": "pr-roaster/1.0",
  };
  if (process.env.GITHUB_TOKEN) {
    headers["Authorization"] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/pulls/${number}`,
    { headers }
  );

  if (res.status === 404) throw new Error("PR_NOT_FOUND");
  if (res.status === 403 || res.status === 429) throw new Error("RATE_LIMITED");
  if (!res.ok) throw new Error(`GITHUB_ERROR:${res.status}`);

  const diff = await res.text();
  if (diff.length > DIFF_SIZE_LIMIT) throw new Error("DIFF_TOO_LARGE");
  return diff;
}

const SYSTEM_PROMPT = `You are a brutally honest but comedic code reviewer. Your job is to roast pull requests — find the bad patterns, questionable choices, and moments of pure developer hubris, and call them out with wit and flair.

Rules:
- Be funny but not cruel. Mock the code, not the person.
- Be specific: quote actual lines or patterns from the diff.
- Keep it punchy. 3–5 paragraphs max.
- End with a "Verdict" line: one emoji + one sentence judgment.`;

export async function POST(req: NextRequest) {
  let prUrl: string;
  try {
    const body = await req.json();
    prUrl = body.prUrl;
    if (!prUrl || typeof prUrl !== "string") {
      return Response.json({ error: "Missing prUrl" }, { status: 400 });
    }
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = parsePrUrl(prUrl);
  if (!parsed) {
    return Response.json(
      { error: "Invalid GitHub PR URL. Expected: https://github.com/{owner}/{repo}/pull/{number}" },
      { status: 400 }
    );
  }

  let diff: string;
  try {
    diff = await fetchPrDiff(parsed.owner, parsed.repo, parsed.number);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "UNKNOWN";
    if (msg === "PR_NOT_FOUND") {
      return Response.json({ error: "PR not found. Is it a public repo?" }, { status: 404 });
    }
    if (msg === "RATE_LIMITED") {
      return Response.json({ error: "GitHub rate limit hit. Try again in a minute." }, { status: 429 });
    }
    if (msg === "DIFF_TOO_LARGE") {
      return Response.json(
        { error: "This PR is too large to roast in v0 (>50 KB diff). Try a smaller PR." },
        { status: 422 }
      );
    }
    return Response.json({ error: "Failed to fetch PR from GitHub." }, { status: 502 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 500 });
  }

  const client = new Anthropic({ apiKey });

  const stream = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Roast this pull request:\n\n\`\`\`diff\n${diff}\n\`\`\``,
      },
    ],
    stream: true,
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
