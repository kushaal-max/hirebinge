"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BRAND,
  COMPANY_ROLES_IN_QUEUE,
  INITIAL_QUEUE_PROFILES,
  QueueProfileItem,
} from "@/lib/hirebinge-data";
import {
  AiChipIcon,
  CheckBadgeIcon,
  ChecklistDocIcon,
  CodeLaptopIcon,
  EpisodeProgressBar,
  FilterFunnelGraphic,
  InterviewPairIcon,
  PersonOutlineIcon,
  PlayCircleIcon,
  QueueStackIcon,
  RupeeCoinIcon,
  StepNumberCircle,
} from "@/components/BrandIcons";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export function CompanyPortal() {
  const [profiles, setProfiles] = useState<QueueProfileItem[]>(INITIAL_QUEUE_PROFILES);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>("All");

  // Company form state
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roleTrack, setRoleTrack] = useState<string>(COMPANY_ROLES_IN_QUEUE[0]);
  const [roleTitle, setRoleTitle] = useState("");
  const [skillsRequired, setSkillsRequired] = useState("React, TypeScript, Node.js");
  const [durationMonths, setDurationMonths] = useState("3 months");
  const [monthlyStipend, setMonthlyStipend] = useState<string>("15000");
  const [mentorAvailable, setMentorAvailable] = useState(true);
  const [projectDescription, setProjectDescription] = useState("");
  const [shortlistedCandidateId, setShortlistedCandidateId] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
    isConfigMissing?: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/talent")
      .then((res) => res.json())
      .then((data) => {
        if (active && Array.isArray(data.profiles) && data.profiles.length > 0) {
          setProfiles(data.profiles);
        }
      })
      .catch(() => {
        // Fallback already initialized
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleQueue =
    selectedRoleFilter === "All"
      ? profiles.slice(0, 4)
      : profiles.filter(
          (p) =>
            p.track.toLowerCase().includes(selectedRoleFilter.toLowerCase()) ||
            p.roleTitle.toLowerCase().includes(selectedRoleFilter.toLowerCase())
        );

  const displayedQueue = visibleQueue.length > 0 ? visibleQueue : profiles.slice(0, 4);
  const activeProfile = displayedQueue[selectedIdx % displayedQueue.length] || profiles[0];

  const handleShortlistFromQueue = (profile: QueueProfileItem) => {
    setRoleTrack(
      COMPANY_ROLES_IN_QUEUE.find((r) =>
        profile.track.toLowerCase().includes(r.split(" ")[0].toLowerCase())
      ) || COMPANY_ROLES_IN_QUEUE[0]
    );
    setRoleTitle(profile.roleTitle);
    setSkillsRequired(profile.skills.join(", "));
    setShortlistedCandidateId(profile.id);
    const formEl = document.getElementById("company-role-form");
    if (formEl) {
      formEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setStatusMessage(null);

    const stipendNum = Number(monthlyStipend);
    if (!Number.isFinite(stipendNum) || stipendNum < BRAND.minimumStipend) {
      setStatusMessage({
        type: "error",
        text: `Our fair-pay standard requires a minimum stipend of ${BRAND.minimumStipendFormatted} per month.`,
      });
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          contactName,
          email,
          phone,
          roleTrack,
          roleTitle: roleTitle || roleTrack,
          skillsRequired,
          durationMonths,
          monthlyStipend: stipendNum,
          mentorAvailable,
          projectDescription,
          shortlistedCandidateId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: data.error || "Could not submit hiring request.",
          isConfigMissing: data.code === "MONGODB_NOT_CONFIGURED",
        });
      } else {
        setStatusMessage({
          type: "success",
          text: data.message || "Role request submitted!",
        });
        setCompanyName("");
        setContactName("");
        setEmail("");
        setPhone("");
        setRoleTitle("");
        setProjectDescription("");
        setShortlistedCandidateId("");
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error submitting form. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-black">
      <Navbar activeTrack="company" rightBadge="FOR COMPANIES" />

      <main className="flex-1">
        {/* Page 1: Hero + Interactive Queue */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5 pt-2">
              <span className="hb-pill-dark">BROCHURE FOR COMPANIES</span>
              <h1 className="mt-6 text-4xl font-bold leading-[1.06] tracking-[-0.025em] sm:text-5xl lg:text-[52px]">
                Hire the way
                <br />
                you binge:
                <br />
                one more, then
                <br />
                one more.
              </h1>
              <div className="mt-6 h-[3px] w-20 bg-black" />
              <p className="mt-5 text-base leading-relaxed text-neutral-800 sm:text-lg">
                Pre-vetted tech interns from India’s top talent pool. Talent that AI can’t
                replace, and talent that uses AI to go further.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#company-role-form" className="hb-btn-primary">
                  <span>Request Talent</span>
                  <span aria-hidden="true">▶</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleShortlistFromQueue(activeProfile)}
                  className="hb-btn-secondary"
                >
                  Shortlist active pick
                </button>
                <Link href="/portal" className="hb-btn-secondary">
                  Company Portal →
                </Link>
              </div>
            </div>

            {/* Right Column: YOUR QUEUE */}
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.07em]">YOUR QUEUE</p>
                <span className="text-xs text-neutral-600">
                  Click any profile to press play
                </span>
              </div>

              <div className="mt-3 space-y-3">
                {displayedQueue.map((item, idx) => {
                  const isActive = activeProfile.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`w-full rounded-[16px] border-[1.75px] border-black p-3.5 text-left transition-all sm:p-4 ${
                        isActive
                          ? "bg-[#F2F2F2] shadow-[4px_4px_0_0_#000000]"
                          : "bg-white hover:bg-[#F2F2F2]/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-black bg-[#F2F2F2]">
                            <PersonOutlineIcon className="h-8 w-8" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-base font-bold sm:text-lg">
                                {item.roleTitle}
                              </h2>
                              {item.source === "community" ? (
                                <span className="rounded-full border border-black px-2 py-0.5 text-[10px] font-bold uppercase">
                                  NEW IN QUEUE
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-0.5 text-xs text-neutral-700 sm:text-sm">
                              {item.skillsLine}
                            </p>
                            {idx === 0 || isActive ? (
                              <span className="mt-2 inline-block rounded-full bg-black px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-white">
                                {isActive ? "PLAYING PREVIEW" : "UP NEXT"}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <PlayCircleIcon className="h-10 w-10 shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Queue Spotlight Drawer */}
              <div className="mt-4 rounded-[16px] border-[1.75px] border-black bg-black p-5 text-white">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-300">
                      NOW PLAYING · {activeProfile.candidateLabel} · {activeProfile.campusBadge}
                    </p>
                    <h3 className="mt-1 text-xl font-bold">{activeProfile.roleTitle}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleShortlistFromQueue(activeProfile)}
                    className="rounded-full border border-white bg-white px-4 py-1.5 text-xs font-bold text-black transition-colors hover:bg-neutral-200"
                  >
                    Request this profile ▶
                  </button>
                </div>
                <p className="mt-3 text-sm text-neutral-200">
                  <span className="font-bold text-white">Proven work:</span>{" "}
                  {activeProfile.projectHighlight}
                </p>
                <p className="mt-1.5 text-sm text-neutral-200">
                  <span className="font-bold text-white">AI leverage:</span>{" "}
                  {activeProfile.aiLeverage}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {activeProfile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-white/40 px-2.5 py-0.5 text-[11px]"
                    >
                      {skill}
                    </span>
                  ))}
                  <span className="rounded-full border border-white/40 px-2.5 py-0.5 text-[11px] text-neutral-300">
                    {activeProfile.availability}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <EpisodeProgressBar
                  total={8}
                  filled={5 + (selectedIdx % 4)}
                  label={`Episode ${5 + (selectedIdx % 4)} of 8. Press play on the next one.`}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Page 2: Episode 01 · The Problem */}
        <section className="border-t-[1.75px] border-black py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <span className="hb-pill-dark">EPISODE 01 · THE PROBLEM</span>
              <span className="text-xs font-bold text-neutral-600">02 / 05</span>
            </div>

            <div className="mt-5 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h2 className="text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
                  Hiring interns shouldn’t feel
                  <br />
                  like a series with no ending.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-neutral-800">
                  You post a role. Hundreds of resumes arrive. Most look the same. Half the
                  replies go silent. By the time you shortlist, the semester has moved on.
                </p>
                <ul className="mt-6 space-y-3 text-sm sm:text-base">
                  {[
                    "Too many applications, too little signal",
                    "Skills listed on paper, not proven by work",
                    "Weeks lost to sourcing and screening",
                    "Interns who haven’t learned to work with AI",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckBadgeIcon className="mt-0.5 h-5 w-5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-6">
                <div className="hb-card p-6 sm:p-8">
                  <FilterFunnelGraphic />
                </div>
              </div>
            </div>

            <div className="mt-10 hb-card-muted px-6 py-6 sm:px-8">
              <p className="text-lg font-bold sm:text-xl">
                What if hiring interns felt like your favourite show?
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-800 sm:text-base">
                Open the queue, press play on a profile, and line up the next one. Fast, easy,
                and you always know what’s coming next.
              </p>
            </div>
          </div>
        </section>

        {/* Page 3: Episode 02 · How It Works */}
        <section className="border-t-[1.75px] border-black py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <span className="hb-pill-dark">EPISODE 02 · HOW IT WORKS</span>
              <span className="text-xs font-bold text-neutral-600">03 / 05</span>
            </div>

            <h2 className="mt-5 text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
              Four steps. Zero scrolling
              <br />
              through resumes.
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  num: "01",
                  icon: <ChecklistDocIcon className="h-14 w-14" />,
                  title: "Tell us the role",
                  desc: "Share the skills, duration and stipend. Takes minutes, not meetings.",
                },
                {
                  num: "02",
                  icon: <QueueStackIcon className="h-14 w-14" />,
                  title: "Browse the queue",
                  desc: "See vetted tech talent from our talent pool, matched to your role.",
                },
                {
                  num: "03",
                  icon: <InterviewPairIcon className="h-14 w-14" />,
                  title: "Interview your picks",
                  desc: "Talk to the profiles you like. No agency back-and-forth.",
                },
                {
                  num: "04",
                  icon: <PlayCircleIcon className="h-14 w-14" />,
                  title: "Press play",
                  desc: "Your intern starts. Need another? Add one more, then one more.",
                },
              ].map((step) => (
                <div key={step.num} className="hb-card flex flex-col p-5">
                  <div className="flex items-center justify-between">
                    <StepNumberCircle num={step.num} />
                    {step.num !== "04" ? (
                      <span className="hidden text-lg font-bold lg:inline">→</span>
                    ) : null}
                  </div>
                  <div className="my-5 flex justify-center">{step.icon}</div>
                  <h3 className="text-lg font-bold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-800">{step.desc}</p>
                </div>
              ))}
            </div>

            <p className="mt-7 text-sm italic text-neutral-800 sm:text-base">
              From request to first interview, you spend your time on people, not paperwork.
            </p>
            <div className="mt-4">
              <EpisodeProgressBar total={12} filled={5} />
            </div>
          </div>
        </section>

        {/* Page 4: Episode 03 · The Talent */}
        <section className="border-t-[1.75px] border-black py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <span className="hb-pill-dark">EPISODE 03 · THE TALENT</span>
              <span className="text-xs font-bold text-neutral-600">04 / 05</span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h2 className="text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
                  Tech talent AI can’t replace.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-neutral-800">
                  Every hirebinge intern is a pre-vetted tech intern from India’s top talent pool.
                  They build, ship and think. They also use AI as a lever, so they deliver more
                  from day one.
                </p>

                <p className="mt-8 text-xs font-bold uppercase tracking-[0.07em]">
                  ROLES IN THE QUEUE (CLICK TO SELECT ROLE)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {COMPANY_ROLES_IN_QUEUE.map((role) => {
                    const active = roleTrack === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          setRoleTrack(role);
                          setSelectedRoleFilter(role);
                        }}
                        className={`rounded-full border-[1.5px] border-black px-3.5 py-1.5 text-xs font-bold transition-colors ${
                          active
                            ? "bg-black text-white"
                            : "bg-white text-black hover:bg-[#F2F2F2]"
                        }`}
                      >
                        {role}
                      </button>
                    );
                  })}
                  {selectedRoleFilter !== "All" ? (
                    <button
                      type="button"
                      onClick={() => setSelectedRoleFilter("All")}
                      className="text-xs font-bold underline underline-offset-4 px-2"
                    >
                      Show all in queue
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="hb-card flex items-start gap-5 p-5">
                  <CodeLaptopIcon className="h-14 w-14 shrink-0" />
                  <div>
                    <h3 className="text-lg font-bold">Builders, not just learners</h3>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-800">
                      Projects, hackathons and real work you can actually see.
                    </p>
                  </div>
                </div>

                <div className="hb-card-muted flex items-start gap-5 p-5">
                  <AiChipIcon className="h-14 w-14 shrink-0" />
                  <div>
                    <h3 className="text-lg font-bold">AI-leveraged</h3>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-800">
                      Comfortable using AI tools to move faster and think bigger.
                    </p>
                  </div>
                </div>

                <div className="hb-card flex items-start gap-5 p-5">
                  <CheckBadgeIcon className="h-14 w-14 shrink-0 p-1" />
                  <div>
                    <h3 className="text-lg font-bold">Hungry &amp; vetted</h3>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-800">
                      Reviewed before they reach you, so you meet people who show up.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Fair-pay standard bar */}
            <div className="mt-10 flex flex-wrap items-center gap-5 rounded-[18px] bg-black px-6 py-5 text-white sm:px-8">
              <RupeeCoinIcon className="h-12 w-12 shrink-0" />
              <div>
                <p className="text-lg font-bold sm:text-xl">
                  Our fair-pay standard: minimum {BRAND.minimumStipendFormatted} per month.
                </p>
                <p className="mt-0.5 text-sm text-neutral-200">
                  Paid internships get committed interns. That’s the one thing we ask every
                  company to match.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Page 5: Finale · Let's Start + Company Hiring Request Form */}
        <section id="company-role-form" className="border-t-[1.75px] border-black py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <span className="hb-pill-dark">FINALE · LET’S START</span>
              <span className="text-xs font-bold text-neutral-600">05 / 05</span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-8">
                <div>
                  <h2 className="text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
                    One more intern.
                    <br />
                    Then one more.
                  </h2>

                  <div className="mt-6">
                    <p className="text-xs font-bold uppercase tracking-[0.07em]">
                      What we need from you
                    </p>
                    <ul className="mt-3 space-y-2.5 text-sm sm:text-base">
                      {[
                        "A paid internship, minimum ₹10,000 per month",
                        "A real project and someone to guide them",
                        "A clear role description and duration",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <CheckBadgeIcon className="mt-0.5 h-5 w-5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6">
                    <p className="text-xs font-bold uppercase tracking-[0.07em]">What you get</p>
                    <ul className="mt-3 space-y-2.5 text-sm sm:text-base">
                      {[
                        "Vetted tech interns, ready to shortlist",
                        "No sourcing, no resume piles",
                        "A growing talent pool to hire from, again and again",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <CheckBadgeIcon className="mt-0.5 h-5 w-5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Contact Card */}
                <div className="hb-card p-6">
                  <div className="flex flex-col items-center text-center">
                    <PlayCircleIcon className="h-16 w-16" />
                    <p className="mt-3 text-xl font-bold">Press play on your next hire.</p>
                  </div>
                  <div className="my-5 h-[1.5px] w-full bg-black" />
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-xs font-bold">Contact</p>
                      <p>
                        {BRAND.contact.name}, {BRAND.contact.role}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold">Phone / WhatsApp</p>
                      <a
                        href={BRAND.contact.whatsappHref}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-4"
                      >
                        {BRAND.contact.phone}
                      </a>
                    </div>
                    <div>
                      <p className="text-xs font-bold">Email</p>
                      <a
                        href={`mailto:${BRAND.contact.email}`}
                        className="underline underline-offset-4"
                      >
                        {BRAND.contact.email}
                      </a>
                    </div>
                    <div>
                      <p className="text-xs font-bold">Website</p>
                      <p>{BRAND.contact.website}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Company Role Request Form (MongoDB) */}
              <div className="lg:col-span-7">
                <form onSubmit={handleSubmit} className="hb-card-muted p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.07em]">
                        STEP 01 · TELL US THE ROLE
                      </p>
                      <h3 className="mt-1 text-2xl font-bold">
                        Request your vetted shortlist
                      </h3>
                    </div>
                    <span className="hb-pill-dark">MIN ₹10,000 / MO</span>
                  </div>

                  {shortlistedCandidateId ? (
                    <div className="mt-4 flex items-center justify-between rounded-[12px] border border-black bg-white px-4 py-2.5 text-xs">
                      <span>
                        Shortlisting priority queue profile:{" "}
                        <span className="font-bold">{roleTitle || shortlistedCandidateId}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShortlistedCandidateId("")}
                        className="font-bold underline"
                      >
                        Clear
                      </button>
                    </div>
                  ) : null}

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="companyName" className="hb-label">
                        Company Name *
                      </label>
                      <input
                        id="companyName"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Acme Labs"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="companyContact" className="hb-label">
                        Your Name *
                      </label>
                      <input
                        id="companyContact"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Founder / Hiring Lead"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="companyEmail" className="hb-label">
                        Work Email *
                      </label>
                      <input
                        id="companyEmail"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="hiring@company.com"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="companyPhone" className="hb-label">
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="companyPhone"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="roleTrack" className="hb-label">
                        Role Track *
                      </label>
                      <select
                        id="roleTrack"
                        value={roleTrack}
                        onChange={(e) => setRoleTrack(e.target.value)}
                        className="hb-input"
                      >
                        {COMPANY_ROLES_IN_QUEUE.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="roleTitle" className="hb-label">
                        Specific Role Title
                      </label>
                      <input
                        id="roleTitle"
                        value={roleTitle}
                        onChange={(e) => setRoleTitle(e.target.value)}
                        placeholder="e.g. Full-stack Intern"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="durationMonths" className="hb-label">
                        Internship Duration *
                      </label>
                      <select
                        id="durationMonths"
                        value={durationMonths}
                        onChange={(e) => setDurationMonths(e.target.value)}
                        className="hb-input"
                      >
                        <option value="2 months">2 months</option>
                        <option value="3 months">3 months</option>
                        <option value="4–6 months">4–6 months</option>
                        <option value="6 months (PPO possible)">
                          6 months (PPO possible)
                        </option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="monthlyStipend" className="hb-label">
                        Monthly Stipend (₹) — Min 10,000 *
                      </label>
                      <input
                        id="monthlyStipend"
                        type="number"
                        min={10000}
                        step={1000}
                        required
                        value={monthlyStipend}
                        onChange={(e) => setMonthlyStipend(e.target.value)}
                        className="hb-input"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label htmlFor="skillsRequired" className="hb-label">
                      Key Skills Needed *
                    </label>
                    <input
                      id="skillsRequired"
                      required
                      value={skillsRequired}
                      onChange={(e) => setSkillsRequired(e.target.value)}
                      placeholder="React, Next.js, Python, Figma, SQL..."
                      className="hb-input"
                    />
                  </div>

                  <div className="mt-4">
                    <label htmlFor="projectDescription" className="hb-label">
                      Real Project &amp; Role Description *
                    </label>
                    <textarea
                      id="projectDescription"
                      rows={3}
                      required
                      value={projectDescription}
                      onChange={(e) => setProjectDescription(e.target.value)}
                      placeholder="Describe what the intern will build, team setup, and remote/hybrid location..."
                      className="hb-input"
                    />
                  </div>

                  <label className="mt-4 flex items-center gap-2.5 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={mentorAvailable}
                      onChange={(e) => setMentorAvailable(e.target.checked)}
                      className="h-4 w-4 accent-black"
                    />
                    <span>
                      Confirmed: we have a real project and someone on our team to guide the intern.
                    </span>
                  </label>

                  {statusMessage ? (
                    <div
                      className={`mt-4 rounded-[12px] border-[1.5px] border-black p-4 text-sm ${
                        statusMessage.type === "success"
                          ? "bg-black text-white"
                          : "bg-white text-black"
                      }`}
                    >
                      <p className="font-bold">{statusMessage.text}</p>
                      {statusMessage.type === "success" ? (
                        <p className="mt-2 text-xs text-neutral-200">
                          Already assigned Company Portal credentials?{" "}
                          <Link
                            href="/portal"
                            className="font-bold text-white underline underline-offset-2"
                          >
                            Track requirement &amp; shortlisted candidates in /portal →
                          </Link>
                        </p>
                      ) : null}
                      {statusMessage.isConfigMissing ? (
                        <p className="mt-1 text-xs text-neutral-700">
                          Developer note: paste your MongoDB connection URL into{" "}
                          <code className="font-bold">.env</code> under{" "}
                          <code className="font-bold">MONGODB_URI</code> and restart the server.
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                    <span className="text-xs text-neutral-700">
                      Takes minutes, not meetings.
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="hb-btn-primary w-full sm:w-auto"
                    >
                      <span>{submitting ? "Sending Request..." : "Send Company Request"}</span>
                      <span aria-hidden="true">▶</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>

            <div className="mt-10">
              <EpisodeProgressBar total={12} filled={12} />
            </div>
          </div>
        </section>
      </main>

      <Footer pageIndicator="05 / 05 · FOR COMPANIES" />
    </div>
  );
}
