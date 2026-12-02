import fs from "node:fs";
import path from "node:path";
import { ObjectId } from "mongodb";
import { hashPortalPassword } from "@/lib/portal-auth";

const LOCAL_DB_PATH = path.join(process.cwd(), ".hirebinge-local-db.json");
const DATE_KEYS = new Set([
  "createdAt",
  "updatedAt",
  "paidAt",
  "sentAt",
  "lastLoginAt",
  "passwordChangedAt",
]);

type RawDoc = Record<string, unknown>;
type StoreData = Record<string, RawDoc[]>;

function hydrateDates(obj: RawDoc): RawDoc {
  const out: RawDoc = { ...obj };
  for (const key of Object.keys(out)) {
    const val = out[key];
    if (DATE_KEYS.has(key) && typeof val === "string") {
      const parsed = new Date(val);
      if (!Number.isNaN(parsed.getTime())) {
        out[key] = parsed;
      }
    }
  }
  if (typeof out._id === "string" && ObjectId.isValid(out._id)) {
    out._id = new ObjectId(out._id);
  }
  return out;
}

function dehydrate(obj: RawDoc): RawDoc {
  const out: RawDoc = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v instanceof ObjectId) {
      out[k] = v.toString();
    } else if (v instanceof Date) {
      out[k] = v.toISOString();
    } else {
      out[k] = v;
    }
  }
  return out;
}

