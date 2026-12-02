"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  Download,
  Inbox,
  KeyRound,
  ListChecks,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { HirebingeLogo } from "@/components/BrandIcons";
import { Navbar } from "@/components/Navbar";
import { AdminAnalyticsView } from "@/components/AdminAnalyticsView";
import { AdminChecklistWidget } from "@/components/AdminChecklistWidget";
import { AdminCompanyManager } from "@/components/AdminCompanyManager";
import { AdminCredentialPanel } from "@/components/AdminCredentialPanel";
import {
  AdminDataResponse,
  CompanyRequestRecord,
  formatAdminDate,
  IndividualRecord,
  IssuedCredentialBanner,
  RequirementChecklistItem,
  safeExternalUrl,
} from "@/components/AdminTypes";

type AdminSection = "analytics" | "requests" | "companies" | "credentials";

const STATUS_OPTIONS = {
  individual_applications: [
    "pre_saved",
    "pending",
    "submitted",
    "vetted",
    "saved_pool",
    "shortlisted",
    "matched",
    "hired",
    "placed",
    "archived",
  ],
  company_requests: ["open", "shortlisted", "interviewing", "hired", "closed"],
} as const;

interface AdminPortalProps {
  initialAuthenticated: boolean;
  initialAdminEmail: string | null;
  envConfigured: boolean;
  localMode?: boolean;
}

