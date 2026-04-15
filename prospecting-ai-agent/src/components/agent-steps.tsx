"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { AgentStepState } from "@/lib/types";
import { CheckIcon, SpinnerIcon } from "./icons";
import { cn } from "@/lib/utils";

export function AgentSteps({
  steps,
  visible,
}: {
  steps: AgentStepState[];
  visible: boolean;
}) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.25 }}
          className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-sm"
        >
          <div className="text-sm font-medium text-zinc-200">Agent execution</div>
          <div className="mt-4 space-y-3">
            {steps.map((s) => (
              <motion.div
                key={s.id}
                layout
                className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-950/30 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm text-zinc-200">{s.label}</div>
                  <div className="mt-0.5 text-xs text-zinc-500">
                    {s.status === "pending"
                      ? "Queued"
                      : s.status === "running"
                        ? "In progress…"
                        : "Completed"}
                  </div>
                </div>
                <div
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-2xl ring-1",
                    s.status === "complete"
                      ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/20"
                      : s.status === "running"
                        ? "bg-indigo-500/10 text-indigo-200 ring-indigo-500/20"
                        : "bg-white/5 text-zinc-400 ring-white/10",
                  )}
                >
                  {s.status === "complete" ? (
                    <CheckIcon />
                  ) : s.status === "running" ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 0.9,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      <SpinnerIcon />
                    </motion.div>
                  ) : (
                    <span className="text-xs">•</span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>
      ) : null}
    </AnimatePresence>
  );
}

