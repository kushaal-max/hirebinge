export type UserPreference = "individual" | "company";

export const BRAND = {
  name: "hirebinge",
  tagline: "Hire the way you binge: one more, then one more.",
  minimumStipend: 10000,
  minimumStipendFormatted: "₹10,000",
  contact: {
    name: "Kushaal Srivastava",
    role: "Partnerships Manager",
    phone: "+91 80054 50040",
    whatsappHref: "https://wa.me/918005450040",
    telHref: "tel:+918005450040",
    email: "hey@hirebinge.in",
    website: "hirebinge.in",
    applyPath: "hirebinge.in/apply",
  },
} as const;

export interface PreferenceTrackMeta {
  id: UserPreference;
  route: string;
  label: string;
  eyebrow: string;
  headline: string;
  description: string;
  cta: string;
  highlights: string[];
}

export const PREFERENCE_TRACKS: PreferenceTrackMeta[] = [
  {
    id: "individual",
    route: "/individual",
    label: "Candidate",
    eyebrow: "FOR CANDIDATES",
    headline: "Submit your skills & AI-powered work.",
    description:
      "Send your internship request once and get matched with hiring companies paying at least ₹10,000/month — zero fees.",
    cta: "Request Internship / Apply",
    highlights: ["Minimum ₹10,000/mo stipend", "Real projects over resume fluff", "Zero fees for applicants"],
  },
  {
    id: "company",
    route: "/company",
    label: "Company",
    eyebrow: "FOR COMPANIES",
    headline: "Press play on pre-vetted tech interns.",
    description:
      "Skip hundreds of resumes. Request the exact skills you need, review vetted candidates, and hire fast.",
    cta: "Request Talent",
    highlights: ["Vetted builders who wield AI", "Zero agency back-and-forth", "₹10,000/mo fair-pay standard"],
  },
];

export const WHO_SHOULD_APPLY = [
  "Developers",
  "AI / ML",
  "Designers",
  "Data",
  "Security",
  "App builders",
  "Cloud",
] as const;

export const COMPANY_ROLES_IN_QUEUE = [
  "Software development",
  "AI / ML",
  "Data & analytics",
  "UI / UX design",
  "Cybersecurity",
  "App development",
  "DevOps & cloud",
  "Product & growth",
] as const;

export interface QueueProfileItem {
  id: string;
  roleTitle: string;
  track: string;
  skillsLine: string;
  skills: string[];
  aiLeverage: string;
  projectHighlight: string;
  candidateLabel: string;
  campusBadge: string;
  availability: string;
  isUpNext?: boolean;
  source?: "curated" | "community";
}

export const INITIAL_QUEUE_PROFILES: QueueProfileItem[] = [
  {
    id: "queue-fullstack",
    roleTitle: "Full-stack developer",
    track: "Software development",
    skillsLine: "React · Node · APIs",
    skills: ["Next.js", "TypeScript", "Node.js", "MongoDB"],
    aiLeverage: "Uses Cursor & Claude Code for rapid integration tests and schema validation.",
    projectHighlight: "Built a real-time campus placement tracker serving 1,400+ student users.",
    candidateLabel: "Aarav M.",
    campusBadge: "Tech Club Lead · 2 shipped SaaS apps",
    availability: "Immediate · 3–6 months",
    isUpNext: true,
    source: "curated",
  },
  {
    id: "queue-aiml",
    roleTitle: "AI / ML builder",
    track: "AI / ML",
    skillsLine: "Python · LLMs · data",
    skills: ["Python", "RAG", "PyTorch", "FastAPI"],
    aiLeverage: "Benchmarks prompt pipelines and builds eval suites for structured extraction.",
    projectHighlight: "Shipped an open-source PDF semantic search & grading assistant.",
    candidateLabel: "Diya K.",
    campusBadge: "AI Society · Hackathon Winner",
    availability: "Immediate · 4–6 months",
    source: "curated",
  },
  {
    id: "queue-designer",
    roleTitle: "Product designer",
    track: "UI / UX design",
    skillsLine: "Figma · UX · prototyping",
    skills: ["Figma", "Design Systems", "UX Research", "Framer"],
    aiLeverage: "Accelerates wireframe exploration with AI prototyping before user testing.",
    projectHighlight: "Redesigned fintech onboarding flow, cutting drop-off by 34% in usability tests.",
    candidateLabel: "Rohan V.",
    campusBadge: "Design Guild · 4 live case studies",
    availability: "Immediate · 3 months",
    source: "curated",
  },
  {
    id: "queue-data",
    roleTitle: "Data analyst",
    track: "Data & analytics",
    skillsLine: "SQL · dashboards · AI tools",
    skills: ["SQL", "Python", "dbt", "Looker Studio"],
    aiLeverage: "Automates cohort anomaly summaries and SQL query generation with AI workflows.",
    projectHighlight: "Built churn prediction & funnel telemetry dashboard for a D2C startup.",
    candidateLabel: "Ananya S.",
    campusBadge: "Analytics Club · Published Notebook",
    availability: "Next month · 3–6 months",
    source: "curated",
  },
];

export const COMMUNITY_NODE_PROFILES = [
  { role: "Full-stack Dev", detail: "Ships React, Node & MongoDB apps fast" },
  { role: "AI / ML Builder", detail: "Builds RAG pipelines & agent workflows" },
  { role: "UI / UX Designer", detail: "Figma systems & user-tested prototypes" },
  { role: "Data Analyst", detail: "SQL, Python & actionable dashboards" },
  { role: "App Builder", detail: "React Native & Flutter mobile products" },
  { role: "Security Lead", detail: "AppSec audits, CTFs & auth hardening" },
  { role: "Cloud & DevOps", detail: "Docker, CI/CD & resilient deployments" },
  { role: "Product & Growth", detail: "Zero-to-one launches & user research" },
] as const;
