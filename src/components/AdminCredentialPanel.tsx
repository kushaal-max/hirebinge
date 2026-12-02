"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import {
  CompanyAccountRecord,
  CredentialRecord,
  formatAdminDate,
  IndividualRecord,
  IssuedCredentialBanner,
} from "@/components/AdminTypes";

interface AdminCredentialPanelProps {
  credentials: CredentialRecord[];
  companyAccounts: CompanyAccountRecord[];
  individuals: IndividualRecord[];
  issuedBanner: IssuedCredentialBanner | null;
  preselectedCompanyId?: string | null;
  onClearPreselectedCompany?: () => void;
  onSelectCompany: (companyId: string) => void;
  onDismissBanner: () => void;
  onIssueCredential: (payload: {
    accountType: "company" | "candidate";
    email: string;
    displayName: string;
    companyId?: string | null;
    companyName?: string | null;
    applicationId?: string | null;
    customPassword?: string;
    markAsSent?: boolean;
  }) => Promise<void>;
  onCredentialAction: (
    id: string,
    action: "reset_password" | "mark_sent" | "toggle_status",
    extra?: { status?: string; sentChannel?: string }
  ) => Promise<void>;
  onDeleteCredential: (id: string) => Promise<void>;
  busy: boolean;
}

type CredentialFilterTab = "company" | "candidate" | "all";

/**
 * Dedicated Credentials Center: keeps company and applicant password issuance,
 * encrypted storage (salted scrypt16k), and delivery separated from data intake.
 */
