"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { ActivityLogItem } from "@/lib/types";
import { formatTime } from "@/lib/utils";

export function ActivityLog({
  items,
  visible,
}: {
  items: ActivityLogItem[];
  visible: boolean;
}) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.aside
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.25 }}
          className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium text-zinc-200">Activity</div>
            <div className="text-xs text-zinc-500">{items.length} events</div>
          </div>
          <div className="mt-4 max-h-[360px] space-y-2 overflow-auto pr-1 [scrollbar-color:rgba(255,255,255,0.12)_transparent]">
            {items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-zinc-950/30 p-4 text-sm text-zinc-400">
                Logs will appear here while the agent runs.
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {items.map((it) => (
                  <motion.div
                    key={it.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-zinc-950/30 px-4 py-3"
                  >
                    <div className="mt-0.5 text-[11px] tabular-nums text-zinc-500">
                      {formatTime(it.ts)}
                    </div>
                    <div className="min-w-0 text-sm text-zinc-200">
                      <span
                        className={
                          it.level === "success"
                            ? "text-emerald-300"
                            : "text-zinc-200"
                        }
                      >
                        {it.message}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}

