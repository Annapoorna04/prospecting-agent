import type { Lead } from "./types";

const FIRST = [
  "Aarav",
  "Isha",
  "Rohan",
  "Meera",
  "Kabir",
  "Anaya",
  "Vikram",
  "Nisha",
  "Arjun",
  "Tara",
  "Kunal",
  "Diya",
  "Sana",
  "Riya",
  "Dev",
  "Neel",
];

const LAST = [
  "Shah",
  "Kapoor",
  "Iyer",
  "Mehta",
  "Reddy",
  "Gupta",
  "Nair",
  "Bose",
  "Singh",
  "Patel",
  "Chatterjee",
  "Jain",
  "Malhotra",
];

const COMPANIES = [
  "FlowPilot",
  "Ledgerly",
  "SprintIQ",
  "CloudCrest",
  "MetricMint",
  "InboxOps",
  "StackHarbor",
  "ChurnZero Labs",
  "ZenPipeline",
  "SignalForge",
  "DocuWave",
  "SpendWise",
];

const ROLES = ["Founder", "Co-founder", "CEO", "CTO", "VP Growth", "Head of Sales"];

function pick<T>(arr: T[], seed: number) {
  return arr[seed % arr.length]!;
}

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "");
}

export function generateLeads(count: number, prompt: string): Lead[] {
  const base = Math.max(1, Math.min(9999, prompt.length * 37));

  return Array.from({ length: count }).map((_, i) => {
    const seed = base + i * 97;
    const first = pick(FIRST, seed);
    const last = pick(LAST, seed + 11);
    const company = pick(COMPANIES, seed + 29);
    const role = pick(ROLES, seed + 43);
    const name = `${first} ${last}`;
    const email = `${slug(first)}.${slug(last)}@${slug(company)}.com`;

    const opener = buildPersonalizedOpener({
      name,
      company,
      role,
      prompt,
    });

    return {
      id: `lead_${seed}_${i}`,
      name,
      company,
      role,
      email,
      opener,
      contacted: false,
    };
  });
}

function buildPersonalizedOpener(input: {
  name: string;
  company: string;
  role: string;
  prompt: string;
}) {
  const { name, company, role, prompt } = input;
  const snippet =
    prompt.trim().length > 90 ? `${prompt.trim().slice(0, 90)}…` : prompt.trim();

  const angles = [
    `Noticed you're building at ${company} — curious how you're approaching pipeline quality right now.`,
    `Quick note for a fellow operator: teams like ${company} usually hit a point where lead research becomes the bottleneck.`,
    `Saw ${company} pop up recently — if you're testing new growth motions, I may have something helpful.`,
    `If you're open to it, I can share a short playbook we’ve used to improve reply rates without increasing volume.`,
  ];

  const angle = angles[(company.length + name.length) % angles.length]!;

  return `Hey ${name.split(" ")[0]}, ${angle}\n\nContext: “${snippet}”\n\nWorth a 10-min chat?`;
}

