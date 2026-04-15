"use client";

import * as React from "react";
import { Header } from "@/components/header";
import { PromptCard } from "@/components/prompt-card";
import { AgentSteps } from "@/components/agent-steps";
import { ActivityLog } from "@/components/activity-log";
import { Results } from "@/components/results";
import type { ActivityLogItem, AgentStepState, Lead } from "@/lib/types";
import { generateLeads } from "@/lib/mock";
import { uid } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";

const DEFAULT_PROMPT =
  "Find SaaS founders in India (10–50 employees) and generate personalized outreach messages";

const BASE_STEPS: AgentStepState[] = [
  { id: "apollo", label: "Fetching leads from Apollo", status: "pending" },
  { id: "qualify", label: "Filtering and qualifying leads", status: "pending" },
  { id: "hubspot", label: "Saving contacts to HubSpot", status: "pending" },
  {
    id: "claude",
    label: "Generating personalized openers with Claude",
    status: "pending",
  },
];

function sleep(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

export default function App() {
  const [prompt, setPrompt] = React.useState(DEFAULT_PROMPT);
  const [steps, setSteps] = React.useState<AgentStepState[]>(BASE_STEPS);
  const [logs, setLogs] = React.useState<ActivityLogItem[]>([]);
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [phase, setPhase] = React.useState<"idle" | "running" | "done">("idle");

  const runIdRef = React.useRef(0);

  function pushLog(level: ActivityLogItem["level"], message: string) {
    setLogs((prev) => [
      ...prev,
      { id: uid("log"), ts: Date.now(), level, message },
    ]);
  }

  async function runAgent() {
    const runId = Date.now();
    runIdRef.current = runId;

    setPhase("running");
    setLeads([]);
    setLogs([]);
    setSteps(BASE_STEPS.map((s) => ({ ...s, status: "pending" })));

    const setStepStatus = (id: AgentStepState["id"], status: AgentStepState["status"]) => {
      setSteps((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status } : s)),
      );
    };

    const alive = () => runIdRef.current === runId;

    // Step 1: Apollo
    setStepStatus("apollo", "running");
    pushLog("info", "Connecting to Apollo…");
    await sleep(900);
    if (!alive()) return;
    const found = 25;
    pushLog("success", `Found ${found} leads from Apollo`);
    setStepStatus("apollo", "complete");

    // Step 2: qualify
    setStepStatus("qualify", "running");
    pushLog("info", "Applying ICP filters and qualification rules…");
    await sleep(1100);
    if (!alive()) return;
    const qualified = 12;
    pushLog("success", `Filtered to ${qualified} qualified leads`);
    setStepStatus("qualify", "complete");

    // Step 3: HubSpot
    setStepStatus("hubspot", "running");
    pushLog("info", "Preparing HubSpot contact payloads…");
    await sleep(900);
    if (!alive()) return;
    pushLog("success", `Saved ${qualified} contacts to HubSpot`);
    setStepStatus("hubspot", "complete");

    // Step 4: Claude
    setStepStatus("claude", "running");
    pushLog("info", "Generating personalized openers (Claude)…");
    await sleep(1200);
    if (!alive()) return;
    const nextLeads = generateLeads(qualified, prompt);
    setLeads(nextLeads);
    pushLog("success", `Generated ${qualified} personalized messages`);
    setStepStatus("claude", "complete");

    setPhase("done");
  }

  const showPanels = phase !== "idle";

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <div className="relative flex-1">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 left-1/2 h-[520px] w-[720px] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="absolute -bottom-40 right-[-120px] h-[420px] w-[520px] rounded-full bg-sky-500/10 blur-3xl" />
        </div>

        <main className="relative mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
            <div className="space-y-6">
              <PromptCard
                prompt={prompt}
                setPrompt={setPrompt}
                onRun={runAgent}
                disabled={phase === "running"}
              />

              <AgentSteps steps={steps} visible={showPanels} />

              <Results
                leads={leads}
                visible={phase === "done"}
                onToggleContacted={(id) =>
                  setLeads((prev) =>
                    prev.map((l) =>
                      l.id === id ? { ...l, contacted: !l.contacted } : l,
                    ),
                  )
                }
              />

              <AnimatePresence>
                {phase === "running" ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-medium text-zinc-200">
                          Processing
                        </div>
                        <div className="mt-1 text-xs text-zinc-500">
                          The agent is running. You’ll see results when it
                          completes.
                        </div>
                      </div>
                      <button
                        className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-200 transition hover:bg-white/10"
                        onClick={() => {
                          // cancel by invalidating runId
                          runIdRef.current = 0;
                          setPhase("idle");
                          setSteps(BASE_STEPS.map((s) => ({ ...s, status: "pending" })));
                        }}
                      >
                        Stop
                      </button>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <div className="space-y-6">
              <ActivityLog items={logs} visible={showPanels} />

              <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-zinc-300 shadow-sm">
                <div className="text-sm font-medium text-zinc-200">
                  How it works
                </div>
                <ul className="mt-3 space-y-2 text-sm text-zinc-400">
                  <li>
                    - You provide a single prompt describing your target and intent.
                  </li>
                  <li>- The agent simulates sourcing, filtering, saving, and writing.</li>
                  <li>- Copy openers and track “contacted” state in the UI.</li>
                </ul>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