function buildSeedStore(): StoreData {
  const now = new Date();
  const earlier = new Date(now.getTime() - 3600 * 1000 * 6);

  const compAId = new ObjectId().toString();
  const compBId = new ObjectId().toString();
  const compCId = new ObjectId().toString();

  const reqA1Id = new ObjectId().toString();
  const reqA2Id = new ObjectId().toString();
  const reqB1Id = new ObjectId().toString();
  const reqC1Id = new ObjectId().toString();

  const cand1Id = new ObjectId().toString();
  const cand2Id = new ObjectId().toString();
  const cand3Id = new ObjectId().toString();
  const cand4Id = new ObjectId().toString();

  const credAId = new ObjectId().toString();
  const credBId = new ObjectId().toString();
  const credCandId = new ObjectId().toString();

  return {
    companies: [
      {
        _id: compAId,
        name: "Company A",
        code: "COMP-A",
        contactName: "Riya Verma",
        email: "companya@hirebinge.in",
        phone: "+91 98111 22334",
        website: "https://companya.example",
        industry: "Software development",
        planTier: "paid",
        paymentStatus: "paid",
        planAmount: 15000,
        paidAt: earlier.toISOString(),
        notes: "Paid Dashboard active — priority engineering & AI interns.",
        createdBy: "admin@hirebinge.in",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: compBId,
        name: "Company B",
        code: "COMP-B",
        contactName: "Siddharth Rao",
        email: "companyb@hirebinge.in",
        phone: "+91 98222 33445",
        website: "",
        industry: "UI / UX design",
        planTier: "free",
        paymentStatus: "unpaid",
        planAmount: 0,
        paidAt: null,
        notes: "Preview account — awaiting paid dashboard activation.",
        createdBy: "admin@hirebinge.in",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: compCId,
        name: "Company C",
        code: "COMP-C",
        contactName: "Neha Malhotra",
        email: "companyc@hirebinge.in",
        phone: "+91 98333 44556",
        website: "",
        industry: "Data & analytics",
        planTier: "free",
        paymentStatus: "pending",
        planAmount: 10000,
        paidAt: null,
        notes: "Invoice pending for Data Analyst requirement.",
        createdBy: "admin@hirebinge.in",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
    ],
    company_requests: [
      {
        _id: reqA1Id,
        companyId: compAId,
        companyName: "Company A",
        contactName: "Riya Verma",
        email: "companya@hirebinge.in",
        phone: "+91 98111 22334",
        roleTrack: "Software development",
        roleTitle: "Full-stack Next.js Intern",
        skillsRequired: "React, Next.js, TypeScript, MongoDB",
        durationMonths: "3 months",
        monthlyStipend: 18000,
        positionsCount: 2,
        mentorAvailable: true,
        projectDescription:
          "Build customer workflow dashboards and REST APIs alongside senior product engineers.",
        checklist: [
          { id: "chk-a1-1", label: "React & Next.js", done: true },
          { id: "chk-a1-2", label: "TypeScript & MongoDB", done: true },
          { id: "chk-a1-3", label: "Stipend ₹18,000/mo verified", done: true },
        ],
        status: "hired",
        createdBy: "admin",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: reqA2Id,
        companyId: compAId,
        companyName: "Company A",
        contactName: "Riya Verma",
        email: "companya@hirebinge.in",
        phone: "+91 98111 22334",
        roleTrack: "AI / ML",
        roleTitle: "AI / ML Builder Intern",
        skillsRequired: "Python, RAG, LLMs, FastAPI",
        durationMonths: "4–6 months",
        monthlyStipend: 20000,
        positionsCount: 1,
        mentorAvailable: true,
        projectDescription:
          "Design evaluation pipelines and structured extraction agents for internal tooling.",
        checklist: [
          { id: "chk-a2-1", label: "Python & FastAPI", done: true },
          { id: "chk-a2-2", label: "RAG & LLM evals", done: false },
          { id: "chk-a2-3", label: "Stipend ₹20,000/mo verified", done: true },
        ],
        status: "shortlisted",
        createdBy: "admin",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: reqB1Id,
        companyId: compBId,
        companyName: "Company B",
        contactName: "Siddharth Rao",
        email: "companyb@hirebinge.in",
        phone: "+91 98222 33445",
        roleTrack: "UI / UX design",
        roleTitle: "Product Designer Intern",
        skillsRequired: "Figma, UX Research, Prototyping",
        durationMonths: "3 months",
        monthlyStipend: 12000,
        positionsCount: 1,
        mentorAvailable: true,
        projectDescription:
          "Own onboarding flows, Figma component library updates, and user testing sessions.",
        checklist: [
          { id: "chk-b1-1", label: "Figma systems", done: false },
          { id: "chk-b1-2", label: "UX prototyping", done: false },
        ],
        status: "open",
        createdBy: "admin",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: reqC1Id,
        companyId: compCId,
        companyName: "Company C",
        contactName: "Neha Malhotra",
        email: "companyc@hirebinge.in",
        phone: "+91 98333 44556",
        roleTrack: "Data & analytics",
        roleTitle: "Data Analyst Intern",
        skillsRequired: "SQL, Python, Dashboards, AI tools",
        durationMonths: "3 months",
        monthlyStipend: 15000,
        positionsCount: 1,
        mentorAvailable: true,
        projectDescription:
          "Automate weekly cohort retention telemetry and executive dashboards.",
        checklist: [
          { id: "chk-c1-1", label: "SQL & Python", done: false },
          { id: "chk-c1-2", label: "BI Dashboards", done: false },
        ],
        status: "open",
        createdBy: "admin",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
    ],
    individual_applications: [
      {
        _id: cand1Id,
        fullName: "Aarav Sharma",
        email: "aarav@hirebinge.in",
        phone: "+91 98765 11111",
        track: "Developers",
        college: "Bennett University",
        clubName: "AI & Coding Society",
        graduationYear: "2027",
        skills: ["Next.js", "TypeScript", "Node.js", "MongoDB"],
        projectUrl: "https://github.com/hirebinge",
        projectSummary:
          "Built a campus placement & mock interview tracker used by 1,400+ students.",
        aiTools: "Uses Cursor & Claude for automated integration tests and schema reviews.",
        availability: "Immediate · 3–6 months",
        showInQueue: true,
        status: "hired",
        adminNotes: "Strong full-stack builder — placed at Company A.",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: cand2Id,
        fullName: "Diya Kapoor",
        email: "diya@hirebinge.in",
        phone: "+91 98765 22222",
        track: "AI / ML",
        college: "IIIT Delhi",
        clubName: "ML Guild",
        graduationYear: "2026",
        skills: ["Python", "RAG", "PyTorch", "FastAPI"],
        projectUrl: "https://github.com/hirebinge",
        projectSummary:
          "Shipped an open-source PDF semantic search and rubric evaluator.",
        aiTools: "Benchmarks prompt pipelines and builds eval harnesses.",
        availability: "Immediate · 4–6 months",
        showInQueue: true,
        status: "vetted",
        adminNotes: "Vetted and shortlisted for Company A AI/ML role.",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: cand3Id,
        fullName: "Rohan Verma",
        email: "rohan@hirebinge.in",
        phone: "+91 98765 33333",
        track: "Designers",
        college: "DTU",
        clubName: "Design Club",
        graduationYear: "2027",
        skills: ["Figma", "UX Research", "Framer", "Prototyping"],
        projectUrl: "https://github.com/hirebinge",
        projectSummary:
          "Redesigned mobile onboarding flow reducing drop-off by 34% in tests.",
        aiTools: "Uses AI wireframe generation for rapid stakeholder alignment.",
        availability: "Immediate · 3 months",
        showInQueue: true,
        status: "pending",
        adminNotes: "Pending review — good match for Company B.",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: cand4Id,
        fullName: "Ananya Singh",
        email: "ananya@hirebinge.in",
        phone: "+91 98765 44444",
        track: "Data",
        college: "NIT Trichy",
        clubName: "Analytics Club",
        graduationYear: "2027",
        skills: ["SQL", "Python", "dbt"],
        projectUrl: "",
        projectSummary: "Pre-saved draft: churn cohort dashboard in progress.",
        aiTools: "SQL query automation & anomaly summaries.",
        availability: "Next month · 3–6 months",
        showInQueue: false,
        status: "pre_saved",
        adminNotes: "Pre-saved draft awaiting final submission.",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
    ],
    college_partnerships: [
      {
        _id: new ObjectId().toString(),
        collegeName: "Bennett University",
        clubName: "AI & Coding Society",
        contactName: "Kushaal Srivastava",
        contactRole: "Partnerships Lead",
        email: "club@bennett.edu.in",
        phone: "+91 80054 50040",
        memberCount: "80–200 active members",
        sessionFormat: "Campus Visit (In-person)",
        domains: ["Developers", "AI / ML", "Designers"],
        notes: "Interested in Spring semester paid internship drive.",
        status: "requested",
        adminNotes: "",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
    ],
    requirement_applications: [
      {
        _id: new ObjectId().toString(),
        companyId: compAId,
        companyName: "Company A",
        requirementId: reqA1Id,
        requirementTitle: "Full-stack Next.js Intern",
        candidateId: cand1Id,
        candidateName: "Aarav Sharma",
        candidateEmail: "aarav@hirebinge.in",
        candidatePhone: "+91 98765 11111",
        candidateTrack: "Developers",
        candidateSkills: ["Next.js", "TypeScript", "Node.js", "MongoDB"],
        stage: "hired",
        stipendAgreed: 18000,
        startDate: "15 Dec 2026",
        assignedBy: "admin@hirebinge.in",
        adminNotes: "Offer accepted.",
        companyNotes: "Onboarding docs sent.",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: new ObjectId().toString(),
        companyId: compAId,
        companyName: "Company A",
        requirementId: reqA2Id,
        requirementTitle: "AI / ML Builder Intern",
        candidateId: cand2Id,
        candidateName: "Diya Kapoor",
        candidateEmail: "diya@hirebinge.in",
        candidatePhone: "+91 98765 22222",
        candidateTrack: "AI / ML",
        candidateSkills: ["Python", "RAG", "PyTorch", "FastAPI"],
        stage: "shortlisted",
        stipendAgreed: 20000,
        startDate: "",
        assignedBy: "admin@hirebinge.in",
        adminNotes: "Top RAG builder pick.",
        companyNotes: "",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
    ],
    portal_credentials: [
      {
        _id: credAId,
        accountType: "company",
        email: "companya@hirebinge.in",
        displayName: "Company A",
        companyId: compAId,
        companyName: "Company A",
        applicationId: null,
        passwordHash: hashPortalPassword("CompanyA@2026"),
        passwordChangedAt: earlier.toISOString(),
        status: "active",
        sentStatus: "sent",
        sentAt: earlier.toISOString(),
        sentChannel: "email",
        lastLoginAt: null,
        issuedBy: "admin@hirebinge.in",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: credBId,
        accountType: "company",
        email: "companyb@hirebinge.in",
        displayName: "Company B",
        companyId: compBId,
        companyName: "Company B",
        applicationId: null,
        passwordHash: hashPortalPassword("CompanyB@2026"),
        passwordChangedAt: earlier.toISOString(),
        status: "active",
        sentStatus: "not_sent",
        sentAt: null,
        sentChannel: "manual",
        lastLoginAt: null,
        issuedBy: "admin@hirebinge.in",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        _id: credCandId,
        accountType: "candidate",
        email: "aarav@hirebinge.in",
        displayName: "Aarav Sharma",
        companyId: null,
        companyName: null,
        applicationId: cand1Id,
        passwordHash: hashPortalPassword("Candidate@2026"),
        passwordChangedAt: earlier.toISOString(),
        status: "active",
        sentStatus: "sent",
        sentAt: earlier.toISOString(),
        sentChannel: "email",
        lastLoginAt: null,
        issuedBy: "admin@hirebinge.in",
        createdAt: earlier.toISOString(),
        updatedAt: now.toISOString(),
      },
    ],
  };
}

function readStore(): StoreData {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const seeded = buildSeedStore();
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(seeded, null, 2), "utf8");
    return seeded;
  }
  try {
    const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
    return JSON.parse(raw) as StoreData;
  } catch {
    const seeded = buildSeedStore();
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(seeded, null, 2), "utf8");
    return seeded;
  }
}

function writeStore(data: StoreData): void {
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf8");
}

function normalizeScalar(v: unknown): unknown {
  if (v instanceof ObjectId) return v.toString();
  if (v instanceof Date) return v.toISOString();
  return v;
}

function matchesCondition(doc: RawDoc, filter: RawDoc): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === "$or" && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesCondition(doc, sub as RawDoc))) {
        return false;
      }
      continue;
    }

    const docVal = normalizeScalar(doc[key]);

    if (cond && typeof cond === "object" && !(cond instanceof ObjectId) && !(cond instanceof Date)) {
      const opObj = cond as Record<string, unknown>;
      if ("$in" in opObj && Array.isArray(opObj.$in)) {
        const list = opObj.$in.map(normalizeScalar);
        if (!list.includes(docVal)) return false;
      }
      if ("$nin" in opObj && Array.isArray(opObj.$nin)) {
        const list = opObj.$nin.map(normalizeScalar);
        if (list.includes(docVal)) return false;
      }
      if ("$ne" in opObj) {
        if (docVal === normalizeScalar(opObj.$ne)) return false;
      }
      if ("$regex" in opObj && typeof opObj.$regex === "string") {
        const flags = typeof opObj.$options === "string" ? opObj.$options : "";
        const rx = new RegExp(opObj.$regex, flags);
        if (typeof docVal !== "string" || !rx.test(docVal)) return false;
      }
      continue;
    }

    if (docVal !== normalizeScalar(cond)) {
      return false;
    }
  }
  return true;
}

