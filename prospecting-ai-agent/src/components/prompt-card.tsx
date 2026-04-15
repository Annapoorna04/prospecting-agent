"use client";

import { motion } from "framer-motion";
import * as React from "react";
import { cn } from "@/lib/utils";

export function PromptCard({
  prompt,
  setPrompt,
  onRun,
  disabled,
}: {
  prompt: string;
  setPrompt: (v: string) => void;
  onRun: () => void;
  disabled: boolean;
}) {
  const canRun = prompt.trim().length > 0 && !disabled;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-sm"
    >
      <div className="text-sm font-medium text-zinc-200">Prompt</div>
      <div className="mt-1 text-xs text-zinc-500">
        One input → full execution. Describe the ICP, persona, and intent.
      </div>

      <div className="mt-4">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Find SaaS founders in India (10–50 employees) and generate personalized outreach messages"
          className={cn(
            "h-40 w-full resize-none rounded-2xl border border-white/10 bg-zinc-950/40 px-4 py-3 text-sm text-zinc-100 shadow-inner outline-none transition",
            "placeholder:text-zinc-500 focus:border-indigo-500/40 focus:ring-4 focus:ring-indigo-500/10",
          )}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={onRun}
          disabled={!canRun}
          className={cn(
            "inline-flex items-center justify-center rounded-2xl px-4 py-2.5 text-sm font-medium shadow-sm transition",
            canRun
              ? "bg-gradient-to-b from-indigo-500 to-indigo-600 text-white hover:from-indigo-400 hover:to-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-500/30"
              : "cursor-not-allowed bg-white/10 text-zinc-400",
          )}
        >
          {disabled ? "Running…" : "Run Agent"}
        </button>
        <div className="text-xs text-zinc-500">
          Uses simulated Apollo sourcing, HubSpot saving, and Claude messaging.
        </div>
      </div>
    </motion.section>
  );
}

