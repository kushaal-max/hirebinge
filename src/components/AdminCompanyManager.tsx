"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  KeyRound,
  ListChecks,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { COMPANY_ROLES_IN_QUEUE } from "@/lib/hirebinge-data";
import { AdminChecklistWidget } from "@/components/AdminChecklistWidget";
import {
  CompanyAccountRecord,
  CompanyRequestRecord,
  CredentialRecord,
  formatAdminDate,
  IndividualRecord,
  MatchRecord,
  RequirementChecklistItem,
} from "@/components/AdminTypes";

interface AdminCompanyManagerProps {
  companyAccounts: CompanyAccountRecord[];
  selectedCompanyId: string | null;
  onSelectCompany: (companyId: string | null) => void;
  showCreateForm: boolean;
  onSetShowCreateForm: (open: boolean) => void;
  requirements: CompanyRequestRecord[];
  individuals: IndividualRecord[];
  credentials: CredentialRecord[];
  matches: MatchRecord[];
  onCreateCompany: (payload: {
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
  }) => Promise<void>;
  onUpdateCompany: (payload: {
    id: string;
    paymentStatus?: "unpaid" | "pending" | "paid";
    planTier?: "free" | "paid";
    planAmount?: number;
  }) => Promise<void>;
  onCreateRequirement: (payload: {
    companyId: string;
    roleTitle: string;
    roleTrack: string;
    skillsRequired: string;
    durationMonths: string;
    monthlyStipend: number;
    positionsCount: number;
    projectDescription: string;
  }) => Promise<void>;
  onToggleCandidateTick: (
    requirement: CompanyRequestRecord,
    candidate: IndividualRecord,
    currentlyTicked: boolean,
    stage: string
  ) => Promise<void>;
  onSaveChecklist: (
    requirementId: string,
    checklist: RequirementChecklistItem[]
  ) => Promise<void>;
  onUpdateMatch: (id: string, payload: { stage?: string }) => Promise<void>;
  onOpenCredentials: (companyId: string) => void;
  onDeleteCompany: (id: string) => Promise<void>;
  busy: boolean;
}

