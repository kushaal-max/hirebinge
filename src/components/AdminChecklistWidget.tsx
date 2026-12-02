"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, Check, Plus, Search } from "lucide-react";
import {
  CompanyRequestRecord,
  IndividualRecord,
  MatchRecord,
  RequirementChecklistItem,
} from "@/components/AdminTypes";

interface AdminChecklistWidgetProps {
  requirement: CompanyRequestRecord;
  individuals: IndividualRecord[];
  matches: MatchRecord[];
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
  onNextRequirement?: () => void;
  hasNextRequirement?: boolean;
  busy?: boolean;
}

function deriveInitialChecklist(req: CompanyRequestRecord): RequirementChecklistItem[] {
  if (Array.isArray(req.checklist) && req.checklist.length > 0) {
    return req.checklist;
  }
  const fromSkills = (req.skillsRequired || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8)
    .map((label, idx) => ({
      id: `skill-${req.id}-${idx}`,
      label,
      done: false,
    }));
  return [
    ...fromSkills,
    {
      id: `std-${req.id}-stipend`,
      label: `Stipend ₹${(req.monthlyStipend || 10000).toLocaleString("en-IN")}/mo confirmed`,
      done: false,
    },
  ];
}

export function AdminChecklistWidget({
  requirement,
  individuals,
  matches,
  onToggleCandidateTick,
  onSaveChecklist,
  onNextRequirement,
  hasNextRequirement = false,
  busy = false,
}: AdminChecklistWidgetProps) {
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "vetted" | "pending" | "ticked">("all");
  const [tickStage, setTickStage] = useState("shortlisted");
  const [newItemLabel, setNewItemLabel] = useState("");
  const [pendingCandidateId, setPendingCandidateId] = useState<string | null>(null);

  const checklist = useMemo(() => deriveInitialChecklist(requirement), [requirement]);
  const doneCount = checklist.filter((c) => c.done).length;

  const reqMatchesMap = useMemo(() => {
    const map = new Map<string, MatchRecord>();
    for (const m of matches) {
      if (m.requirementId === requirement.id) {
        map.set(m.candidateId, m);
      }
    }
    return map;
  }, [matches, requirement.id]);

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return individuals.filter((ind) => {
      if (ind.status === "archived") return false;
      const isTicked = reqMatchesMap.has(ind.id);
      if (filterMode === "ticked" && !isTicked) return false;
      if (
        filterMode === "vetted" &&
        !["vetted", "saved_pool", "shortlisted", "matched"].includes(ind.status || "")
      ) {
        return false;
      }
      if (
        filterMode === "pending" &&
        !["pending", "submitted", "pre_saved"].includes(ind.status || "")
      ) {
        return false;
      }
      if (!q) return true;
      return `${ind.fullName || ""} ${ind.track || ""} ${(ind.skills || []).join(" ")} ${
        ind.college || ""
      } ${ind.email || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [individuals, reqMatchesMap, filterMode, search]);

  const toggleRequirementItem = async (itemId: string) => {
    const updated = checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    await onSaveChecklist(requirement.id, updated);
  };

  const addChecklistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newItemLabel.trim();
    if (!label) return;
    const updated = [
      ...checklist,
      { id: `chk-${Date.now()}`, label, done: false },
    ];
    setNewItemLabel("");
    await onSaveChecklist(requirement.id, updated);
  };

  const handleCandidateClick = async (candidate: IndividualRecord, isTicked: boolean) => {
    setPendingCandidateId(candidate.id);
    try {
      await onToggleCandidateTick(requirement, candidate, isTicked, tickStage);
    } finally {
      setPendingCandidateId(null);
    }
  };

  return (
    <div className="rounded-[16px] border-[1.75px] border-black bg-[#F2F2F2] p-4 sm:p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/15 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
              {requirement.companyName}
            </span>
            <h4 className="text-base font-bold sm:text-lg">
              {requirement.roleTitle || requirement.roleTrack}
            </h4>
            <span className="rounded-full border border-black bg-white px-2.5 py-0.5 text-[11px] font-bold">
              {reqMatchesMap.size} Ticked Candidates
            </span>
          </div>
          <p className="mt-0.5 text-xs text-neutral-700">
            Tick required items &amp; candidates below — saves automatically to MongoDB.
          </p>
        </div>

        {hasNextRequirement && onNextRequirement ? (
          <button
            type="button"
            onClick={onNextRequirement}
            className="hb-btn-primary py-1.5 px-4 text-xs"
          >
            <span>Next Requirement</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {/* Part 1: Required Criteria / Skills Tick-List */}
      <div className="rounded-[14px] border border-black bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.06em]">
            REQUIRED LIST CHECKS ({doneCount}/{checklist.length})
          </p>
          <form onSubmit={addChecklistItem} className="flex items-center gap-1.5">
            <input
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder="Add check item..."
              className="hb-input py-1 px-2.5 text-xs w-40 sm:w-48"
            />
            <button
              type="submit"
              disabled={busy}
              className="hb-btn-secondary py-1 px-2.5 text-xs"
              title="Add checklist item"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {checklist.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={busy}
              onClick={() => toggleRequirementItem(item.id)}
              className={`inline-flex items-center gap-2 rounded-full border-[1.5px] border-black px-3 py-1 text-xs font-bold transition-colors ${
                item.done
                  ? "bg-black text-white"
                  : "bg-white text-black hover:bg-[#F2F2F2]"
              }`}
            >
              <span
                className={`inline-flex h-4 w-4 items-center justify-center rounded-[4px] border ${
                  item.done ? "border-white bg-white text-black" : "border-black bg-white"
                }`}
              >
                {item.done ? <Check className="h-3 w-3 stroke-[3]" /> : null}
              </span>
              <span className={item.done ? "line-through opacity-90" : ""}>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Part 2: Candidate Tick-List */}
      <div className="rounded-[14px] border border-black bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold uppercase tracking-[0.06em] mr-1">
              TICK CANDIDATES:
            </span>
            {(
              [
                { id: "all", label: "All" },
                { id: "vetted", label: "Vetted / Saved" },
                { id: "pending", label: "Pending / Pre-Saved" },
                { id: "ticked", label: `Ticked (${reqMatchesMap.size})` },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilterMode(chip.id)}
                className={`rounded-full border border-black px-2.5 py-0.5 text-[11px] font-bold ${
                  filterMode === chip.id
                    ? "bg-black text-white"
                    : "bg-white text-black hover:bg-[#F2F2F2]"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter skills, name..."
                className="hb-input py-1 pl-8 pr-2.5 text-xs w-40 sm:w-48"
              />
            </div>
            <select
              aria-label="Stage on tick"
              value={tickStage}
              onChange={(e) => setTickStage(e.target.value)}
              className="hb-input w-auto py-1 text-xs font-bold"
            >
              <option value="shortlisted">Tick as: shortlisted</option>
              <option value="pre_saved">Tick as: pre_saved</option>
              <option value="pending">Tick as: pending</option>
              <option value="interviewing">Tick as: interviewing</option>
              <option value="hired">Tick as: hired</option>
            </select>
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
          {filteredCandidates.map((cand) => {
            const existingMatch = reqMatchesMap.get(cand.id);
            const isTicked = Boolean(existingMatch);
            const isWorking = pendingCandidateId === cand.id;
            return (
              <button
                key={cand.id}
                type="button"
                disabled={isWorking}
                onClick={() => handleCandidateClick(cand, isTicked)}
                className={`flex w-full items-center justify-between gap-3 rounded-[12px] border-[1.5px] border-black px-3.5 py-2.5 text-left transition-all ${
                  isTicked
                    ? "bg-black text-white"
                    : "bg-white text-black hover:bg-[#F2F2F2]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-[1.75px] ${
                      isTicked
                        ? "border-white bg-white text-black"
                        : "border-black bg-white"
                    }`}
                  >
                    {isTicked ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : null}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold truncate">{cand.fullName}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          isTicked ? "border-white/50 text-white" : "border-black/40 text-black"
                        }`}
                      >
                        {cand.track}
                      </span>
                      <span
                        className={`text-[10px] uppercase ${
                          isTicked ? "text-neutral-300" : "text-neutral-600"
                        }`}
                      >
                        {cand.status}
                      </span>
                    </div>
                    <p
                      className={`truncate text-xs ${
                        isTicked ? "text-neutral-200" : "text-neutral-700"
                      }`}
                    >
                      {(cand.skills || []).slice(0, 5).join(" · ") || "No skills listed"}
                      {cand.college ? ` · ${cand.college}` : ""}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    isTicked
                      ? "bg-white text-black"
                      : "border border-black bg-[#F2F2F2] text-black"
                  }`}
                >
                  {isWorking
                    ? "Saving..."
                    : isTicked
                    ? `✓ ${existingMatch?.stage || "ticked"}`
                    : "Tick"}
                </span>
              </button>
            );
          })}

          {filteredCandidates.length === 0 ? (
            <p className="py-6 text-center text-xs text-neutral-600">
              No applicants match this filter.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
