"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { Lead } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CopyIcon } from "./icons";
import * as React from "react";

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function Results({
  leads,
  visible,
  onToggleContacted,
}: {
  leads: Lead[];
  visible: boolean;
  onToggleContacted: (id: string) => void;
}) {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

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
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-zinc-200">Results</div>
              <div className="mt-1 text-xs text-zinc-500">
                {leads.length} leads with personalized openers
              </div>
            </div>
          </div>

          <div className="mt-4 hidden overflow-hidden rounded-2xl border border-white/10 lg:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-950/40 text-xs text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Personalized opener</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {leads.map((l) => (
                  <tr key={l.id} className="bg-white/0">
                    <td className="px-4 py-3 text-zinc-200">{l.name}</td>
                    <td className="px-4 py-3 text-zinc-300">{l.company}</td>
                    <td className="px-4 py-3 text-zinc-300">{l.role}</td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                      {l.email}
                    </td>
                    <td className="px-4 py-3">
                      <div className="line-clamp-3 max-w-[460px] whitespace-pre-line text-zinc-200">
                        {l.opener}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-200 shadow-sm transition hover:bg-zinc-950/60"
                          onClick={async () => {
                            const ok = await copyToClipboard(l.opener);
                            if (!ok) return;
                            setCopiedId(l.id);
                            window.setTimeout(() => setCopiedId(null), 900);
                          }}
                        >
                          <CopyIcon className="h-4 w-4" />
                          {copiedId === l.id ? "Copied" : "Copy"}
                        </button>
                        <button
                          className={cn(
                            "inline-flex items-center rounded-2xl border px-3 py-2 text-xs shadow-sm transition",
                            l.contacted
                              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/15"
                              : "border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10",
                          )}
                          onClick={() => onToggleContacted(l.id)}
                        >
                          {l.contacted ? "Contacted" : "Mark as contacted"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 grid gap-3 lg:hidden">
            {leads.map((l) => (
              <div
                key={l.id}
                className="rounded-2xl border border-white/10 bg-zinc-950/30 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-zinc-100">
                      {l.name}
                    </div>
                    <div className="mt-1 text-xs text-zinc-400">
                      {l.role} • {l.company}
                    </div>
                    <div className="mt-2 font-mono text-xs text-zinc-300">
                      {l.email}
                    </div>
                  </div>
                  <button
                    className={cn(
                      "shrink-0 rounded-2xl border px-3 py-2 text-xs shadow-sm transition",
                      l.contacted
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-200"
                        : "border-white/10 bg-white/5 text-zinc-200",
                    )}
                    onClick={() => onToggleContacted(l.id)}
                  >
                    {l.contacted ? "Contacted" : "Contact"}
                  </button>
                </div>
                <div className="mt-3 whitespace-pre-line text-sm text-zinc-200">
                  {l.opener}
                </div>
                <div className="mt-3">
                  <button
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-200 shadow-sm transition hover:bg-zinc-950/60"
                    onClick={async () => {
                      const ok = await copyToClipboard(l.opener);
                      if (!ok) return;
                      setCopiedId(l.id);
                      window.setTimeout(() => setCopiedId(null), 900);
                    }}
                  >
                    <CopyIcon className="h-4 w-4" />
                    {copiedId === l.id ? "Copied" : "Copy opener"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      ) : null}
    </AnimatePresence>
  );
}

