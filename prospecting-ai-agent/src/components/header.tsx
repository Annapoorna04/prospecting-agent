import { SparkleIcon } from "./icons";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-zinc-950/60 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-4 py-5 sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-sky-500/10 ring-1 ring-white/10 shadow-sm">
              <SparkleIcon className="text-indigo-200" />
            </div>
            <div className="min-w-0">
              <div className="text-lg font-semibold tracking-tight text-zinc-50">
                Prospecting AI Agent
              </div>
              <div className="text-sm text-zinc-400">
                Describe your target, and the agent will find and prepare leads
                automatically
              </div>
            </div>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
            Mock Apollo • HubSpot • Claude
          </span>
        </div>
      </div>
    </header>
  );
}