function applyProjection(doc: RawDoc, projection?: Record<string, number>): RawDoc {
  if (!projection || Object.keys(projection).length === 0) {
    return doc;
  }
  const keys = Object.keys(projection);
  const isExclusion = keys.every((k) => projection[k] === 0);
  if (isExclusion) {
    const copy = { ...doc };
    for (const k of keys) {
      delete copy[k];
    }
    return copy;
  }

  const out: RawDoc = {};
  if (projection._id !== 0 && doc._id !== undefined) {
    out._id = doc._id;
  }
  for (const k of keys) {
    if (projection[k] === 1 && doc[k] !== undefined) {
      out[k] = doc[k];
    }
  }
  return out;
}

class LocalCursor {
  private docs: RawDoc[];
  private projection?: Record<string, number>;
  private sortSpec?: Record<string, number>;
  private limitCount?: number;

  constructor(docs: RawDoc[], projection?: Record<string, number>) {
    this.docs = docs;
    this.projection = projection;
  }

  sort(spec: Record<string, number>): this {
    this.sortSpec = spec;
    return this;
  }

  limit(n: number): this {
    this.limitCount = n;
    return this;
  }

  async toArray(): Promise<RawDoc[]> {
    let items = [...this.docs];
    if (this.sortSpec) {
      const entries = Object.entries(this.sortSpec);
      items.sort((a, b) => {
        for (const [field, dir] of entries) {
          const av = normalizeScalar(a[field]);
          const bv = normalizeScalar(b[field]);
          if (av === bv) continue;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          const cmp = String(av).localeCompare(String(bv));
          if (cmp !== 0) return dir < 0 ? -cmp : cmp;
        }
        return 0;
      });
    }
    if (typeof this.limitCount === "number") {
      items = items.slice(0, this.limitCount);
    }
    return items.map((d) => applyProjection(hydrateDates(d), this.projection));
  }
}

