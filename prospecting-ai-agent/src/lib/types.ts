export type AgentStepId = "apollo" | "qualify" | "hubspot" | "claude";

export type AgentStepState = {
  id: AgentStepId;
  label: string;
  status: "pending" | "running" | "complete";
};

export type Lead = {
  id: string;
  name: string;
  company: string;
  role: string;
  email: string;
  opener: string;
  contacted: boolean;
};

export type ActivityLogItem = {
  id: string;
  ts: number;
  level: "info" | "success";
  message: string;
};

