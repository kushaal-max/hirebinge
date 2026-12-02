export interface IndividualRecord {
  id: string;
  fullName?: string;
  email?: string;
  phone?: string;
  track?: string;
  college?: string;
  clubName?: string;
  graduationYear?: string;
  skills?: string[];
  projectUrl?: string;
  projectSummary?: string;
  aiTools?: string;
  availability?: string;
  showInQueue?: boolean;
  status?: string;
  adminNotes?: string;
  createdAt?: string | null;
}

export interface CollegeRecord {
  id: string;
  collegeName?: string;
  clubName?: string;
  contactName?: string;
  contactRole?: string;
  email?: string;
  phone?: string;
  memberCount?: string;
  sessionFormat?: string;
  domains?: string[];
  notes?: string;
  status?: string;
  adminNotes?: string;
  createdAt?: string | null;
}

export interface RequirementChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface CompanyRequestRecord {
  id: string;
  companyId?: string | null;
  companyName?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  roleTrack?: string;
  roleTitle?: string;
  skillsRequired?: string;
  durationMonths?: string;
  monthlyStipend?: number;
  positionsCount?: number;
  mentorAvailable?: boolean;
  projectDescription?: string;
  shortlistedCandidateId?: string | null;
  checklist?: RequirementChecklistItem[];
  status?: string;
  adminNotes?: string;
  createdAt?: string | null;
}

export interface CompanyAccountRecord {
  id: string;
  name: string;
  code?: string;
  contactName?: string;
  email: string;
  phone?: string;
  website?: string;
  industry?: string;
  planTier?: "free" | "paid";
  paymentStatus?: "unpaid" | "pending" | "paid";
  planAmount?: number;
  paidAt?: string | null;
  notes?: string;
  createdAt?: string | null;
}

export interface CredentialRecord {
  id: string;
  accountType: "company" | "candidate";
  email: string;
  displayName?: string;
  companyId?: string | null;
  companyName?: string | null;
  applicationId?: string | null;
  status: "active" | "suspended" | "revoked";
  sentStatus?: "not_sent" | "sent";
  sentAt?: string | null;
  sentChannel?: string;
  lastLoginAt?: string | null;
  issuedBy?: string;
  createdAt?: string | null;
}

export interface MatchRecord {
  id: string;
  companyId?: string | null;
  companyName?: string;
  requirementId: string;
  requirementTitle?: string;
  candidateId: string;
  candidateName?: string;
  candidateEmail?: string;
  candidatePhone?: string;
  candidateTrack?: string;
  candidateSkills?: string[];
  stage: string;
  stipendAgreed?: number;
  startDate?: string;
  assignedBy?: string;
  adminNotes?: string;
  companyNotes?: string;
  createdAt?: string | null;
}

export interface AdminCounts {
  total: number;
  individual: number;
  college: number;
  company: number;
  preSavedIndividuals: number;
  pendingIndividuals: number;
  vettedIndividuals: number;
  hiredIndividuals: number;
  partneredColleges: number;
  openCompanies: number;
  avgStipend: number;
  companyAccounts: number;
  paidCompanies: number;
  credentials: number;
  sentCredentials: number;
  matches: number;
  hiredMatches: number;
}

export interface AdminDataResponse {
  ok: boolean;
  mongoConfigured: boolean;
  database: string | null;
  counts: AdminCounts;
  individuals: IndividualRecord[];
  colleges: CollegeRecord[];
  companies: CompanyRequestRecord[];
  companyAccounts: CompanyAccountRecord[];
  credentials: CredentialRecord[];
  matches: MatchRecord[];
  error?: string;
}

export interface IssuedCredentialBanner {
  id: string;
  email: string;
  accountType: "company" | "candidate";
  displayName: string;
  plaintextPassword: string;
}

export function formatAdminDate(iso?: string | null): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function safeExternalUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}