export function AdminPortal({
  initialAuthenticated,
  initialAdminEmail,
  envConfigured,
  localMode = false,
}: AdminPortalProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [adminEmail, setAdminEmail] = useState(initialAdminEmail || "");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [data, setData] = useState<AdminDataResponse | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [activeSection, setActiveSection] = useState<AdminSection>("analytics");
  const [requestsTab, setRequestsTab] = useState<"candidates" | "companies">("candidates");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [issuedBanner, setIssuedBanner] = useState<IssuedCredentialBanner | null>(null);
  const [expandedReqChecklistId, setExpandedReqChecklistId] = useState<string | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [showCreateCompany, setShowCreateCompany] = useState(false);
  const [credentialTargetCompanyId, setCredentialTargetCompanyId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const fetchData = useCallback(async () => {
    setLoadingData(true);
    setFetchError("");
    try {
      const res = await fetch("/api/admin/data", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        setLoginError(
          "Your admin session ended or cookies are blocked on this origin. Please sign in again."
        );
        return;
      }
      const json = (await res.json()) as AdminDataResponse;
      if (!res.ok || !json.ok) {
        setFetchError(json.error || "Unable to load admin records.");
      } else {
        setData(json);
        const drafts: Record<string, string> = {};
        for (const item of [...json.individuals, ...json.companies]) {
          drafts[item.id] = item.adminNotes || "";
        }
        setNoteDrafts(drafts);
      }
    } catch {
      setFetchError("Network error while fetching records.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      fetchData();
    }
  }, [authenticated, fetchData]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLoginError(json.error || "Invalid admin credentials.");
      } else {
        setAuthenticated(true);
        setAdminEmail(json.email);
        setLoginPassword("");
      }
    } catch {
      setLoginError("Network error during sign in.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setData(null);
    setAdminEmail("");
  };

  const updateRecord = async (
    collection: keyof typeof STATUS_OPTIONS,
    id: string,
    payload: { status?: string; adminNotes?: string; showInQueue?: boolean }
  ) => {
    setSavingId(id);
    try {
      const res = await fetch("/api/admin/record", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection, id, ...payload }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Failed to update record.");
      } else {
        showToast("Saved");
        await fetchData();
      }
    } catch {
      showToast("Network error updating record.");
    } finally {
      setSavingId(null);
    }
  };

  const deleteFromCollection = async (collection: string, id: string) => {
    setSavingId(id);
    setBusyAction(true);
    try {
      const res = await fetch("/api/admin/record", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection, id }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Failed to delete record.");
      } else {
        setConfirmDeleteId(null);
        if (collection === "companies" && selectedCompanyId === id) {
          setSelectedCompanyId(null);
          setActiveSection("analytics");
        }
        showToast("Deleted");
        await fetchData();
      }
    } catch {
      showToast("Network error deleting record.");
    } finally {
      setSavingId(null);
      setBusyAction(false);
    }
  };

  const handleIssueCredential = async (
    payload: {
      accountType: "company" | "candidate";
      email: string;
      displayName: string;
      companyId?: string | null;
      companyName?: string | null;
      applicationId?: string | null;
      customPassword?: string;
      markAsSent?: boolean;
    },
    switchToCredentialsTab = true
  ) => {
    setBusyAction(true);
    try {
      const res = await fetch("/api/admin/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not issue credential.");
      } else {
        setIssuedBanner({
          id: json.id,
          email: json.email,
          accountType: json.accountType,
          displayName: json.displayName,
          plaintextPassword: json.plaintextPassword,
        });
        if (switchToCredentialsTab) {
          setActiveSection("credentials");
        }
        showToast(json.message);
        await fetchData();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleCredentialAction = async (
    id: string,
    action: "reset_password" | "mark_sent" | "toggle_status",
    extra?: { status?: string; sentChannel?: string }
  ) => {
    setBusyAction(true);
    try {
      const res = await fetch("/api/admin/credentials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, ...extra }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Credential action failed.");
      } else {
        if (action === "reset_password" && json.plaintextPassword) {
          setIssuedBanner({
            id,
            email: json.email,
            accountType: json.accountType,
            displayName: json.displayName,
            plaintextPassword: json.plaintextPassword,
          });
        }
        showToast(json.message);
        await fetchData();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleCreateCompany = async (payload: {
    name: string;
    code?: string;
    contactName: string;
    email: string;
    phone: string;
    planTier: "free" | "paid";
    paymentStatus: "unpaid" | "pending" | "paid";
    planAmount: number;
    notes: string;
    issueCredential: boolean;
  }) => {
    setBusyAction(true);
    try {
      const res = await fetch("/api/admin/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not create company.");
      } else {
        showToast(json.message);
        if (json.id) {
          setSelectedCompanyId(json.id);
          setShowCreateCompany(false);
          setActiveSection("companies");
        }
        await fetchData();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleUpdateCompany = async (payload: {
    id: string;
    paymentStatus?: "unpaid" | "pending" | "paid";
    planTier?: "free" | "paid";
    planAmount?: number;
  }) => {
    setBusyAction(true);
    try {
      const res = await fetch("/api/admin/companies", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not update company.");
      } else {
        showToast(json.message);
        await fetchData();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleCreateRequirement = async (payload: {
    companyId: string;
    roleTitle: string;
    roleTrack: string;
    skillsRequired: string;
    durationMonths: string;
    monthlyStipend: number;
    positionsCount: number;
    projectDescription: string;
  }) => {
    setBusyAction(true);
    try {
      const res = await fetch("/api/admin/requirements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not create requirement.");
      } else {
        showToast(json.message);
        await fetchData();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleCandidateTick = async (
    requirement: CompanyRequestRecord,
    candidate: IndividualRecord,
    currentlyTicked: boolean,
    stage: string
  ) => {
    if (currentlyTicked) {
      const res = await fetch("/api/admin/matches", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requirementId: requirement.id,
          candidateId: candidate.id,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not untick candidate.");
      } else {
        showToast(`Unticked ${candidate.fullName || "candidate"}`);
        await fetchData();
      }
      return;
    }

    const res = await fetch("/api/admin/matches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requirementId: requirement.id,
        candidateId: candidate.id,
        stage,
        stipendAgreed: requirement.monthlyStipend || 10000,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      showToast(json.error || "Could not tick candidate.");
    } else {
      showToast(`✓ Ticked ${candidate.fullName} for ${requirement.companyName}`);
      await fetchData();
    }
  };

  const handleSaveChecklist = async (
    requirementId: string,
    checklist: RequirementChecklistItem[]
  ) => {
    setBusyAction(true);
    try {
      const res = await fetch("/api/admin/requirements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: requirementId, checklist }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not update checklist.");
      } else {
        showToast("Checklist updated");
        await fetchData();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleUpdateMatch = async (
    id: string,
    payload: { stage?: string }
  ) => {
    setBusyAction(true);
    try {
      const res = await fetch("/api/admin/matches", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...payload }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json.error || "Could not update candidate stage.");
      } else {
        showToast(json.message);
        await fetchData();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleIssueForApplicant = async (ind: IndividualRecord) => {
    if (!ind.email) {
      showToast("Applicant has no email address.");
      return;
    }
    await handleIssueCredential({
      accountType: "candidate",
      email: ind.email,
      displayName: ind.fullName || ind.email,
      applicationId: ind.id,
    });
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchesFilter = (obj: Record<string, unknown>, status?: string) => {
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (!q) return true;
      return JSON.stringify(obj).toLowerCase().includes(q);
    };

    return {
      individuals: (data?.individuals || []).filter((item) =>
        matchesFilter(item as unknown as Record<string, unknown>, item.status)
      ),
      companies: (data?.companies || []).filter((item) =>
        matchesFilter(item as unknown as Record<string, unknown>, item.status)
      ),
    };
  }, [data, searchQuery, statusFilter]);

  const exportCsv = () => {
    if (!data) return;
    const rows: string[][] = [
      ["Type", "Name/Company", "Email", "Phone", "Role/Track", "Status", "Created"],
    ];

    for (const r of filtered.individuals) {
      rows.push([
        "Candidate",
        r.fullName || "",
        r.email || "",
        r.phone || "",
        r.track || "",
        r.status || "pending",
        r.createdAt || "",
      ]);
    }
    for (const r of filtered.companies) {
      rows.push([
        "Company Request",
        r.companyName || "",
        r.email || "",
        r.phone || "",
        r.roleTitle || r.roleTrack || "",
        r.status || "open",
        r.createdAt || "",
      ]);
    }

    const escapeCell = (val: string) => `"${val.replaceAll('"', '""')}"`;
    const csv = rows.map((row) => row.map(escapeCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hirebinge-admin-export.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openRequestsTab = (tab: "candidates" | "companies") => {
    setActiveSection("requests");
    setRequestsTab(tab);
    setStatusFilter("all");
    setSearchQuery("");
    setMobileMenuOpen(false);
  };

  const openCompanyPage = (companyId: string) => {
    setSelectedCompanyId(companyId);
    setShowCreateCompany(false);
    setActiveSection("companies");
    setMobileMenuOpen(false);
  };

  const openCompaniesSection = () => {
    setSelectedCompanyId(null);
    setShowCreateCompany(false);
    setActiveSection("companies");
    setMobileMenuOpen(false);
  };

  const openCompanyByRef = (
    companyId?: string | null,
    companyName?: string | null,
    email?: string | null
  ) => {
    const accounts = data?.companyAccounts || [];
    const found =
      accounts.find((c) => companyId && c.id === companyId) ||
      accounts.find(
        (c) =>
          (companyName && c.name.toLowerCase() === companyName.toLowerCase()) ||
          (email && c.email.toLowerCase() === email.toLowerCase())
      );
    if (found) {
      openCompanyPage(found.id);
    } else {
      showToast("Company record not added yet — click + Add Company in the side bar.");
    }
  };

  const openCredentialsCenter = (companyId?: string) => {
    setCredentialTargetCompanyId(companyId || null);
    setActiveSection("credentials");
    setMobileMenuOpen(false);
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-black">
        <Navbar activeTrack="admin" rightBadge="ADMIN PANEL" />

        <main className="flex flex-1 items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[20px] border-2 border-black bg-white p-6 shadow-[6px_6px_0_0_#000000] sm:p-8">
            <span className="hb-pill-dark">RESTRICTED ACCESS</span>
            <h1 className="mt-4 text-2xl font-bold tracking-[-0.02em]">
              hirebinge Admin Sign In
            </h1>
            <p className="mt-1.5 text-sm text-neutral-700">
              Sign in to manage Analytics, Candidate &amp; Company Requests, Company accounts,
              and Credentials.
            </p>

            {localMode ? (
              <div className="mt-4 rounded-[12px] border border-black bg-[#F2F2F2] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold">Local Preview Mode Active</p>
                  <button
                    type="button"
                    onClick={() => setLoginEmail("admin@hirebinge.in")}
                    className="rounded-full border border-black bg-white px-2.5 py-0.5 text-[10px] font-bold hover:bg-black hover:text-white"
                  >
                    Fill Email
                  </button>
                </div>
                <p className="mt-1 text-neutral-700">
                  Use <code>admin@hirebinge.in</code> and <code>ADMIN_PASSWORD</code> from{" "}
                  <code>.env</code>.
                </p>
              </div>
            ) : null}

            {!envConfigured ? (
              <div className="mt-4 rounded-[12px] border-[1.5px] border-black bg-[#F2F2F2] p-3.5 text-xs">
                <p className="font-bold">Admin environment variables missing</p>
                <p className="mt-1 text-neutral-700">
                  Set <code>ADMIN_EMAIL</code>, <code>ADMIN_PASSWORD</code>, and{" "}
                  <code>ADMIN_SESSION_SECRET</code> in <code>.env</code>.
                </p>
              </div>
            ) : null}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="adminEmail" className="hb-label">
                  Admin Email
                </label>
                <input
                  id="adminEmail"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@hirebinge.in"
                  className="hb-input"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="adminPassword" className="hb-label">
                    Admin Password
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
                  id="adminPassword"
                  type={showLoginPassword ? "text" : "password"}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter ADMIN_PASSWORD from .env"
                  className="hb-input"
                />
              </div>

              {loginError ? (
                <div className="rounded-[12px] border-[1.5px] border-black bg-[#F2F2F2] px-3.5 py-2.5 text-xs font-bold text-black">
                  {loginError}
                </div>
              ) : null}

              <button type="submit" disabled={loggingIn} className="hb-btn-primary w-full">
                <span>{loggingIn ? "Signing in..." : "Sign In to Admin Panel"}</span>
                <span aria-hidden="true">▶</span>
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-black/15 pt-4 text-xs text-neutral-600">
              <Link href="/" className="font-bold text-black underline underline-offset-4">
                Back to website
              </Link>
              <Link href="/portal" className="font-bold text-black underline underline-offset-4">
                User Portal →
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const activeCompany = selectedCompanyId
    ? data?.companyAccounts.find((c) => c.id === selectedCompanyId) || null
    : null;

  const pageTitle =
    activeSection === "analytics"
      ? "Analytics Overview"
      : activeSection === "requests"
      ? "Requests & Applications"
      : activeSection === "credentials"
      ? "Credentials Center"
      : showCreateCompany
      ? "Add New Company"
      : activeCompany
      ? `${activeCompany.name} — Data & Analytics`
      : "Companies";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="border-b-[1.5px] border-black pb-4">
          <Link href="/" className="inline-block">
            <HirebingeLogo size="sm" />
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="hb-pill-dark text-[10px] px-2.5 py-0.5">ADMIN</span>
            <span className="rounded-full border border-black bg-[#F2F2F2] px-2.5 py-0.5 text-[10px] font-bold">
              {data?.mongoConfigured ? "MongoDB" : "Local Mode"}
            </span>
          </div>
        </div>

        <nav className="mt-5 space-y-5" aria-label="Admin sidebar navigation">
          {/* Core 3 Simple Sections */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveSection("analytics");
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-[11px] border-[1.5px] px-3 py-2 text-left text-xs font-bold transition-colors ${
                activeSection === "analytics"
                  ? "border-black bg-black text-white"
                  : "border-transparent text-black hover:border-black hover:bg-[#F2F2F2]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <BarChart3 className="h-4 w-4 shrink-0" />
                <span>Analytics</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => openRequestsTab(requestsTab)}
              className={`flex w-full items-center justify-between rounded-[11px] border-[1.5px] px-3 py-2 text-left text-xs font-bold transition-colors ${
                activeSection === "requests"
                  ? "border-black bg-black text-white"
                  : "border-transparent text-black hover:border-black hover:bg-[#F2F2F2]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Inbox className="h-4 w-4 shrink-0" />
                <span>Requests</span>
              </span>
              {data ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    activeSection === "requests"
                      ? "bg-white text-black"
                      : "border border-black/30 bg-[#F2F2F2] text-black"
                  }`}
                >
                  {data.counts.individual + data.counts.company}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={openCompaniesSection}
              className={`flex w-full items-center justify-between rounded-[11px] border-[1.5px] px-3 py-2 text-left text-xs font-bold transition-colors ${
                activeSection === "companies"
                  ? "border-black bg-black text-white"
                  : "border-transparent text-black hover:border-black hover:bg-[#F2F2F2]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Building2 className="h-4 w-4 shrink-0" />
                <span>Companies</span>
              </span>
              {data ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    activeSection === "companies"
                      ? "bg-white text-black"
                      : "border border-black/30 bg-[#F2F2F2] text-black"
                  }`}
                >
                  {data.counts.companyAccounts}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => openCredentialsCenter()}
              className={`flex w-full items-center justify-between rounded-[11px] border-[1.5px] px-3 py-2 text-left text-xs font-bold transition-colors ${
                activeSection === "credentials"
                  ? "border-black bg-black text-white"
                  : "border-transparent text-black hover:border-black hover:bg-[#F2F2F2]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 shrink-0" />
                <span>Credentials</span>
              </span>
              {data ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    activeSection === "credentials"
                      ? "bg-white text-black"
                      : "border border-black/30 bg-[#F2F2F2] text-black"
                  }`}
                >
                  {data.counts.credentials}
                </span>
              ) : null}
            </button>
          </div>
        </nav>
      </div>

      <div className="mt-6 space-y-2 border-t-[1.5px] border-black pt-4">
        <p className="truncate px-1 text-[11px] text-neutral-600">{adminEmail}</p>
        <div className="grid grid-cols-2 gap-1.5">
          <Link href="/" className="hb-btn-secondary py-1 px-2 text-[10px]">
            Home
          </Link>
          <Link
            href="/individual#talent-form"
            className="hb-btn-secondary py-1 px-2 text-[10px]"
          >
            Candidate Req
          </Link>
          <Link
            href="/company#company-role-form"
            className="hb-btn-secondary py-1 px-2 text-[10px]"
          >
            Company Req
          </Link>
          <Link href="/portal" className="hb-btn-secondary py-1 px-2 text-[10px]">
            Portal
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="hb-btn-secondary py-1.5 px-2.5 text-[11px]"
          >
            <Download className="h-3 w-3" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="hb-btn-primary py-1.5 px-2.5 text-[11px]"
          >
            <LogOut className="h-3 w-3" />
            <span>Sign Out</span>
          </button>
        </div>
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

      {/* Single Clean Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r-[1.75px] border-black bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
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
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b-[1.75px] border-black bg-white/95 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open admin sidebar"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border-[1.5px] border-black bg-white lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <h1 className="text-lg font-bold tracking-[-0.01em] sm:text-xl">{pageTitle}</h1>
            </div>

            <button
              type="button"
              onClick={fetchData}
              disabled={loadingData}
              className="hb-btn-secondary py-1.5 px-3 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6">
          {fetchError ? (
            <div className="mb-5 hb-card bg-[#F2F2F2] p-4 text-sm font-bold">
              Error loading records: {fetchError}
            </div>
          ) : null}

          {/* 1. ANALYTICS */}
          {activeSection === "analytics" && data ? (
            <AdminAnalyticsView
              data={data}
              onOpenRequests={openRequestsTab}
              onSelectCompany={openCompanyPage}
              onOpenCredentials={openCredentialsCenter}
            />
          ) : null}

          {/* 2. REQUESTS (Candidate Requests & Company Requests cleanly separated by 2 tabs) */}
          {activeSection === "requests" ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRequestsTab("candidates");
                      setStatusFilter("all");
                    }}
                    className={`rounded-full border-[1.5px] border-black px-4 py-1.5 text-xs font-bold transition-colors ${
                      requestsTab === "candidates"
                        ? "bg-black text-white"
                        : "bg-white text-black hover:bg-[#F2F2F2]"
                    }`}
                  >
                    Candidate Requests ({data?.individuals.length || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRequestsTab("companies");
                      setStatusFilter("all");
                    }}
                    className={`rounded-full border-[1.5px] border-black px-4 py-1.5 text-xs font-bold transition-colors ${
                      requestsTab === "companies"
                        ? "bg-black text-white"
                        : "bg-white text-black hover:bg-[#F2F2F2]"
                    }`}
                  >
                    Company Requests ({data?.companies.length || 0})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="hb-input w-auto py-1.5 text-xs font-bold"
                  >
                    <option value="all">All statuses</option>
                    {(requestsTab === "candidates"
                      ? STATUS_OPTIONS.individual_applications
                      : STATUS_OPTIONS.company_requests
                    ).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <div className="relative w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, email, skills..."
                      className="hb-input pl-8 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              {requestsTab === "candidates" ? (
                <div className="space-y-4">
                  {filtered.individuals.map((item) => {
                    const projectHref = safeExternalUrl(item.projectUrl);
                    const hasCred = (data?.credentials || []).some(
                      (c) =>
                        c.accountType === "candidate" &&
                        c.email.toLowerCase() === (item.email || "").toLowerCase()
                    );
                    return (
                      <div key={item.id} className="hb-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/15 pb-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                                {item.track || "Candidate"}
                              </span>
                              <h3 className="text-lg font-bold">{item.fullName}</h3>
                              <span className="rounded-full border border-black bg-[#F2F2F2] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                                {item.status || "pending"}
                              </span>
                              {hasCred ? (
                                <span className="rounded-full border border-black px-2 py-0.5 text-[10px] font-bold uppercase">
                                  LOGIN ISSUED
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-xs text-neutral-700">
                              <a href={`mailto:${item.email}`} className="underline">
                                {item.email}
                              </a>{" "}
                              · {item.phone || "No phone"} · Created {formatAdminDate(item.createdAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => handleIssueForApplicant(item)}
                              className="hb-btn-secondary py-1 px-3 text-xs"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              <span>{hasCred ? "Reset Login" : "Issue Login"}</span>
                            </button>

                            <select
                              aria-label="Update status"
                              disabled={savingId === item.id}
                              value={item.status || "pending"}
                              onChange={(e) =>
                                updateRecord("individual_applications", item.id, {
                                  status: e.target.value,
                                })
                              }
                              className="hb-input w-auto py-1 text-xs font-bold"
                            >
                              {STATUS_OPTIONS.individual_applications.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
                          <div>
                            <p className="text-neutral-900">
                              {item.projectSummary || "Draft saved without project description yet."}
                            </p>
                            {projectHref ? (
                              <a
                                href={projectHref}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-block text-xs font-bold underline"
                              >
                                View Link ↗
                              </a>
                            ) : null}
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {(item.skills || []).map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded-full border border-black bg-[#F2F2F2] px-2.5 py-0.5 text-[11px] font-bold"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-end gap-2">
                            <input
                              value={noteDrafts[item.id] ?? ""}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder="Admin note..."
                              className="hb-input py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              disabled={savingId === item.id}
                              onClick={() =>
                                updateRecord("individual_applications", item.id, {
                                  adminNotes: noteDrafts[item.id] ?? "",
                                })
                              }
                              className="hb-btn-secondary py-1.5 px-3 text-xs shrink-0"
                            >
                              Save
                            </button>
                            {confirmDeleteId === item.id ? (
                              <button
                                type="button"
                                disabled={savingId === item.id}
                                onClick={() =>
                                  deleteFromCollection("individual_applications", item.id)
                                }
                                className="rounded-full border-[1.5px] border-black bg-black px-3 py-1.5 text-xs font-bold text-white shrink-0"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label="Delete application"
                                className="inline-flex items-center justify-center rounded-full border-[1.5px] border-black px-2.5 py-1.5 text-xs hover:bg-black hover:text-white shrink-0"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {filtered.individuals.length === 0 ? (
                    <div className="hb-card p-8 text-center text-sm text-neutral-600">
                      No candidate requests match this filter.
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-4">
                  {filtered.companies.map((item) => (
                    <div key={item.id} className="hb-card p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/15 pb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                              COMPANY REQUEST
                            </span>
                            <h3 className="text-lg font-bold">
                              <button
                                type="button"
                                onClick={() =>
                                  openCompanyByRef(item.companyId, item.companyName, item.email)
                                }
                                className="inline-flex items-center gap-1 underline decoration-black/40 underline-offset-4 hover:decoration-black"
                              >
                                <span>{item.companyName}</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </button>{" "}
                              — {item.roleTitle || item.roleTrack}
                            </h3>
                            <span className="rounded-full border border-black bg-[#F2F2F2] px-2.5 py-0.5 text-xs font-bold">
                              ₹{(item.monthlyStipend || 0).toLocaleString("en-IN")}/mo
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-neutral-700">
                            {item.contactName} · {item.email} · {item.durationMonths}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedReqChecklistId((cur) =>
                                cur === item.id ? null : item.id
                              )
                            }
                            className="hb-btn-secondary py-1 px-3 text-xs"
                          >
                            <ListChecks className="h-3.5 w-3.5" />
                            <span>
                              {expandedReqChecklistId === item.id
                                ? "Hide Checklist"
                                : "Tick Candidates"}
                            </span>
                          </button>

                          <select
                            aria-label="Update company requirement status"
                            disabled={savingId === item.id}
                            value={item.status || "open"}
                            onChange={(e) =>
                              updateRecord("company_requests", item.id, {
                                status: e.target.value,
                              })
                            }
                            className="hb-input w-auto py-1 text-xs font-bold"
                          >
                            {STATUS_OPTIONS.company_requests.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {expandedReqChecklistId === item.id && data ? (
                        <div className="mt-4">
                          <AdminChecklistWidget
                            requirement={item}
                            individuals={data.individuals}
                            matches={data.matches}
                            onToggleCandidateTick={handleToggleCandidateTick}
                            onSaveChecklist={handleSaveChecklist}
                            busy={busyAction}
                          />
                        </div>
                      ) : null}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                        <p className="text-neutral-900 flex-1">
                          {item.projectDescription} ·{" "}
                          <span className="text-xs font-bold text-neutral-700">
                            {item.skillsRequired}
                          </span>
                        </p>

                        <div className="flex items-center gap-2">
                          {confirmDeleteId === item.id ? (
                            <button
                              type="button"
                              disabled={savingId === item.id}
                              onClick={() => deleteFromCollection("company_requests", item.id)}
                              className="rounded-full border-[1.5px] border-black bg-black px-3 py-1 text-xs font-bold text-white"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label="Delete request"
                              className="inline-flex items-center justify-center rounded-full border-[1.5px] border-black px-2.5 py-1 text-xs hover:bg-black hover:text-white"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {filtered.companies.length === 0 ? (
                    <div className="hb-card p-8 text-center text-sm text-neutral-600">
                      No company requests match this filter.
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}

          {/* 3. COMPANIES SECTION: INNER COMPANY ANALYTICS BAR + CLICKED COMPANY ANALYTICS */}
          {activeSection === "companies" && data ? (
            <AdminCompanyManager
              companyAccounts={data.companyAccounts}
              selectedCompanyId={selectedCompanyId}
              onSelectCompany={(companyId) => setSelectedCompanyId(companyId)}
              showCreateForm={showCreateCompany}
              onSetShowCreateForm={setShowCreateCompany}
              requirements={data.companies}
              individuals={data.individuals}
              credentials={data.credentials}
              matches={data.matches}
              onCreateCompany={handleCreateCompany}
              onUpdateCompany={handleUpdateCompany}
              onCreateRequirement={handleCreateRequirement}
              onToggleCandidateTick={handleToggleCandidateTick}
              onSaveChecklist={handleSaveChecklist}
              onUpdateMatch={handleUpdateMatch}
              onOpenCredentials={openCredentialsCenter}
              onDeleteCompany={(id) => deleteFromCollection("companies", id)}
              busy={busyAction}
            />
          ) : null}

          {/* 4. CREDENTIALS CENTER (SEPARATE) */}
          {activeSection === "credentials" && data ? (
            <AdminCredentialPanel
              credentials={data.credentials}
              companyAccounts={data.companyAccounts}
              individuals={data.individuals}
              issuedBanner={issuedBanner}
              preselectedCompanyId={credentialTargetCompanyId}
              onClearPreselectedCompany={() => setCredentialTargetCompanyId(null)}
              onSelectCompany={openCompanyPage}
              onDismissBanner={() => setIssuedBanner(null)}
              onIssueCredential={handleIssueCredential}
              onCredentialAction={handleCredentialAction}
              onDeleteCredential={(id) => deleteFromCollection("portal_credentials", id)}
              busy={busyAction}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}
