"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { BRAND, COMPANY_ROLES_IN_QUEUE, WHO_SHOULD_APPLY } from "@/lib/hirebinge-data";
import { CheckBadgeIcon, HirebingeLogo, PlayCircleIcon } from "@/components/BrandIcons";

interface CompanyProfile {
  id: string;
  name: string;
  code?: string;
  contactName?: string;
  email: string;
  phone?: string;
  website?: string;
  industry?: string;
  planTier?: string;
  paymentStatus?: string;
  planAmount?: number;
  paidAt?: string | null;
}

interface CompanyRequirement {
  id: string;
  roleTrack?: string;
  roleTitle?: string;
  skillsRequired?: string;
  durationMonths?: string;
  monthlyStipend?: number;
  positionsCount?: number;
  projectDescription?: string;
  status?: string;
  createdAt?: string | null;
}

interface CompanyMatchApp {
  id: string;
  requirementId: string;
  requirementTitle?: string;
  candidateId: string;
  candidateName?: string;
  candidateEmail?: string;
  candidatePhone?: string;
  candidateTrack?: string;
  candidateSkills?: string[];
  projectUrl?: string;
  projectSummary?: string;
  aiTools?: string;
  college?: string;
  clubName?: string;
  availability?: string;
  stage?: string;
  stipendAgreed?: number;
  startDate?: string;
  companyNotes?: string;
  createdAt?: string | null;
}

interface VettedPoolCandidate {
  id: string;
  fullName?: string;
  track?: string;
  skills?: string[];
  college?: string;
  clubName?: string;
  projectSummary?: string;
  aiTools?: string;
  availability?: string;
  status?: string;
}

interface CandidateAppDoc {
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
  status?: string;
}

interface CandidateMatchDoc {
  id: string;
  companyName?: string;
  requirementTitle?: string;
  stage?: string;
  stipendAgreed?: number;
  startDate?: string;
  createdAt?: string | null;
}

interface PortalDashboardPayload {
  ok: boolean;
  accountType: "company" | "candidate";
  isPaid?: boolean;
  company?: CompanyProfile;
  requirements?: CompanyRequirement[];
  applications?: CompanyMatchApp[];
  hired?: CompanyMatchApp[];
  vettedPool?: VettedPoolCandidate[];
  credential?: {
    id: string;
    email: string;
    displayName?: string;
    status?: string;
    sentStatus?: string;
    lastLoginAt?: string | null;
  };
  application?: CandidateAppDoc | null;
  matches?: CandidateMatchDoc[];
  error?: string;
}

interface PortalClientProps {
  initialAuthenticated: boolean;
  localMode?: boolean;
}

type CompanyTab = "overview" | "requirements" | "applications" | "pool" | "hired" | "security";
type CandidateTab = "application" | "matches" | "security";

const STAGES = ["pre_saved", "pending", "shortlisted", "interviewing", "hired", "rejected"] as const;

const LOCAL_DEMO_ACCOUNTS = [
  {
    label: "Company A (Paid Dashboard)",
    email: "companya@hirebinge.in",
    password: "CompanyA@2026",
  },
  {
    label: "Company B (Unpaid Preview)",
    email: "companyb@hirebinge.in",
    password: "CompanyB@2026",
  },
  {
    label: "Candidate (Aarav Sharma)",
    email: "aarav@hirebinge.in",
    password: "Candidate@2026",
  },
] as const;

function safeUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) return trimmed;
  return null;
}

