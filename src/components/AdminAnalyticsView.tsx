"use client";

import React from "react";
import { ArrowRight, ArrowUpRight, KeyRound } from "lucide-react";
import { AdminDataResponse } from "@/components/AdminTypes";

export type SimpleAdminSection =
  | "analytics"
  | "requests"
  | "company_view"
  | "credentials";

interface AdminAnalyticsViewProps {
  data: AdminDataResponse;
  onOpenRequests: (tab: "candidates" | "companies") => void;
  onSelectCompany: (companyId: string) => void;
  onOpenCredentials: (companyId?: string) => void;
}

function ProgressRow({
  label,
  count,
  total,
}: {
  label: string;
  count: number;
  total: number;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-black">{label}</span>
        <span className="text-neutral-700">
          <strong className="text-black">{count}</strong> ({pct}%)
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
 * Simple, clean Admin Analytics overview — no College clutter, clickable company rows,
 * and direct links to Requests and the separate Credentials Center.
 */
export function AdminAnalyticsView({
  data,
  onOpenRequests,
  onSelectCompany,
  onOpenCredentials,
}: AdminAnalyticsViewProps) {
  const totalInd = data.individuals.length;
  const totalReqs = data.companies.length;
  const totalCompAcc = data.companyAccounts.length;
  const totalCreds = data.credentials.length;

  const preSavedCount = data.individuals.filter((i) => i.status === "pre_saved").length;
  const pendingCount = data.individuals.filter(
    (i) => i.status === "pending" || i.status === "submitted"
  ).length;
  const vettedCount = data.individuals.filter(
    (i) => i.status === "vetted" || i.status === "saved_pool"
  ).length;
  const shortlistedCount = data.individuals.filter(
    (i) => i.status === "shortlisted" || i.status === "matched"
  ).length;
  const hiredIndCount = data.individuals.filter(
    (i) => i.status === "hired" || i.status === "placed"
  ).length;

  const paidRevenue = data.companyAccounts
    .filter((c) => c.paymentStatus === "paid" || c.planTier === "paid")
    .reduce((acc, c) => acc + (Number(c.planAmount) || 0), 0);

  return (
    <div className="space-y-6">
      {/* 4 Clean Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onOpenRequests("candidates")}
          className="hb-card p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
              CANDIDATE REQUESTS
            </p>
            <ArrowUpRight className="h-4 w-4 text-neutral-600" />
          </div>
          <p className="mt-2 text-3xl font-bold">{totalInd}</p>
          <p className="mt-1 text-xs text-neutral-700">
            {preSavedCount} drafts · {pendingCount} pending · {vettedCount} vetted
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenRequests("companies")}
          className="hb-card-muted p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
              COMPANY REQUESTS
            </p>
            <ArrowUpRight className="h-4 w-4 text-neutral-600" />
          </div>
          <p className="mt-2 text-3xl font-bold">
            {data.counts.openCompanies} / {totalReqs}
          </p>
          <p className="mt-1 text-xs text-neutral-700">
            Avg stipend:{" "}
            {data.counts.avgStipend
              ? `₹${data.counts.avgStipend.toLocaleString("en-IN")}/mo`
              : "—"}
          </p>
        </button>

        <div className="hb-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
            COMPANIES (PAID)
          </p>
          <p className="mt-2 text-3xl font-bold">
            {data.counts.paidCompanies} / {totalCompAcc}
          </p>
          <p className="mt-1 text-xs text-neutral-700">
            Paid total: ₹{paidRevenue.toLocaleString("en-IN")} · {data.counts.hiredMatches} hired
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenCredentials()}
          className="hb-card-muted p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
              CREDENTIALS (SEPARATE)
            </p>
            <ArrowUpRight className="h-4 w-4 text-neutral-600" />
          </div>
          <p className="mt-2 text-3xl font-bold">{totalCreds}</p>
          <p className="mt-1 text-xs text-neutral-700">
            {data.counts.sentCredentials} sent · Click to manage logins
          </p>
        </button>
      </div>

      {/* Clickable Companies Table + Pipeline Funnel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 hb-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-3">
            <div>
              <h2 className="text-lg font-bold">
                All Companies — Click Any Company to Open Its Data
              </h2>
              <p className="text-xs text-neutral-600">
                Or select Company A / B / C directly from the left side bar.
              </p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-black/20 text-[10px] uppercase tracking-[0.06em] text-neutral-600">
                  <th className="py-2 pr-3">Company</th>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Roles</th>
                  <th className="py-2 pr-3">Matched</th>
                  <th className="py-2 pr-3">Hired</th>
                  <th className="py-2">Login Credential</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {data.companyAccounts.map((comp) => {
                  const compReqs = data.companies.filter(
                    (r) =>
                      r.companyId === comp.id ||
                      (r.email && r.email.toLowerCase() === comp.email.toLowerCase())
                  );
                  const compMatches = data.matches.filter(
                    (m) =>
                      m.companyId === comp.id ||
                      compReqs.some((r) => r.id === m.requirementId)
                  );
                  const compHired = compMatches.filter((m) => m.stage === "hired").length;
                  const cred = data.credentials.find(
                    (c) =>
                      c.companyId === comp.id ||
                      (c.accountType === "company" &&
                        c.email.toLowerCase() === comp.email.toLowerCase())
                  );
                  const isPaid = comp.paymentStatus === "paid" || comp.planTier === "paid";

                  return (
                    <tr key={comp.id} className="hover:bg-[#F2F2F2]/60">
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() => onSelectCompany(comp.id)}
                          className="inline-flex items-center gap-1 font-bold text-black underline decoration-black/40 underline-offset-4 hover:decoration-black"
                        >
                          <span>{comp.name}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                        </button>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isPaid
                              ? "bg-black text-white"
                              : "border border-black bg-[#F2F2F2] text-black"
                          }`}
                        >
                          {comp.paymentStatus || (isPaid ? "paid" : "unpaid")}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">{compReqs.length}</td>
                      <td className="py-2.5 pr-3">{compMatches.length}</td>
                      <td className="py-2.5 pr-3 font-bold">{compHired}</td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenCredentials(comp.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-black bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase hover:bg-black hover:text-white"
                        >
                          <KeyRound className="h-3 w-3" />
                          <span>
                            {cred
                              ? `${cred.status} (${cred.sentStatus || "not_sent"})`
                              : "Issue Login →"}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {data.companyAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-neutral-600">
                      No companies added yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 hb-card-muted p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold">Candidate Pipeline</h2>
            <p className="text-xs text-neutral-600">From draft request to hired intern</p>
            <div className="mt-5 space-y-3.5">
              <ProgressRow label="Pre-Saved Drafts" count={preSavedCount} total={totalInd} />
              <ProgressRow label="Pending Review" count={pendingCount} total={totalInd} />
              <ProgressRow label="Vetted Talent" count={vettedCount} total={totalInd} />
              <ProgressRow label="Shortlisted" count={shortlistedCount} total={totalInd} />
              <ProgressRow label="Hired / Placed" count={hiredIndCount} total={totalInd} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenRequests("candidates")}
            className="mt-6 hb-btn-primary w-full py-2 text-xs"
          >
            <span>Open Candidate Requests</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