export function AdminCredentialPanel({
  credentials,
  companyAccounts,
  individuals,
  issuedBanner,
  preselectedCompanyId,
  onClearPreselectedCompany,
  onSelectCompany,
  onDismissBanner,
  onIssueCredential,
  onCredentialAction,
  onDeleteCredential,
  busy,
}: AdminCredentialPanelProps) {
  const [accountType, setAccountType] = useState<"company" | "candidate">("company");
  const [listFilter, setListFilter] = useState<CredentialFilterTab>("company");
  const [selectedRefId, setSelectedRefId] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [customPassword, setCustomPassword] = useState("");
  const [showCustomPass, setShowCustomPass] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!preselectedCompanyId) return;
    const comp = companyAccounts.find((c) => c.id === preselectedCompanyId);
    if (comp) {
      setAccountType("company");
      setListFilter("company");
      setSelectedRefId(comp.id);
      setEmail(comp.email);
      setDisplayName(comp.name);
      onClearPreselectedCompany?.();
    }
  }, [preselectedCompanyId, companyAccounts, onClearPreselectedCompany]);

  const handleSelectTarget = (refId: string) => {
    setSelectedRefId(refId);
    if (!refId) return;
    if (accountType === "company") {
      const comp = companyAccounts.find((c) => c.id === refId);
      if (comp) {
        setEmail(comp.email);
        setDisplayName(comp.name);
      }
    } else {
      const ind = individuals.find((i) => i.id === refId);
      if (ind) {
        setEmail(ind.email || "");
        setDisplayName(ind.fullName || "");
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const companyObj =
      accountType === "company"
        ? companyAccounts.find((c) => c.id === selectedRefId)
        : undefined;
    const indObj =
      accountType === "candidate"
        ? individuals.find((i) => i.id === selectedRefId)
        : undefined;

    await onIssueCredential({
      accountType,
      email,
      displayName: displayName || companyObj?.name || indObj?.fullName || email,
      companyId: companyObj?.id || null,
      companyName: companyObj?.name || null,
      applicationId: indObj?.id || null,
      customPassword: customPassword.trim() || undefined,
    });
    setCustomPassword("");
  };

  const portalUrl =
    typeof window !== "undefined" ? `${window.location.origin}/portal` : "/portal";

  const buildInviteText = (banner: IssuedCredentialBanner) =>
    `Hi ${banner.displayName},\n\nYour hirebinge ${
      banner.accountType === "company" ? "Company Dashboard" : "Applicant Portal"
    } credentials are ready:\n\nPortal Link: ${portalUrl}\nEmail: ${
      banner.email
    }\nPassword: ${banner.plaintextPassword}\n\nBest,\nhirebinge Team`;

  const copyInvite = async (banner: IssuedCredentialBanner) => {
    try {
      await navigator.clipboard.writeText(buildInviteText(banner));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const companyCreds = credentials.filter((c) => c.accountType === "company");
  const candidateCreds = credentials.filter((c) => c.accountType === "candidate");
  const visibleCredentials =
    listFilter === "company"
      ? companyCreds
      : listFilter === "candidate"
      ? candidateCreds
      : credentials;

  const companiesWithoutCreds = companyAccounts.filter(
    (comp) =>
      !companyCreds.some(
        (cred) =>
          cred.companyId === comp.id ||
          cred.email.toLowerCase() === comp.email.toLowerCase()
      )
  );

  return (
    <div className="mt-6 space-y-6">
      {/* Newly Issued / Reset Credential Send Box */}
      {issuedBanner ? (
        <div className="rounded-[18px] border-2 border-black bg-black p-6 text-white shadow-[5px_5px_0_0_rgba(0,0,0,0.2)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="rounded-full bg-white px-3 py-0.5 text-[10px] font-bold uppercase text-black">
                CREDENTIAL READY TO SEND
              </span>
              <h3 className="mt-2 text-xl font-bold">
                {issuedBanner.displayName} ({issuedBanner.accountType})
              </h3>
            </div>
            <button
              type="button"
              onClick={onDismissBanner}
              className="rounded-full border border-white/50 px-3 py-1 text-xs font-bold hover:bg-white hover:text-black"
            >
              Dismiss
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 rounded-[12px] border border-white/25 bg-white/10 p-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-[10px] uppercase text-neutral-300">Portal URL</p>
              <p className="font-bold break-all">{portalUrl}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-neutral-300">Login Email</p>
              <p className="font-bold break-all">{issuedBanner.email}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-neutral-300">Password</p>
              <p className="font-mono text-base font-bold">{issuedBanner.plaintextPassword}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => copyInvite(issuedBanner)}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-black hover:bg-neutral-200"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? "Copied Invite!" : "Copy Login & Password"}</span>
            </button>

            <a
              href={`mailto:${encodeURIComponent(issuedBanner.email)}?subject=${encodeURIComponent(
                "Your hirebinge Portal Credentials"
              )}&body=${encodeURIComponent(buildInviteText(issuedBanner))}`}
              onClick={() =>
                onCredentialAction(issuedBanner.id, "mark_sent", {
                  sentChannel: "email",
                })
              }
              className="inline-flex items-center gap-2 rounded-full border border-white px-4 py-2 text-xs font-bold text-white hover:bg-white hover:text-black"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Send via Email</span>
            </a>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onCredentialAction(issuedBanner.id, "mark_sent", {
                  sentChannel: "manual",
                })
              }
              className="inline-flex items-center gap-2 rounded-full border border-white/60 px-4 py-2 text-xs font-bold text-neutral-200 hover:bg-white/15"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Mark as Sent</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Companies Missing Portal Login Quick Picker */}
      {companiesWithoutCreds.length > 0 ? (
        <div className="rounded-[16px] border-[1.5px] border-black bg-[#F2F2F2] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.06em]">
              Companies Without Login Credentials ({companiesWithoutCreds.length})
            </p>
            <span className="text-[11px] text-neutral-700">
              Click to pre-fill credential form below
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {companiesWithoutCreds.map((comp) => (
              <button
                key={comp.id}
                type="button"
                onClick={() => {
                  setAccountType("company");
                  setListFilter("company");
                  setSelectedRefId(comp.id);
                  setEmail(comp.email);
                  setDisplayName(comp.name);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-black bg-white px-3 py-1 text-xs font-bold hover:bg-black hover:text-white"
              >
                <span>{comp.name}</span>
                <span className="opacity-70">({comp.email})</span>
                <span>→</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Issue New Credential Form */}
      <form onSubmit={handleSubmit} className="hb-card-muted p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            <h2 className="text-xl font-bold">Issue &amp; Send Portal Credential</h2>
          </div>
          <span className="hb-pill-dark">
            <Lock className="h-3 w-3" />
            <span>SALTED SCRYPT16K ENCRYPTED</span>
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="hb-label">Account Type</label>
            <select
              value={accountType}
              onChange={(e) => {
                const nextType = e.target.value === "candidate" ? "candidate" : "company";
                setAccountType(nextType);
                setListFilter(nextType);
                setSelectedRefId("");
              }}
              className="hb-input"
            >
              <option value="company">Company (Paid Dashboard)</option>
              <option value="candidate">Individual / Applicant</option>
            </select>
          </div>

          <div>
            <label className="hb-label">
              {accountType === "company" ? "Pick Company" : "Pick Applicant"}
            </label>
            <select
              value={selectedRefId}
              onChange={(e) => handleSelectTarget(e.target.value)}
              className="hb-input"
            >
              <option value="">-- Custom / Manual --</option>
              {accountType === "company"
                ? companyAccounts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.email})
                    </option>
                  ))
                : individuals.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.fullName} ({i.email})
                    </option>
                  ))}
            </select>
          </div>

          <div>
            <label className="hb-label">Display Name *</label>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Company A"
              className="hb-input"
            />
          </div>

          <div>
            <label className="hb-label">Login Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="login@company.com"
              className="hb-input"
            />
          </div>

          <div>
            <label className="hb-label">Password (Min 8 chars / Auto)</label>
            <div className="relative">
              <input
                type={showCustomPass ? "text" : "password"}
                minLength={customPassword ? 8 : undefined}
                value={customPassword}
                onChange={(e) => setCustomPassword(e.target.value)}
                placeholder="Auto-generate if empty"
                className="hb-input pr-9 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowCustomPass((s) => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-black"
              >
                {showCustomPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button type="submit" disabled={busy} className="hb-btn-primary py-2 px-5 text-xs">
            {busy ? "Issuing..." : "Generate & Issue Credential ▶"}
          </button>
        </div>
      </form>

      {/* Divided Company vs Applicant Credentials List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "company", label: `Company Credentials (${companyCreds.length})` },
                { id: "candidate", label: `Applicant Credentials (${candidateCreds.length})` },
                { id: "all", label: `All (${credentials.length})` },
              ] as { id: CredentialFilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setListFilter(tab.id)}
                className={`rounded-full border-[1.5px] border-black px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  listFilter === tab.id
                    ? "bg-black text-white"
                    : "bg-white text-black hover:bg-[#F2F2F2]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleCredentials.map((cred) => {
          const matchedComp =
            cred.accountType === "company"
              ? companyAccounts.find(
                  (c) =>
                    c.id === cred.companyId ||
                    c.email.toLowerCase() === cred.email.toLowerCase()
                )
              : undefined;

          return (
            <div key={cred.id} className="hb-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      {cred.accountType}
                    </span>
                    {matchedComp ? (
                      <button
                        type="button"
                        onClick={() => onSelectCompany(matchedComp.id)}
                        className="inline-flex items-center gap-1 text-base font-bold underline decoration-black/40 underline-offset-4 hover:decoration-black"
                      >
                        <span>{cred.displayName || cred.email}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <h4 className="text-base font-bold">{cred.displayName || cred.email}</h4>
                    )}
                    <span
                      className={`rounded-full border border-black px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        cred.status === "active"
                          ? "bg-[#F2F2F2] text-black"
                          : "bg-black text-white"
                      }`}
                    >
                      {cred.status}
                    </span>
                    <span className="rounded-full border border-black/40 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      {cred.sentStatus === "sent" ? "SENT" : "NOT SENT YET"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-700">
                    Login: <span className="font-bold text-black">{cred.email}</span> · Created{" "}
                    {formatAdminDate(cred.createdAt)} · Last login:{" "}
                    {formatAdminDate(cred.lastLoginAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onCredentialAction(cred.id, "reset_password")}
                    className="hb-btn-secondary py-1.5 px-3 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Reset &amp; Re-send</span>
                  </button>

                  {cred.sentStatus !== "sent" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        onCredentialAction(cred.id, "mark_sent", {
                          sentChannel: "manual",
                        })
                      }
                      className="hb-btn-secondary py-1.5 px-3 text-xs"
                    >
                      Mark Sent
                    </button>
                  ) : null}

                  <select
                    aria-label="Credential status"
                    disabled={busy}
                    value={cred.status}
                    onChange={(e) =>
                      onCredentialAction(cred.id, "toggle_status", {
                        status: e.target.value,
                      })
                    }
                    className="hb-input w-auto py-1 text-xs font-bold"
                  >
                    <option value="active">active</option>
                    <option value="suspended">suspended</option>
                    <option value="revoked">revoked</option>
                  </select>

                  {confirmDeleteId === cred.id ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        onDeleteCredential(cred.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-full border-[1.5px] border-black bg-black px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Confirm Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(cred.id)}
                      aria-label="Delete credential"
                      className="inline-flex items-center justify-center rounded-full border-[1.5px] border-black px-2.5 py-1.5 text-xs hover:bg-black hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {visibleCredentials.length === 0 ? (
          <div className="hb-card p-8 text-center text-sm text-neutral-600">
            No {listFilter === "all" ? "" : `${listFilter} `}credentials found yet.
          </div>
        ) : null}
      </div>
    </div>
  );
}