function MetricBar({
  label,
  count,
  total,
  sublabel,
}: {
  label: string;
  count: number;
  total: number;
  sublabel?: string;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-black">{label}</span>
        <span className="text-neutral-700">
          <strong className="text-black">{count}</strong> ({pct}%)
          {sublabel ? ` · ${sublabel}` : ""}
        </span>
      </div>
      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-black bg-[#F2F2F2]">
        <div
          className="h-full bg-black transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(pct, count > 0 ? 4 : 0))}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Companies section opened from the single "Companies" sidebar button:
 * displays an interactive Company Analytics Bar at the top, and clicking any
 * company renders that specific company's dedicated analytics & controls below.
 */
export function AdminCompanyManager({
  companyAccounts,
  selectedCompanyId,
  onSelectCompany,
  showCreateForm,
  onSetShowCreateForm,
  requirements,
  individuals,
  credentials,
  matches,
  onCreateCompany,
  onUpdateCompany,
  onCreateRequirement,
  onToggleCandidateTick,
  onSaveChecklist,
  onUpdateMatch,
  onOpenCredentials,
  onDeleteCompany,
  busy,
}: AdminCompanyManagerProps) {
  // Add New Company form
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"unpaid" | "pending" | "paid">("paid");
  const [planAmount, setPlanAmount] = useState("10000");
  const [notes, setNotes] = useState("");

  // Active Company state
  const [planDraft, setPlanDraft] = useState("0");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [expandedChecklistReqId, setExpandedChecklistReqId] = useState<string | null>(null);
  const [showAddReq, setShowAddReq] = useState(false);

  // Add Requirement state
  const [reqTitle, setReqTitle] = useState("");
  const [reqTrack, setReqTrack] = useState<string>(COMPANY_ROLES_IN_QUEUE[0]);
  const [reqSkills, setReqSkills] = useState("React, TypeScript, Node.js");
  const [reqDuration, setReqDuration] = useState("3 months");
  const [reqStipend, setReqStipend] = useState("15000");
  const [reqPositions, setReqPositions] = useState("1");
  const [reqDesc, setReqDesc] = useState("");

  const activeCompany = selectedCompanyId
    ? companyAccounts.find((c) => c.id === selectedCompanyId) || null
    : null;

  useEffect(() => {
    if (activeCompany) {
      setPlanDraft(String(activeCompany.planAmount || 0));
      setConfirmDelete(false);
      setShowAddReq(false);
      setExpandedChecklistReqId(null);
    }
  }, [activeCompany]);

  const getCompanyMetrics = (comp: CompanyAccountRecord) => {
    const compReqs = requirements.filter(
      (r) =>
        r.companyId === comp.id ||
        (r.email && r.email.toLowerCase() === comp.email.toLowerCase())
    );
    const compMatches = matches.filter(
      (m) =>
        m.companyId === comp.id ||
        compReqs.some((r) => r.id === m.requirementId)
    );
    const compCred = credentials.find(
      (c) =>
        c.companyId === comp.id ||
        (c.accountType === "company" &&
          c.email.toLowerCase() === comp.email.toLowerCase())
    );
    const hiredCount = compMatches.filter((m) => m.stage === "hired").length;
    const stipends = compReqs
      .map((r) => Number(r.monthlyStipend))
      .filter((n) => Number.isFinite(n) && n > 0);
    const avgStipend =
      stipends.length > 0
        ? Math.round(stipends.reduce((a, b) => a + b, 0) / stipends.length)
        : 0;
    const isPaid = comp.paymentStatus === "paid" || comp.planTier === "paid";

    return { compReqs, compMatches, compCred, hiredCount, avgStipend, isPaid };
  };

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateCompany({
      name,
      code: code.trim() || undefined,
      contactName: contactName || name,
      email,
      phone,
      planTier: paymentStatus === "paid" ? "paid" : "free",
      paymentStatus,
      planAmount: Number(planAmount) || 0,
      notes,
      issueCredential: false,
    });
    setName("");
    setCode("");
    setContactName("");
    setEmail("");
    setPhone("");
    setNotes("");
    onSetShowCreateForm(false);
  };

  const handleAddRequirement = async (e: React.FormEvent, companyId: string) => {
    e.preventDefault();
    await onCreateRequirement({
      companyId,
      roleTitle: reqTitle,
      roleTrack: reqTrack,
      skillsRequired: reqSkills,
      durationMonths: reqDuration,
      monthlyStipend: Number(reqStipend) || 10000,
      positionsCount: Number(reqPositions) || 1,
      projectDescription: reqDesc,
    });
    setReqTitle("");
    setReqDesc("");
    setShowAddReq(false);
  };

  const activeMetrics = activeCompany ? getCompanyMetrics(activeCompany) : null;

  return (
    <div className="space-y-6">
      {/* COMPANY NAMES BAR: SHOWS NAMES FIRST, OPENS DATA & ANALYTICS ON CLICK */}
      <div className="hb-card-muted p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            <h2 className="text-sm font-bold uppercase tracking-[0.06em]">
              Companies ({companyAccounts.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeCompany && !showCreateForm ? (
              <button
                type="button"
                onClick={() => onSelectCompany(null)}
                className="hb-btn-secondary py-1 px-3 text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>All Company Names</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onSetShowCreateForm(!showCreateForm)}
              className={`inline-flex items-center gap-1 rounded-full border-[1.5px] border-black px-3.5 py-1 text-xs font-bold transition-colors ${
                showCreateForm
                  ? "bg-black text-white"
                  : "bg-white text-black hover:bg-black hover:text-white"
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showCreateForm ? "Close Form" : "Add Company"}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col space-y-2.5">
          {companyAccounts.map((comp) => {
            const { isPaid } = getCompanyMetrics(comp);
            const isSelected = !showCreateForm && activeCompany?.id === comp.id;

            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => {
                  onSetShowCreateForm(false);
                  onSelectCompany(isSelected ? null : comp.id);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-[14px] border-[1.75px] px-4 py-3.5 text-left transition-all ${
                  isSelected
                    ? "border-black bg-black text-white shadow-[4px_4px_0_0_rgba(0,0,0,0.2)]"
                    : "border-black bg-white text-black hover:bg-[#F2F2F2]"
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-base font-bold">{comp.name}</p>
                  <p
                    className={`mt-0.5 truncate text-[11px] ${
                      isSelected ? "text-neutral-300" : "text-neutral-600"
                    }`}
                  >
                    {comp.code || "COMPANY"}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    isSelected
                      ? "bg-white text-black"
                      : isPaid
                      ? "bg-black text-white"
                      : "border border-black bg-[#F2F2F2] text-black"
                  }`}
                >
                  {isPaid ? "Paid" : comp.paymentStatus || "Free"}
                </span>
              </button>
            );
          })}

          {companyAccounts.length === 0 ? (
            <div className="rounded-[12px] border border-black bg-white p-4 text-center text-xs text-neutral-600">
              No companies added yet. Click <strong>+ Add Company</strong> above.
            </div>
          ) : null}
        </div>
      </div>

      {/* PROMPT BEFORE ANY COMPANY IS CLICKED */}
      {!showCreateForm && !activeCompany ? (
        <div className="hb-card p-8 text-center">
          <Building2 className="mx-auto h-7 w-7 text-neutral-700" />
          <p className="mt-2 text-sm font-bold">Select a company above</p>
          <p className="mt-1 text-xs text-neutral-600">
            Click any company name (Company A, Company B, Company C) to view its data, billing,
            requirements, and analytics.
          </p>
        </div>
      ) : null}

      {/* ADD COMPANY FORM OR SELECTED COMPANY DATA & ANALYTICS */}
      {showCreateForm ? (
        <form onSubmit={handleAddCompany} className="hb-card-muted p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              <div>
                <h2 className="text-xl font-bold">Add New Company</h2>
                <p className="text-xs text-neutral-600">
                  Save company details &amp; plan. Assign login passwords in Credentials Center.
                </p>
              </div>
            </div>
            {activeCompany ? (
              <button
                type="button"
                onClick={() => onSetShowCreateForm(false)}
                className="hb-btn-secondary py-1 px-3 text-xs"
              >
                Cancel
              </button>
            ) : null}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="hb-label">Company Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Company D"
                className="hb-input"
              />
            </div>
            <div>
              <label className="hb-label">Company Code</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="COMP-D"
                className="hb-input"
              />
            </div>
            <div>
              <label className="hb-label">Contact Person</label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Hiring Lead"
                className="hb-input"
              />
            </div>
            <div>
              <label className="hb-label">Company Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="team@companyd.com"
                className="hb-input"
              />
            </div>
            <div>
              <label className="hb-label">Phone / WhatsApp</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="hb-input"
              />
            </div>
            <div>
              <label className="hb-label">Paid Dashboard Status</label>
              <select
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value as "unpaid" | "pending" | "paid")
                }
                className="hb-input"
              >
                <option value="paid">paid</option>
                <option value="pending">pending</option>
                <option value="unpaid">unpaid</option>
              </select>
            </div>
            <div>
              <label className="hb-label">Plan Fee (₹)</label>
              <input
                type="number"
                min={0}
                value={planAmount}
                onChange={(e) => setPlanAmount(e.target.value)}
                className="hb-input"
              />
            </div>
            <div>
              <label className="hb-label">Notes</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional billing notes"
                className="hb-input"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button type="submit" disabled={busy} className="hb-btn-primary py-2 px-5 text-xs">
              {busy ? "Saving..." : "+ Save Company ▶"}
            </button>
          </div>
        </form>
      ) : activeCompany && activeMetrics ? (
        (() => {
          const { compReqs, compMatches, compCred, hiredCount, avgStipend, isPaid } =
            activeMetrics;
          const totalMatches = compMatches.length;
          const pendingCount = compMatches.filter(
            (m) => m.stage === "pre_saved" || m.stage === "pending"
          ).length;
          const shortlistedCount = compMatches.filter(
            (m) => m.stage === "shortlisted"
          ).length;
          const interviewingCount = compMatches.filter(
            (m) => m.stage === "interviewing"
          ).length;
          const rejectedCount = compMatches.filter(
            (m) => m.stage === "rejected"
          ).length;
          const hireRate =
            totalMatches > 0 ? Math.round((hiredCount / totalMatches) * 100) : 0;

          const allChecklistItems = compReqs.flatMap((r) =>
            Array.isArray(r.checklist) ? r.checklist : []
          );
          const doneChecklistItems = allChecklistItems.filter((c) => c.done).length;
          const totalPositions = compReqs.reduce(
            (acc, r) => acc + (Number(r.positionsCount) || 1),
            0
          );
          const openReqsCount = compReqs.filter(
            (r) =>
              r.status === "open" ||
              r.status === "shortlisted" ||
              r.status === "interviewing"
          ).length;

          return (
            <div className="space-y-6">
              {/* SELECTED COMPANY ANALYTICS HEADER + CONTROLS */}
              <div className="hb-card p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/15 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                        {activeCompany.code || "COMPANY"} ANALYTICS
                      </span>
                      <span
                        className={`rounded-full border border-black px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          isPaid ? "bg-black text-white" : "bg-[#F2F2F2] text-black"
                        }`}
                      >
                        {isPaid
                          ? "PAID DASHBOARD ACTIVE"
                          : activeCompany.paymentStatus || "UNPAID"}
                      </span>
                      <span className="rounded-full border border-black/40 bg-[#F2F2F2] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                        {compCred
                          ? `Login: ${compCred.status} (${compCred.sentStatus || "not_sent"})`
                          : "Login: Not Issued"}
                      </span>
                    </div>
                    <h3 className="mt-2 text-2xl font-bold">{activeCompany.name}</h3>
                    <p className="mt-1 text-xs text-neutral-700">
                      {activeCompany.email} · {activeCompany.contactName || activeCompany.name}
                      {activeCompany.phone ? ` · ${activeCompany.phone}` : ""} · Created{" "}
                      {formatAdminDate(activeCompany.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenCredentials(activeCompany.id)}
                      className="hb-btn-primary py-1.5 px-3.5 text-xs"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>
                        {compCred ? "Manage Login in Credentials →" : "Issue Login →"}
                      </span>
                    </button>

                    {confirmDelete ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          onDeleteCompany(activeCompany.id);
                          setConfirmDelete(false);
                        }}
                        className="rounded-full border-[1.5px] border-black bg-black px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        aria-label="Delete company"
                        className="inline-flex items-center justify-center rounded-full border-[1.5px] border-black px-2.5 py-1.5 text-xs hover:bg-black hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* 4 PER-COMPANY ANALYTICS METRIC CARDS */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="hb-card-muted p-4">
                    <p className="text-[10px] font-bold uppercase text-neutral-600">
                      PLAN &amp; BILLING
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      ₹{(activeCompany.planAmount || 0).toLocaleString("en-IN")}
                    </p>
                    <p className="mt-1 text-xs text-neutral-700">
                      Status: <strong>{activeCompany.paymentStatus || (isPaid ? "paid" : "unpaid")}</strong>
                    </p>
                  </div>

                  <div className="hb-card p-4">
                    <p className="text-[10px] font-bold uppercase text-neutral-600">
                      ROLE REQUIREMENTS
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {openReqsCount} / {compReqs.length}
                    </p>
                    <p className="mt-1 text-xs text-neutral-700">
                      {totalPositions} seats · Avg stipend{" "}
                      {avgStipend ? `₹${avgStipend.toLocaleString("en-IN")}` : "—"}
                    </p>
                  </div>

                  <div className="hb-card-muted p-4">
                    <p className="text-[10px] font-bold uppercase text-neutral-600">
                      CANDIDATE PIPELINE
                    </p>
                    <p className="mt-1 text-2xl font-bold">{totalMatches}</p>
                    <p className="mt-1 text-xs text-neutral-700">
                      {shortlistedCount} shortlisted · {interviewingCount} interviewing
                    </p>
                  </div>

                  <div className="hb-card p-4">
                    <p className="text-[10px] font-bold uppercase text-neutral-600">
                      HIRED &amp; CONVERSION
                    </p>
                    <p className="mt-1 text-2xl font-bold">{hiredCount}</p>
                    <p className="mt-1 text-xs text-neutral-700">
                      {hireRate}% hire rate · {doneChecklistItems}/{allChecklistItems.length} checks
                    </p>
                  </div>
                </div>

                {/* PER-COMPANY PIPELINE FUNNEL + BILLING CONTROLS */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7 rounded-[14px] border border-black/25 bg-[#F2F2F2]/50 p-5 space-y-3.5">
                    <h4 className="text-sm font-bold uppercase tracking-[0.06em]">
                      {activeCompany.name} — Hiring Funnel Analytics
                    </h4>
                    <MetricBar
                      label="Pre-Saved / Pending"
                      count={pendingCount}
                      total={totalMatches}
                    />
                    <MetricBar
                      label="Shortlisted"
                      count={shortlistedCount}
                      total={totalMatches}
                    />
                    <MetricBar
                      label="Interviewing"
                      count={interviewingCount}
                      total={totalMatches}
                    />
                    <MetricBar
                      label="Hired"
                      count={hiredCount}
                      total={totalMatches}
                    />
                    <MetricBar
                      label="Checklist Items Verified"
                      count={doneChecklistItems}
                      total={allChecklistItems.length}
                      sublabel={`${allChecklistItems.length} total`}
                    />
                    {rejectedCount > 0 ? (
                      <MetricBar
                        label="Rejected / Declined"
                        count={rejectedCount}
                        total={totalMatches}
                      />
                    ) : null}
                  </div>

                  <div className="lg:col-span-5 rounded-[14px] border border-black/25 bg-white p-5 space-y-4">
                    <h4 className="text-sm font-bold uppercase tracking-[0.06em]">
                      Paid Access &amp; Plan Settings
                    </h4>
                    <div>
                      <label className="hb-label">Payment Status</label>
                      <select
                        aria-label="Payment status"
                        disabled={busy}
                        value={
                          activeCompany.paymentStatus || (isPaid ? "paid" : "unpaid")
                        }
                        onChange={(e) =>
                          onUpdateCompany({
                            id: activeCompany.id,
                            paymentStatus: e.target.value as "unpaid" | "pending" | "paid",
                            planTier: e.target.value === "paid" ? "paid" : "free",
                          })
                        }
                        className="hb-input py-1.5 text-xs font-bold"
                      >
                        <option value="paid">paid (Dashboard Active)</option>
                        <option value="pending">pending</option>
                        <option value="unpaid">unpaid</option>
                      </select>
                    </div>
                    <div>
                      <label className="hb-label">Plan Fee (₹)</label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={0}
                          value={planDraft}
                          onChange={(e) => setPlanDraft(e.target.value)}
                          className="hb-input py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onUpdateCompany({
                              id: activeCompany.id,
                              planAmount: Number(planDraft) || 0,
                            })
                          }
                          className="hb-btn-secondary py-1.5 px-4 text-xs shrink-0"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                    {activeCompany.notes ? (
                      <p className="rounded-[10px] border border-black/20 bg-[#F2F2F2] p-2.5 text-xs text-neutral-800">
                        <strong>Notes:</strong> {activeCompany.notes}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* REQUIREMENTS & TICK CANDIDATES FOR THIS COMPANY */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ListChecks className="h-4 w-4" />
                    <h4 className="text-sm font-bold uppercase tracking-[0.07em]">
                      {activeCompany.name} Role Requirements ({compReqs.length})
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddReq((s) => !s)}
                    className="hb-btn-secondary py-1.5 px-3.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{showAddReq ? "Cancel" : "Add Requirement"}</span>
                  </button>
                </div>

                {showAddReq ? (
                  <form
                    onSubmit={(e) => handleAddRequirement(e, activeCompany.id)}
                    className="hb-card-muted p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        required
                        value={reqTitle}
                        onChange={(e) => setReqTitle(e.target.value)}
                        placeholder="Role title *"
                        className="hb-input py-1.5 text-xs"
                      />
                      <select
                        value={reqTrack}
                        onChange={(e) => setReqTrack(e.target.value)}
                        className="hb-input py-1.5 text-xs"
                      >
                        {COMPANY_ROLES_IN_QUEUE.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={10000}
                        step={1000}
                        required
                        value={reqStipend}
                        onChange={(e) => setReqStipend(e.target.value)}
                        placeholder="Stipend ₹"
                        className="hb-input py-1.5 text-xs"
                      />
                      <input
                        required
                        value={reqSkills}
                        onChange={(e) => setReqSkills(e.target.value)}
                        placeholder="Required skills *"
                        className="hb-input py-1.5 text-xs"
                      />
                      <input
                        value={reqDuration}
                        onChange={(e) => setReqDuration(e.target.value)}
                        placeholder="Duration"
                        className="hb-input py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        value={reqPositions}
                        onChange={(e) => setReqPositions(e.target.value)}
                        placeholder="Positions"
                        className="hb-input py-1.5 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={reqDesc}
                      onChange={(e) => setReqDesc(e.target.value)}
                      placeholder="Project scope *"
                      className="hb-input py-1.5 text-xs"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={busy}
                        className="hb-btn-primary py-1.5 px-4 text-xs"
                      >
                        Save Requirement ▶
                      </button>
                    </div>
                  </form>
                ) : null}

                {compReqs.map((req) => {
                  const isExpanded = expandedChecklistReqId === req.id;
                  const reqMatches = compMatches.filter((m) => m.requirementId === req.id);
                  return (
                    <div key={req.id} className="hb-card p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h5 className="text-base font-bold">
                              {req.roleTitle || req.roleTrack}
                            </h5>
                            <span className="rounded-full bg-black px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                              {req.status || "open"}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-neutral-700">
                            ₹{(req.monthlyStipend || 0).toLocaleString("en-IN")}/mo ·{" "}
                            {req.durationMonths} · <strong>{reqMatches.length}</strong> matched ·
                            Skills: {req.skillsRequired}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedChecklistReqId((cur) =>
                              cur === req.id ? null : req.id
                            )
                          }
                          className="hb-btn-secondary py-1.5 px-3 text-xs"
                        >
                          <ListChecks className="h-3.5 w-3.5" />
                          <span>
                            {isExpanded ? "Hide Checklist" : "Tick Candidates & Checklist"}
                          </span>
                        </button>
                      </div>

                      {isExpanded ? (
                        <AdminChecklistWidget
                          requirement={req}
                          individuals={individuals}
                          matches={matches}
                          onToggleCandidateTick={onToggleCandidateTick}
                          onSaveChecklist={onSaveChecklist}
                          busy={busy}
                        />
                      ) : null}
                    </div>
                  );
                })}

                {compReqs.length === 0 ? (
                  <div className="hb-card-muted p-5 text-center text-xs text-neutral-600">
                    No role requirements added for {activeCompany.name} yet.
                  </div>
                ) : null}
              </div>

              {/* CANDIDATES FOR THIS COMPANY */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <h4 className="text-sm font-bold uppercase tracking-[0.07em]">
                    {activeCompany.name} Candidates &amp; Hires ({compMatches.length})
                  </h4>
                </div>

                {compMatches.map((m) => (
                  <div
                    key={m.id}
                    className="hb-card p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold">
                        {m.candidateName} → {m.requirementTitle}
                      </p>
                      <p className="text-xs text-neutral-700">
                        {m.candidateEmail} · {m.candidateTrack} · ₹
                        {(m.stipendAgreed || 10000).toLocaleString("en-IN")}/mo
                      </p>
                    </div>
                    <select
                      aria-label="Update candidate stage"
                      disabled={busy}
                      value={m.stage}
                      onChange={(e) => onUpdateMatch(m.id, { stage: e.target.value })}
                      className="hb-input w-auto py-1 text-xs font-bold"
                    >
                      {[
                        "pre_saved",
                        "pending",
                        "shortlisted",
                        "interviewing",
                        "hired",
                        "rejected",
                      ].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}

                {compMatches.length === 0 ? (
                  <div className="hb-card-muted p-5 text-center text-xs text-neutral-600">
                    Click &ldquo;Tick Candidates &amp; Checklist&rdquo; on a role above to assign
                    candidates to {activeCompany.name}.
                  </div>
                ) : null}
              </div>
            </div>
          );
        })()
      ) : null}
    </div>
  );
}