export function PortalClient({
  initialAuthenticated,
  localMode = false,
}: PortalClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [dashboard, setDashboard] = useState<PortalDashboardPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [companyTab, setCompanyTab] = useState<CompanyTab>("overview");
  const [candidateTab, setCandidateTab] = useState<CandidateTab>("application");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Company filters & new requirement form
  const [reqFilter, setReqFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [showNewReq, setShowNewReq] = useState(false);
  const [newReqTitle, setNewReqTitle] = useState("");
  const [newReqTrack, setNewReqTrack] = useState<string>(COMPANY_ROLES_IN_QUEUE[0]);
  const [newReqSkills, setNewReqSkills] = useState("");
  const [newReqDuration, setNewReqDuration] = useState("3 months");
  const [newReqStipend, setNewReqStipend] = useState("15000");
  const [newReqPositions, setNewReqPositions] = useState("1");
  const [newReqDesc, setNewReqDesc] = useState("");
  const [poolTargetReq, setPoolTargetReq] = useState("");

  // Company match note/stipend drafts
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [stipendDrafts, setStipendDrafts] = useState<Record<string, string>>({});
  const [startDateDrafts, setStartDateDrafts] = useState<Record<string, string>>({});

  // Candidate profile form state
  const [candName, setCandName] = useState("");
  const [candPhone, setCandPhone] = useState("");
  const [candTrack, setCandTrack] = useState<string>(WHO_SHOULD_APPLY[0]);
  const [candCollege, setCandCollege] = useState("");
  const [candClub, setCandClub] = useState("");
  const [candGradYear, setCandGradYear] = useState("2027");
  const [candSkills, setCandSkills] = useState("");
  const [candProjectUrl, setCandProjectUrl] = useState("");
  const [candProjectSummary, setCandProjectSummary] = useState("");
  const [candAiTools, setCandAiTools] = useState("");
  const [candAvailability, setCandAvailability] = useState("Immediate · 3–6 months");

  // Password change state
  const [currPass, setCurrPass] = useState("");
  const [nextPass, setNextPass] = useState("");
  const [saving, setSaving] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/portal/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        setDashboard(null);
        return;
      }
      const json = (await res.json()) as PortalDashboardPayload;
      if (res.ok && json.ok) {
        setDashboard(json);

        if (json.accountType === "company") {
          if (json.requirements && json.requirements.length > 0 && !poolTargetReq) {
            setPoolTargetReq(json.requirements[0].id);
          }
          const nDrafts: Record<string, string> = {};
          const sDrafts: Record<string, string> = {};
          const dDrafts: Record<string, string> = {};
          for (const app of json.applications || []) {
            nDrafts[app.id] = app.companyNotes || "";
            sDrafts[app.id] = String(app.stipendAgreed || 10000);
            dDrafts[app.id] = app.startDate || "";
          }
          setNoteDrafts(nDrafts);
          setStipendDrafts(sDrafts);
          setStartDateDrafts(dDrafts);
        }

        if (json.accountType === "candidate") {
          const app = json.application;
          setCandName(app?.fullName || json.credential?.displayName || "");
          setCandPhone(app?.phone || "");
          setCandTrack(app?.track || WHO_SHOULD_APPLY[0]);
          setCandCollege(app?.college || "");
          setCandClub(app?.clubName || "");
          setCandGradYear(app?.graduationYear || "2027");
          setCandSkills(Array.isArray(app?.skills) ? app.skills.join(", ") : "");
          setCandProjectUrl(app?.projectUrl || "");
          setCandProjectSummary(app?.projectSummary || "");
          setCandAiTools(app?.aiTools || "");
          setCandAvailability(app?.availability || "Immediate · 3–6 months");
        }
      } else {
        showToast(json.error || "Unable to load portal dashboard.");
      }
    } catch {
      showToast("Network error loading portal.");
    } finally {
      setLoading(false);
    }
  }, [poolTargetReq]);

  useEffect(() => {
    if (authenticated) {
      loadDashboard();
    }
  }, [authenticated, loadDashboard]);

  const performPortalLogin = async (emailVal: string, passwordVal: string) => {
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailVal.trim(), password: passwordVal }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLoginError(json.error || "Invalid credentials.");
      } else if (typeof json.redirectTo === "string" && json.redirectTo) {
        window.location.assign(json.redirectTo);
      } else {
        setAuthenticated(true);
        setLoginPassword("");
      }
    } catch {
      setLoginError("Network error signing in.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await performPortalLogin(loginEmail, loginPassword);
  };

  const handleLogout = async () => {
    await fetch("/api/portal/logout", { method: "POST" });
    setAuthenticated(false);
    setDashboard(null);
  };

  const handleCreateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/portal/company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_requirement",
          roleTitle: newReqTitle,
          roleTrack: newReqTrack,
          skillsRequired: newReqSkills,
          durationMonths: newReqDuration,
          monthlyStipend: Number(newReqStipend),
          positionsCount: Number(newReqPositions) || 1,
          projectDescription: newReqDesc,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not create requirement.");
      } else {
        showToast(json.message);
        setNewReqTitle("");
        setNewReqSkills("");
        setNewReqDesc("");
        setShowNewReq(false);
        await loadDashboard();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCompanyMatch = async (
    id: string,
    payload: {
      stage?: string;
      stipendAgreed?: number;
      startDate?: string;
      companyNotes?: string;
    }
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/portal/company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_match", id, ...payload }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not update candidate stage.");
      } else {
        showToast("Updated in MongoDB");
        await loadDashboard();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRequirementStatus = async (id: string, currentStatus?: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/portal/company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_requirement",
          id,
          status: currentStatus === "closed" ? "open" : "closed",
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(json.message);
        await loadDashboard();
      } else {
        showToast(json.error || "Failed to update requirement.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleShortlistFromPool = async (
    candidateId: string,
    stage: "pre_saved" | "shortlisted"
  ) => {
    if (!poolTargetReq) {
      showToast("Create or select a requirement first.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/portal/company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "shortlist_candidate",
          requirementId: poolTargetReq,
          candidateId,
          stage,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not add candidate.");
      } else {
        showToast(json.message);
        await loadDashboard();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCandidateApp = async (mode: "pre_save" | "submit") => {
    setSaving(true);
    try {
      const res = await fetch("/api/portal/candidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          fullName: candName,
          phone: candPhone,
          track: candTrack,
          college: candCollege,
          clubName: candClub,
          graduationYear: candGradYear,
          skills: candSkills,
          projectUrl: candProjectUrl,
          projectSummary: candProjectSummary,
          aiTools: candAiTools,
          availability: candAvailability,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Failed to save application.");
      } else {
        showToast(json.message);
        await loadDashboard();
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/portal/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: currPass, newPassword: nextPass }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not update password.");
      } else {
        showToast(json.message);
        setCurrPass("");
        setNextPass("");
      }
    } finally {
      setSaving(false);
    }
  };

  const filteredApplications = useMemo(() => {
    return (dashboard?.applications || []).filter((item) => {
      if (reqFilter !== "all" && item.requirementId !== reqFilter) return false;
      if (stageFilter !== "all" && item.stage !== stageFilter) return false;
      return true;
    });
  }, [dashboard?.applications, reqFilter, stageFilter]);

  // 1. Unauthenticated Login Gate
  if (!authenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-black">
        <header className="sticky top-0 z-40 border-b-[1.75px] border-black bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <Link href="/" aria-label="hirebinge home">
              <HirebingeLogo size="md" />
            </Link>

            <nav
              className="flex flex-wrap items-center gap-1.5 sm:gap-2"
              aria-label="Primary navigation"
            >
              <Link
                href="/individual#talent-form"
                className="rounded-full border-[1.5px] border-black bg-white px-3 py-1.5 text-xs font-bold text-black transition-colors hover:bg-[#F2F2F2]"
              >
                Candidate Request
              </Link>
              <Link
                href="/company#company-role-form"
                className="rounded-full border-[1.5px] border-black bg-white px-3 py-1.5 text-xs font-bold text-black transition-colors hover:bg-[#F2F2F2]"
              >
                Company Request
              </Link>
              <Link
                href="/portal"
                className="rounded-full border-[1.5px] border-black bg-black px-3 py-1.5 text-xs font-bold text-white"
              >
                Portal
              </Link>
            </nav>

            <div className="flex items-center gap-2.5">
              <span className="hidden text-xs font-bold uppercase tracking-[0.07em] text-black md:inline">
                CREDENTIAL PORTAL
              </span>
              <Link
                href="/admin"
                className="rounded-full border-[1.5px] border-black bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-black transition-colors hover:bg-[#F2F2F2]"
              >
                Admin
              </Link>
            </div>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[20px] border-2 border-black bg-white p-6 shadow-[6px_6px_0_0_#000000] sm:p-8">
            <div className="flex items-center justify-between">
              <span className="hb-pill-dark">PORTAL ACCESS</span>
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-[-0.02em]">
              Sign in with your credentials
            </h1>
            <p className="mt-1.5 text-sm text-neutral-700">
              Enter the login email &amp; password sent to you by hirebinge Admin to open your
              Company Paid Dashboard or Saved Application Portal.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="portalEmail" className="hb-label">
                  Portal Email
                </label>
                <input
                  id="portalEmail"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="company@domain.com or applicant@email.com"
                  className="hb-input"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="portalPassword" className="hb-label">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    className="text-[11px] font-bold text-neutral-700 underline underline-offset-2 hover:text-black"
                  >
                    {showLoginPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  id="portalPassword"
                  type={showLoginPassword ? "text" : "password"}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="HB-xxxxx-xxxxx"
                  className="hb-input"
                />
              </div>

              {loginError ? (
                <div className="rounded-[12px] border-[1.5px] border-black bg-[#F2F2F2] px-3.5 py-2.5 text-xs font-bold">
                  {loginError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loggingIn}
                className="hb-btn-primary w-full"
              >
                <span>{loggingIn ? "Signing in..." : "Enter Portal"}</span>
                <span aria-hidden="true">▶</span>
              </button>
            </form>

            {localMode ? (
              <div className="mt-5 rounded-[14px] border-[1.5px] border-black bg-[#F2F2F2] p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em]">
                  LOCAL MODE (NO MONGODB_URI YET) · QUICK LOGIN
                </p>
                <p className="mt-1 text-xs text-neutral-700">
                  Click any account below to test immediately without MongoDB:
                </p>
                <div className="mt-3 space-y-2">
                  {LOCAL_DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loggingIn}
                      onClick={() => {
                        setLoginEmail(acc.email);
                        setLoginPassword(acc.password);
                        performPortalLogin(acc.email, acc.password);
                      }}
                      className="flex w-full items-center justify-between rounded-[10px] border border-black bg-white px-3 py-2 text-left text-xs transition-colors hover:bg-black hover:text-white"
                    >
                      <span>
                        <strong className="block">{acc.label}</strong>
                        <span className="opacity-80">{acc.email}</span>
                      </span>
                      <span className="font-bold">Login ▶</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-black/15 pt-4 text-xs text-neutral-600">
              <Link href="/" className="font-bold text-black underline underline-offset-4">
                Back to home
              </Link>
              <Link href="/admin" className="font-bold text-black underline underline-offset-4">
                Admin login →
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Loading state
  if (!dashboard) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-black">
        <div className="hb-card p-6 text-center">
          <PlayCircleIcon className="mx-auto h-10 w-10 animate-pulse" />
          <p className="mt-3 text-sm font-bold">Loading your hirebinge portal...</p>
        </div>
      </div>
    );
  }

  // 2. COMPANY PAID DASHBOARD (With Left Sidebar Navigation)
  if (dashboard.accountType === "company") {
    const company = dashboard.company!;
    const requirements = dashboard.requirements || [];
    const applications = dashboard.applications || [];
    const hired = dashboard.hired || [];
    const vettedPool = dashboard.vettedPool || [];
    const isPaid = Boolean(dashboard.isPaid);

    const companyNav: {
      id: CompanyTab;
      label: string;
      icon: React.ReactNode;
      badge?: string | number;
    }[] = [
      {
        id: "overview",
        label: "Analytics & Overview",
        icon: <BarChart3 className="h-4 w-4 shrink-0" />,
      },
      {
        id: "requirements",
        label: "Requirements",
        icon: <FileText className="h-4 w-4 shrink-0" />,
        badge: requirements.length,
      },
      {
        id: "applications",
        label: "Applications",
        icon: <Briefcase className="h-4 w-4 shrink-0" />,
        badge: applications.length,
      },
      {
        id: "pool",
        label: "Vetted Pool",
        icon: <Users className="h-4 w-4 shrink-0" />,
        badge: isPaid ? vettedPool.length : "Locked",
      },
      {
        id: "hired",
        label: "Hired Interns",
        icon: <CheckCircle2 className="h-4 w-4 shrink-0" />,
        badge: hired.length,
      },
      {
        id: "security",
        label: "Password & Security",
        icon: <ShieldCheck className="h-4 w-4 shrink-0" />,
      },
    ];

    const companySectionTitles: Record<CompanyTab, string> = {
      overview: "Company Analytics & Overview",
      requirements: "Company Requirements",
      applications: "Matched & Shortlisted Applications",
      pool: "Vetted Talent Pool",
      hired: "Hired Interns",
      security: "Password & Security",
    };

    const companySidebar = (
      <div className="flex h-full flex-col justify-between p-4">
        <div>
          <div className="border-b-[1.5px] border-black pb-4">
            <Link href="/" className="inline-block">
              <HirebingeLogo size="sm" />
            </Link>
            <p className="mt-3 text-sm font-bold">{company.name}</p>
            <span
              className={`mt-1.5 inline-block rounded-full border-[1.5px] border-black px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                isPaid ? "bg-black text-white" : "bg-[#F2F2F2] text-black"
              }`}
            >
              {isPaid ? "PAID DASHBOARD ACTIVE" : "PAYMENT PENDING"}
            </span>
          </div>

          <nav className="mt-5 space-y-1.5" aria-label="Company portal navigation">
            {companyNav.map((item) => {
              const active = companyTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCompanyTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-[11px] border-[1.5px] px-3 py-2 text-left text-xs font-bold transition-colors ${
                    active
                      ? "border-black bg-black text-white"
                      : "border-transparent text-black hover:border-black hover:bg-[#F2F2F2]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        active
                          ? "bg-white text-black"
                          : "border border-black/30 bg-[#F2F2F2] text-black"
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 space-y-2 border-t-[1.5px] border-black pt-4">
          <p className="truncate px-1 text-[11px] text-neutral-600">{company.email}</p>
          <div className="grid grid-cols-2 gap-1.5">
            <Link href="/" className="hb-btn-secondary py-1 px-2 text-[10px]">
              Home
            </Link>
            <Link href="/company" className="hb-btn-secondary py-1 px-2 text-[10px]">
              Post Role
            </Link>
            <Link href="/apply" className="hb-btn-secondary py-1 px-2 text-[10px]">
              Apply
            </Link>
            <Link href="/admin" className="hb-btn-secondary py-1 px-2 text-[10px]">
              Admin
            </Link>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="hb-btn-primary w-full py-2 px-3 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    );

    return (
      <div className="min-h-screen flex bg-white text-black">
        {toast ? (
          <div className="fixed bottom-5 right-5 z-50 rounded-full border-2 border-black bg-black px-5 py-2.5 text-xs font-bold text-white shadow-lg">
            {toast}
          </div>
        ) : null}

        <aside className="hidden w-64 shrink-0 border-r-[1.75px] border-black bg-white lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">{companySidebar}</div>
        </aside>

        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 h-full w-64 max-w-[82vw] overflow-y-auto border-r-2 border-black bg-white">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close sidebar"
                className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-black bg-white"
              >
                <X className="h-4 w-4" />
              </button>
              {companySidebar}
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b-[1.75px] border-black bg-white/95 backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open portal sidebar"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border-[1.5px] border-black bg-white lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <h1 className="text-lg font-bold sm:text-xl">
                  {companySectionTitles[companyTab]}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCompanyTab("requirements");
                    setShowNewReq(true);
                  }}
                  className="hb-btn-primary py-1.5 px-3.5 text-xs"
                >
                  <span>+ Request Talent</span>
                </button>
                <button
                  type="button"
                  onClick={loadDashboard}
                  disabled={loading}
                  className="hb-btn-secondary py-1.5 px-3 text-xs"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6">
            {!isPaid ? (
              <div className="mb-6 hb-card-muted flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="flex items-start gap-3">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-sm font-bold">
                      Paid Dashboard features are locked until payment is verified by Admin.
                    </p>
                    <p className="mt-1 text-xs text-neutral-700">
                      You can still post &amp; view your Requirements and track progress. To unlock
                      direct candidate contact info, AI workflows, Vetted Pool shortlisting, and
                      hiring stage controls, reach out to{" "}
                      <span className="font-bold">{BRAND.contact.name}</span> ({BRAND.contact.phone}).
                    </p>
                  </div>
                </div>
                <a
                  href={BRAND.contact.whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="hb-btn-primary py-2 px-4 text-xs"
                >
                  Activate Paid Access ▶
                </a>
              </div>
            ) : null}

            {/* KPI Strip shown only on Overview */}
            {companyTab === "overview" ? (
              <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="hb-card p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
                    DASHBOARD STATUS
                  </p>
                  <p className="mt-2 text-2xl font-bold">
                    {isPaid ? "Paid Partner" : "Unpaid / Preview"}
                  </p>
                  <p className="mt-1 text-xs text-neutral-700">
                    {company.planAmount
                      ? `Plan: ₹${company.planAmount.toLocaleString("en-IN")}`
                      : `Code: ${company.code || "PARTNER"}`}
                  </p>
                </div>

                <div className="hb-card-muted p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
                    REQUIREMENTS
                  </p>
                  <p className="mt-2 text-3xl font-bold">{requirements.length}</p>
                  <p className="mt-1 text-xs text-neutral-700">
                    {requirements.filter((r) => r.status !== "closed").length} active roles
                  </p>
                </div>

                <div className="hb-card p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
                    APPLICATIONS
                  </p>
                  <p className="mt-2 text-3xl font-bold">{applications.length}</p>
                  <p className="mt-1 text-xs text-neutral-700">
                    {applications.filter((a) => a.stage === "shortlisted" || a.stage === "interviewing").length}{" "}
                    shortlisted / interviewing
                  </p>
                </div>

                <div className="hb-card-muted p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
                    HIRED INTERNS
                  </p>
                  <p className="mt-2 text-3xl font-bold">{hired.length}</p>
                  <p className="mt-1 text-xs text-neutral-700">Placed through hirebinge</p>
                </div>
              </div>
            ) : null}

            {/* Overview Tab */}
            {companyTab === "overview" ? (
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 hb-card p-6 space-y-3">
                <span className="hb-pill-dark">COMPANY ACCOUNT</span>
                <h2 className="text-2xl font-bold">{company.name}</h2>
                <div className="space-y-1.5 text-sm">
                  <p>
                    <span className="font-bold">Code:</span> {company.code || "—"}
                  </p>
                  <p>
                    <span className="font-bold">Contact:</span> {company.contactName || "—"}
                  </p>
                  <p>
                    <span className="font-bold">Login Email:</span> {company.email}
                  </p>
                  <p>
                    <span className="font-bold">Phone:</span> {company.phone || "—"}
                  </p>
                  <p>
                    <span className="font-bold">Payment Status:</span>{" "}
                    <span className="uppercase font-bold">
                      {company.paymentStatus || (isPaid ? "paid" : "unpaid")}
                    </span>
                  </p>
                </div>
                <div className="pt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCompanyTab("requirements");
                      setShowNewReq(true);
                    }}
                    className="hb-btn-primary py-2 px-4 text-xs"
                  >
                    + Post Requirement
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompanyTab("applications")}
                    className="hb-btn-secondary py-2 px-4 text-xs"
                  >
                    Review Applications
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 hb-card-muted p-6">
                <h3 className="text-lg font-bold">Recent Pipeline Activity</h3>
                {applications.length === 0 ? (
                  <p className="mt-3 text-sm text-neutral-700">
                    No candidates matched to your requirements yet. Post a requirement or shortlist
                    from the Vetted Pool!
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {applications.slice(0, 5).map((app) => (
                      <div
                        key={app.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border-[1.5px] border-black bg-white px-4 py-3 text-sm"
                      >
                        <div>
                          <p className="font-bold">{app.candidateName}</p>
                          <p className="text-xs text-neutral-600">
                            {app.requirementTitle} · {app.candidateTrack}
                          </p>
                        </div>
                        <span className="rounded-full bg-black px-3 py-0.5 text-[11px] font-bold uppercase text-white">
                          {app.stage}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* Requirements Tab */}
          {companyTab === "requirements" ? (
            <div className="mt-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Your Company Requirements</h2>
                <button
                  type="button"
                  onClick={() => setShowNewReq((v) => !v)}
                  className="hb-btn-primary py-2 px-4 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{showNewReq ? "Close Form" : "New Requirement"}</span>
                </button>
              </div>

              {showNewReq ? (
                <form onSubmit={handleCreateRequirement} className="hb-card-muted p-6">
                  <h3 className="text-lg font-bold">Add Hiring Requirement</h3>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="hb-label">Role Title *</label>
                      <input
                        required
                        value={newReqTitle}
                        onChange={(e) => setNewReqTitle(e.target.value)}
                        placeholder="e.g. Full-stack Next.js Intern"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label className="hb-label">Track *</label>
                      <select
                        value={newReqTrack}
                        onChange={(e) => setNewReqTrack(e.target.value)}
                        className="hb-input"
                      >
                        {COMPANY_ROLES_IN_QUEUE.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="hb-label">Monthly Stipend (₹ Min 10,000) *</label>
                      <input
                        type="number"
                        min={10000}
                        step={1000}
                        required
                        value={newReqStipend}
                        onChange={(e) => setNewReqStipend(e.target.value)}
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label className="hb-label">Required Skills *</label>
                      <input
                        required
                        value={newReqSkills}
                        onChange={(e) => setNewReqSkills(e.target.value)}
                        placeholder="React, TypeScript, MongoDB..."
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label className="hb-label">Duration</label>
                      <select
                        value={newReqDuration}
                        onChange={(e) => setNewReqDuration(e.target.value)}
                        className="hb-input"
                      >
                        <option value="2 months">2 months</option>
                        <option value="3 months">3 months</option>
                        <option value="4–6 months">4–6 months</option>
                        <option value="6 months (PPO possible)">6 months (PPO possible)</option>
                      </select>
                    </div>
                    <div>
                      <label className="hb-label">Positions</label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={newReqPositions}
                        onChange={(e) => setNewReqPositions(e.target.value)}
                        className="hb-input"
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="hb-label">Project &amp; Responsibilities *</label>
                    <textarea
                      rows={3}
                      required
                      value={newReqDesc}
                      onChange={(e) => setNewReqDesc(e.target.value)}
                      placeholder="What the intern will build and learn..."
                      className="hb-input"
                    />
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button type="submit" disabled={saving} className="hb-btn-primary py-2 px-5 text-xs">
                      {saving ? "Saving..." : "Create Requirement ▶"}
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="space-y-4">
                {requirements.map((req) => (
                  <div key={req.id} className="hb-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold">
                            {req.roleTitle || req.roleTrack}
                          </h3>
                          <span className="rounded-full border border-black bg-[#F2F2F2] px-2.5 py-0.5 text-xs font-bold">
                            ₹{(req.monthlyStipend || 0).toLocaleString("en-IN")}/mo
                          </span>
                          <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            {req.status || "open"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-neutral-700">
                          {req.roleTrack} · {req.durationMonths} · Skills: {req.skillsRequired}
                        </p>
                        <p className="mt-2 text-sm text-neutral-800">{req.projectDescription}</p>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleRequirementStatus(req.id, req.status)}
                        className="hb-btn-secondary py-1.5 px-3 text-xs"
                      >
                        {req.status === "closed" ? "Reopen" : "Close Role"}
                      </button>
                    </div>
                  </div>
                ))}
                {requirements.length === 0 ? (
                  <div className="hb-card p-8 text-center text-sm text-neutral-600">
                    No requirements posted yet. Click <strong>+ New Requirement</strong> to add one.
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Applications Tab */}
          {companyTab === "applications" ? (
            <div className="mt-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Applications &amp; Shortlisted Candidates</h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={reqFilter}
                    onChange={(e) => setReqFilter(e.target.value)}
                    className="hb-input w-auto py-1.5 text-xs"
                  >
                    <option value="all">All requirements</option>
                    {requirements.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.roleTitle || r.roleTrack}
                      </option>
                    ))}
                  </select>
                  <select
                    value={stageFilter}
                    onChange={(e) => setStageFilter(e.target.value)}
                    className="hb-input w-auto py-1.5 text-xs"
                  >
                    <option value="all">All stages</option>
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                {filteredApplications.map((app) => {
                  const projectHref = safeUrl(app.projectUrl);
                  return (
                    <div key={app.id} className="hb-card p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/15 pb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-bold">{app.candidateName}</h3>
                            <span className="rounded-full border border-black bg-[#F2F2F2] px-2.5 py-0.5 text-[11px] font-bold">
                              {app.requirementTitle}
                            </span>
                            <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                              {app.stage}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-neutral-700">
                            Email: {app.candidateEmail} · Phone: {app.candidatePhone} ·{" "}
                            {app.college || "Community Talent"}
                          </p>
                        </div>

                        {isPaid ? (
                          <select
                            aria-label="Update candidate stage"
                            disabled={saving}
                            value={app.stage || "shortlisted"}
                            onChange={(e) =>
                              handleUpdateCompanyMatch(app.id, { stage: e.target.value })
                            }
                            className="hb-input w-auto py-1 text-xs font-bold"
                          >
                            {STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : null}
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 text-sm">
                        <div>
                          <p className="text-xs font-bold uppercase text-neutral-600">
                            Project &amp; Skills
                          </p>
                          <p className="mt-1 text-neutral-900">
                            {app.projectSummary || "No summary shared."}
                          </p>
                          {isPaid && app.aiTools ? (
                            <p className="mt-1 text-xs text-neutral-700">
                              <span className="font-bold">AI Tools:</span> {app.aiTools}
                            </p>
                          ) : null}
                          {isPaid && projectHref ? (
                            <a
                              href={projectHref}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-block text-xs font-bold underline"
                            >
                              Portfolio / GitHub ↗
                            </a>
                          ) : null}
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {(app.candidateSkills || []).map((s) => (
                              <span
                                key={s}
                                className="rounded-full border border-black bg-[#F2F2F2] px-2.5 py-0.5 text-[11px] font-bold"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        {isPaid ? (
                          <div className="space-y-2">
                            <p className="text-xs font-bold uppercase text-neutral-600">
                              Hiring Terms &amp; Notes
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="number"
                                min={10000}
                                value={stipendDrafts[app.id] ?? "10000"}
                                onChange={(e) =>
                                  setStipendDrafts((p) => ({ ...p, [app.id]: e.target.value }))
                                }
                                placeholder="Stipend ₹"
                                className="hb-input py-1.5 text-xs"
                              />
                              <input
                                value={startDateDrafts[app.id] ?? ""}
                                onChange={(e) =>
                                  setStartDateDrafts((p) => ({ ...p, [app.id]: e.target.value }))
                                }
                                placeholder="Start date (e.g. 15 Dec)"
                                className="hb-input py-1.5 text-xs"
                              />
                            </div>
                            <div className="flex gap-2">
                              <input
                                value={noteDrafts[app.id] ?? ""}
                                onChange={(e) =>
                                  setNoteDrafts((p) => ({ ...p, [app.id]: e.target.value }))
                                }
                                placeholder="Interview feedback / notes..."
                                className="hb-input py-1.5 text-xs"
                              />
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                  handleUpdateCompanyMatch(app.id, {
                                    stipendAgreed: Number(stipendDrafts[app.id]) || 10000,
                                    startDate: startDateDrafts[app.id] || "",
                                    companyNotes: noteDrafts[app.id] || "",
                                  })
                                }
                                className="hb-btn-secondary py-1.5 px-3 text-xs shrink-0"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="hb-card-muted p-4 text-xs">
                            <p className="font-bold">Paid Dashboard Required</p>
                            <p className="mt-1 text-neutral-700">
                              Activate Paid status with Admin to unlock direct contact info,
                              shortlist/hire controls, and stipend onboarding.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {filteredApplications.length === 0 ? (
                  <div className="hb-card p-8 text-center text-sm text-neutral-600">
                    No applications match the selected filter.
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Vetted Pool Tab */}
          {companyTab === "pool" ? (
            <div className="mt-6 space-y-5">
              {!isPaid ? (
                <div className="hb-card-muted p-8 text-center">
                  <Lock className="mx-auto h-8 w-8" />
                  <h3 className="mt-3 text-lg font-bold">Vetted Talent Pool is a Paid Feature</h3>
                  <p className="mt-1 text-sm text-neutral-700">
                    Ask Admin to enable your Paid Dashboard plan to browse and pre-save/shortlist
                    vetted candidates directly into your requirements.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold">Browse Vetted Talent Pool</h2>
                      <p className="text-xs text-neutral-700">
                        Select one of your requirements and Pre-Save or Shortlist candidates into
                        your hiring pipeline.
                      </p>
                    </div>
                    <select
                      value={poolTargetReq}
                      onChange={(e) => setPoolTargetReq(e.target.value)}
                      className="hb-input w-auto py-1.5 text-xs font-bold"
                    >
                      {requirements.length === 0 ? (
                        <option value="">No requirements created yet</option>
                      ) : null}
                      {requirements.map((r) => (
                        <option key={r.id} value={r.id}>
                          Target: {r.roleTitle || r.roleTrack}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {vettedPool.map((cand) => (
                      <div key={cand.id} className="hb-card p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-lg font-bold">{cand.fullName}</h3>
                            <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                              {cand.track}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-neutral-600">
                            {[cand.clubName, cand.college].filter(Boolean).join(" · ") ||
                              "Tech Talent Community"}
                          </p>
                          <p className="mt-2 text-sm text-neutral-900">{cand.projectSummary}</p>
                          {cand.aiTools ? (
                            <p className="mt-1.5 text-xs text-neutral-700">
                              <span className="font-bold">AI:</span> {cand.aiTools}
                            </p>
                          ) : null}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {(cand.skills || []).map((s) => (
                              <span
                                key={s}
                                className="rounded-full border border-black bg-[#F2F2F2] px-2.5 py-0.5 text-[11px] font-bold"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2 border-t border-black/15 pt-3">
                          <button
                            type="button"
                            disabled={saving || !poolTargetReq}
                            onClick={() => handleShortlistFromPool(cand.id, "pre_saved")}
                            className="hb-btn-secondary py-1.5 px-3 text-xs"
                          >
                            Pre-Save
                          </button>
                          <button
                            type="button"
                            disabled={saving || !poolTargetReq}
                            onClick={() => handleShortlistFromPool(cand.id, "shortlisted")}
                            className="hb-btn-primary py-1.5 px-4 text-xs"
                          >
                            Shortlist ▶
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : null}

          {/* Hired Tab */}
          {companyTab === "hired" ? (
            <div className="mt-6 space-y-4">
              <h2 className="text-xl font-bold">Hired Interns ({hired.length})</h2>
              {hired.map((item) => (
                <div key={item.id} className="hb-card-muted p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CheckBadgeIcon className="h-6 w-6" />
                      <div>
                        <h3 className="text-lg font-bold">{item.candidateName}</h3>
                        <p className="text-xs text-neutral-700">
                          Role: <span className="font-bold">{item.requirementTitle}</span> · Stipend:{" "}
                          <span className="font-bold">
                            ₹{(item.stipendAgreed || 10000).toLocaleString("en-IN")}/mo
                          </span>{" "}
                          {item.startDate ? `· Start: ${item.startDate}` : ""}
                        </p>
                      </div>
                    </div>
                    <span className="hb-pill-dark">HIRED</span>
                  </div>
                  <p className="mt-2 text-xs text-neutral-800">
                    Contact: {item.candidateEmail} · {item.candidatePhone}
                  </p>
                </div>
              ))}
              {hired.length === 0 ? (
                <div className="hb-card p-8 text-center text-sm text-neutral-600">
                  No interns marked as Hired yet. Move a shortlisted candidate’s stage to{" "}
                  <strong>hired</strong> inside Applications.
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Security Tab */}
          {companyTab === "security" ? (
            <div className="mt-6 max-w-md">
              <form onSubmit={handlePasswordChange} className="hb-card p-6 space-y-4">
                <h2 className="text-xl font-bold">Change Portal Password</h2>
                <div>
                  <label className="hb-label">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    className="hb-input"
                  />
                </div>
                <div>
                  <label className="hb-label">New Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={nextPass}
                    onChange={(e) => setNextPass(e.target.value)}
                    className="hb-input"
                  />
                </div>
                <button type="submit" disabled={saving} className="hb-btn-primary w-full py-2.5 text-xs">
                  {saving ? "Updating..." : "Update Password ▶"}
                </button>
              </form>
            </div>
          ) : null}
          </main>
        </div>
      </div>
    );
  }

  // 3. CANDIDATE SAVED / PRE-SAVED / APPLIED PORTAL (With Left Sidebar)
  const cred = dashboard.credential;
  const candApp = dashboard.application;
  const candMatches = dashboard.matches || [];

  const candidateNav: {
    id: CandidateTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: "application",
      label: "My Saved Application",
      icon: <FileText className="h-4 w-4 shrink-0" />,
    },
    {
      id: "matches",
      label: "Company Matches",
      icon: <Briefcase className="h-4 w-4 shrink-0" />,
      badge: candMatches.length,
    },
    {
      id: "security",
      label: "My Credential",
      icon: <ShieldCheck className="h-4 w-4 shrink-0" />,
    },
  ];

  const candidateSidebar = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="border-b-[1.5px] border-black pb-4">
          <Link href="/" className="inline-block">
            <HirebingeLogo size="sm" />
          </Link>
          <p className="mt-3 text-sm font-bold">{cred?.displayName || "Applicant"}</p>
          {candApp?.status ? (
            <span className="mt-1.5 inline-block rounded-full border border-black bg-[#F2F2F2] px-2.5 py-0.5 text-[10px] font-bold uppercase">
              STATUS: {candApp.status}
            </span>
          ) : null}
        </div>

        <nav className="mt-5 space-y-1.5" aria-label="Applicant portal navigation">
          {candidateNav.map((item) => {
            const active = candidateTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCandidateTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-[11px] border-[1.5px] px-3 py-2 text-left text-xs font-bold transition-colors ${
                  active
                    ? "border-black bg-black text-white"
                    : "border-transparent text-black hover:border-black hover:bg-[#F2F2F2]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      active
                        ? "bg-white text-black"
                        : "border border-black/30 bg-[#F2F2F2] text-black"
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-2 border-t-[1.5px] border-black pt-4">
        <div className="grid grid-cols-2 gap-1.5">
          <Link href="/" className="hb-btn-secondary py-1 px-2 text-[10px]">
            Home
          </Link>
          <Link href="/individual#talent-form" className="hb-btn-secondary py-1 px-2 text-[10px]">
            Request Role
          </Link>
          <Link href="/company#company-role-form" className="hb-btn-secondary py-1 px-2 text-[10px]">
            Company Req
          </Link>
          <Link href="/admin" className="hb-btn-secondary py-1 px-2 text-[10px]">
            Admin
          </Link>
        </div>
        <p className="truncate px-1 text-[11px] text-neutral-600">{cred?.email}</p>
        <button
          type="button"
          onClick={handleLogout}
          className="hb-btn-primary w-full py-2 px-3 text-xs"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-white text-black">
      {toast ? (
        <div className="fixed bottom-5 right-5 z-50 rounded-full border-2 border-black bg-black px-5 py-2.5 text-xs font-bold text-white shadow-lg">
          {toast}
        </div>
      ) : null}

      <aside className="hidden w-64 shrink-0 border-r-[1.75px] border-black bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{candidateSidebar}</div>
      </aside>

      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] overflow-y-auto border-r-2 border-black bg-white">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close sidebar"
              className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-black bg-white"
            >
              <X className="h-4 w-4" />
            </button>
            {candidateSidebar}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b-[1.75px] border-black bg-white/95 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open applicant sidebar"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border-[1.5px] border-black bg-white lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <h1 className="text-lg font-bold sm:text-xl">
                {candidateNav.find((n) => n.id === candidateTab)?.label}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveCandidateApp("submit")}
                className="hb-btn-primary py-1.5 px-3.5 text-xs"
              >
                <span>Submit / Update Request ▶</span>
              </button>
              <span className="hb-pill-dark hidden sm:inline-flex">APPLICANT PORTAL</span>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6">

        {candidateTab === "application" ? (
          <div className="mt-6 hb-card-muted p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-4">
              <div>
                <h2 className="text-2xl font-bold">Saved &amp; Pre-Saved Application</h2>
                <p className="text-xs text-neutral-700">
                  Pre-save drafts anytime or submit to put your profile in the pending review queue.
                </p>
              </div>
              <span className="hb-pill-dark">{candApp?.status || "NEW DRAFT"}</span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="hb-label">Full Name *</label>
                <input
                  value={candName}
                  onChange={(e) => setCandName(e.target.value)}
                  className="hb-input"
                />
              </div>
              <div>
                <label className="hb-label">Phone / WhatsApp *</label>
                <input
                  value={candPhone}
                  onChange={(e) => setCandPhone(e.target.value)}
                  className="hb-input"
                />
              </div>
              <div>
                <label className="hb-label">Track *</label>
                <select
                  value={candTrack}
                  onChange={(e) => setCandTrack(e.target.value)}
                  className="hb-input"
                >
                  {WHO_SHOULD_APPLY.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="hb-label">Availability</label>
                <select
                  value={candAvailability}
                  onChange={(e) => setCandAvailability(e.target.value)}
                  className="hb-input"
                >
                  <option value="Immediate · 3–6 months">Immediate · 3–6 months</option>
                  <option value="Within 2 weeks · 3 months">Within 2 weeks · 3 months</option>
                  <option value="Next month · 3–6 months">Next month · 3–6 months</option>
                </select>
              </div>
              <div>
                <label className="hb-label">College</label>
                <input
                  value={candCollege}
                  onChange={(e) => setCandCollege(e.target.value)}
                  className="hb-input"
                />
              </div>
              <div>
                <label className="hb-label">Tech Club</label>
                <input
                  value={candClub}
                  onChange={(e) => setCandClub(e.target.value)}
                  className="hb-input"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="hb-label">Skills (Comma separated)</label>
              <input
                value={candSkills}
                onChange={(e) => setCandSkills(e.target.value)}
                className="hb-input"
              />
            </div>
            <div className="mt-4">
              <label className="hb-label">GitHub / Portfolio URL</label>
              <input
                value={candProjectUrl}
                onChange={(e) => setCandProjectUrl(e.target.value)}
                className="hb-input"
              />
            </div>
            <div className="mt-4">
              <label className="hb-label">Best Project Built</label>
              <textarea
                rows={3}
                value={candProjectSummary}
                onChange={(e) => setCandProjectSummary(e.target.value)}
                className="hb-input"
              />
            </div>
            <div className="mt-4">
              <label className="hb-label">AI Tools &amp; Workflow</label>
              <textarea
                rows={2}
                value={candAiTools}
                onChange={(e) => setCandAiTools(e.target.value)}
                className="hb-input"
              />
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveCandidateApp("pre_save")}
                className="hb-btn-secondary py-2.5 px-5 text-xs"
              >
                Pre-Save Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveCandidateApp("submit")}
                className="hb-btn-primary py-2.5 px-6 text-xs"
              >
                {saving ? "Saving..." : "Submit / Save Application ▶"}
              </button>
            </div>
          </div>
        ) : null}

        {candidateTab === "matches" ? (
          <div className="mt-6 space-y-4">
            <h2 className="text-xl font-bold">Your Matched Companies &amp; Interviews</h2>
            {candMatches.map((m) => (
              <div key={m.id} className="hb-card p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">
                    {m.companyName} — {m.requirementTitle}
                  </h3>
                  <p className="text-xs text-neutral-700">
                    Stipend: ₹{(m.stipendAgreed || 10000).toLocaleString("en-IN")}/mo{" "}
                    {m.startDate ? `· Start: ${m.startDate}` : ""}
                  </p>
                </div>
                <span className="hb-pill-dark">{m.stage}</span>
              </div>
            ))}
            {candMatches.length === 0 ? (
              <div className="hb-card p-8 text-center text-sm text-neutral-600">
                No company assignments yet. Once Admin or a Paid Company shortlists you, it will
                appear here.
              </div>
            ) : null}
          </div>
        ) : null}

        {candidateTab === "security" ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="hb-card p-6 space-y-2 text-sm">
              <span className="hb-pill-dark">ISSUED CREDENTIAL</span>
              <h3 className="pt-2 text-lg font-bold">{cred?.displayName}</h3>
              <p>
                <span className="font-bold">Login Email:</span> {cred?.email}
              </p>
              <p>
                <span className="font-bold">Status:</span> {cred?.status || "active"}
              </p>
              <p>
                <span className="font-bold">Last Login:</span>{" "}
                {cred?.lastLoginAt ? new Date(cred.lastLoginAt).toLocaleString("en-IN") : "Now"}
              </p>
            </div>

            <form onSubmit={handlePasswordChange} className="hb-card p-6 space-y-4">
              <h3 className="text-lg font-bold">Update Password</h3>
              <div>
                <label className="hb-label">Current Password</label>
                <input
                  type="password"
                  required
                  value={currPass}
                  onChange={(e) => setCurrPass(e.target.value)}
                  className="hb-input"
                />
              </div>
              <div>
                <label className="hb-label">New Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={nextPass}
                  onChange={(e) => setNextPass(e.target.value)}
                  className="hb-input"
                />
              </div>
              <button type="submit" disabled={saving} className="hb-btn-primary w-full py-2 text-xs">
                Update Password ▶
              </button>
            </form>
          </div>
        ) : null}
        </main>
      </div>
    </div>
  );
}
