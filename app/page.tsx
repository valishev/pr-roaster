"use client";

import { useState, useRef } from "react";

export default function Home() {
  const [url, setUrl] = useState("");
  const [roast, setRoast] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const roastRef = useRef<HTMLDivElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setRoast("");
    setLoading(true);

    try {
      const res = await fetch("/api/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prUrl: url }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Something went wrong.");
        return;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let text = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setRoast(text);
        roastRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center px-4 py-16">
      <div className="w-full max-w-2xl">
        <h1 className="text-4xl font-black tracking-tight mb-2 text-white">
          PR Roaster 🔥
        </h1>
        <p className="text-zinc-400 mb-8 text-lg">
          Paste a public GitHub PR URL. Get a merciless AI roast.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="url"
            placeholder="https://github.com/owner/repo/pull/123"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm font-mono"
          />
          <button
            type="submit"
            disabled={loading || !url}
            className="px-6 py-3 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-white transition-colors"
          >
            {loading ? "Roasting…" : "Roast this PR 🔥"}
          </button>
        </form>

        {error && (
          <div className="mt-6 p-4 rounded-lg bg-red-900/40 border border-red-700 text-red-300 text-sm">
            {error}
          </div>
        )}

        {roast && (
          <div
            ref={roastRef}
            className="mt-8 p-6 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 whitespace-pre-wrap leading-relaxed text-sm"
          >
            {roast}
          </div>
        )}

        <p className="mt-12 text-zinc-600 text-xs text-center">
          Public PRs only · No data stored · Powered by Claude
        </p>
      </div>
    </main>
  );
}
