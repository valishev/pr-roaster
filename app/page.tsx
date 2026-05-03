export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center px-4">
      <div className="max-w-xl w-full text-center space-y-6">
        <h1 className="text-5xl font-black tracking-tight">
          PR Roaster 🔥
        </h1>
        <p className="text-zinc-400 text-lg">
          Paste a GitHub PR URL. Get mercilessly roasted by AI.
        </p>
        <div className="flex gap-2">
          <input
            type="url"
            placeholder="https://github.com/owner/repo/pull/123"
            className="flex-1 rounded-lg bg-zinc-800 border border-zinc-700 px-4 py-3 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
            disabled
          />
          <button
            disabled
            className="rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white opacity-50 cursor-not-allowed"
          >
            Roast it
          </button>
        </div>
        <p className="text-zinc-600 text-sm">v0 in progress</p>
      </div>
    </div>
  );
}