class LocalCollection {
  constructor(private name: string) {}

  private list(): RawDoc[] {
    const store = readStore();
    return store[this.name] || [];
  }

  find(filter: RawDoc = {}, options?: { projection?: Record<string, number> }) {
    const matched = this.list().filter((doc) => matchesCondition(doc, filter));
    return new LocalCursor(matched, options?.projection);
  }

  async findOne(
    filter: RawDoc = {},
    options?: { projection?: Record<string, number> }
  ): Promise<RawDoc | null> {
    const found = this.list().find((doc) => matchesCondition(doc, filter));
    if (!found) return null;
    return applyProjection(hydrateDates(found), options?.projection);
  }

  async insertOne(doc: RawDoc): Promise<{ insertedId: ObjectId }> {
    const store = readStore();
    const arr = store[this.name] || [];
    const newId = doc._id instanceof ObjectId ? doc._id : new ObjectId();
    const toSave = dehydrate({ ...doc, _id: newId });
    arr.push(toSave);
    store[this.name] = arr;
    writeStore(store);
    return { insertedId: newId };
  }

  async updateOne(
    filter: RawDoc,
    update: { $set?: RawDoc }
  ): Promise<{ matchedCount: number; modifiedCount: number }> {
    const store = readStore();
    const arr = store[this.name] || [];
    const idx = arr.findIndex((doc) => matchesCondition(doc, filter));
    if (idx === -1) return { matchedCount: 0, modifiedCount: 0 };
    if (update.$set) {
      arr[idx] = { ...arr[idx], ...dehydrate(update.$set) };
    }
    store[this.name] = arr;
    writeStore(store);
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async updateMany(
    filter: RawDoc,
    update: { $set?: RawDoc }
  ): Promise<{ matchedCount: number; modifiedCount: number }> {
    const store = readStore();
    const arr = store[this.name] || [];
    let count = 0;
    const setFields = update.$set ? dehydrate(update.$set) : {};
    for (let i = 0; i < arr.length; i++) {
      if (matchesCondition(arr[i], filter)) {
        arr[i] = { ...arr[i], ...setFields };
        count++;
      }
    }
    if (count > 0) {
      store[this.name] = arr;
      writeStore(store);
    }
    return { matchedCount: count, modifiedCount: count };
  }

  async deleteOne(filter: RawDoc): Promise<{ deletedCount: number }> {
    const store = readStore();
    const arr = store[this.name] || [];
    const idx = arr.findIndex((doc) => matchesCondition(doc, filter));
    if (idx === -1) return { deletedCount: 0 };
    arr.splice(idx, 1);
    store[this.name] = arr;
    writeStore(store);
    return { deletedCount: 1 };
  }
}

export class LocalDatabase {
  databaseName = "hirebinge-local-preview";

  collection(name: string): LocalCollection {
    return new LocalCollection(name);
  }

  async command(_cmd: Record<string, unknown>): Promise<{ ok: number }> {
    readStore();
    return { ok: 1 };
  }
}

export function getLocalDatabase(): LocalDatabase {
  return new LocalDatabase();
}
