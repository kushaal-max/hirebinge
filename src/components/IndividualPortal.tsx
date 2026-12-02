"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BRAND, WHO_SHOULD_APPLY } from "@/lib/hirebinge-data";
import {
  AiChipIcon,
  CheckBadgeIcon,
  CodeLaptopIcon,
  CommunityClusterIcon,
  EpisodeProgressBar,
  FormDocIcon,
  PersonOutlineIcon,
  PlayCircleIcon,
  RupeeCoinIcon,
  SpotlightGraphic,
  StepNumberCircle,
} from "@/components/BrandIcons";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export function IndividualPortal() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [track, setTrack] = useState<string>(WHO_SHOULD_APPLY[0]);
  const [college, setCollege] = useState("");
  const [clubName, setClubName] = useState("");
  const [graduationYear, setGraduationYear] = useState("2027");
  const [skills, setSkills] = useState("React, TypeScript, Next.js");
  const [projectUrl, setProjectUrl] = useState("");
  const [projectSummary, setProjectSummary] = useState("");
  const [aiTools, setAiTools] = useState("");
  const [availability, setAvailability] = useState("Immediate · 3–6 months");
  const [showInQueue, setShowInQueue] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
    isConfigMissing?: boolean;
  } | null>(null);

  const parsedSkills = skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);

  const submitApplication = async (mode: "pre_save" | "submit") => {
    setSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/individual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          fullName,
          email,
          phone,
          track,
          college,
          clubName,
          graduationYear,
          skills: parsedSkills,
          projectUrl,
          projectSummary,
          aiTools,
          availability,
          showInQueue,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: data.error || "Could not submit your application.",
          isConfigMissing: data.code === "MONGODB_NOT_CONFIGURED",
        });
      } else {
        setStatusMessage({
          type: "success",
          text: data.message || "Application saved!",
        });
        if (mode === "submit") {
          setFullName("");
          setEmail("");
          setPhone("");
          setProjectUrl("");
          setProjectSummary("");
          setAiTools("");
        }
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

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await submitApplication("submit");
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-black">
      <Navbar activeTrack="individual" rightBadge="FOR INDIVIDUALS" />

      <main className="flex-1">
        {/* Hero + Live Queue Card Preview */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="hb-pill-dark">FOR INDIVIDUALS · TALENT COMMUNITY</span>
              <h1 className="mt-6 text-4xl font-bold leading-[1.06] tracking-[-0.025em] sm:text-5xl lg:text-[52px]">
                Submit your talent.
                <br />
                Press play.
              </h1>
              <div className="mt-6 h-[3px] w-20 bg-black" />
              <p className="mt-5 max-w-lg text-base leading-relaxed text-neutral-800 sm:text-lg">
                Show real projects you’ve built and how you wield AI. Get matched to paid tech
                internships starting at{" "}
                <span className="font-bold text-black">
                  {BRAND.minimumStipendFormatted} a month
                </span>{" "}
                — zero fees for members.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#talent-form" className="hb-btn-primary">
                  <span>Send Application Request</span>
                  <span aria-hidden="true">▶</span>
                </a>
                <a href="#what-we-back" className="hb-btn-secondary">
                  How it works
                </a>
              </div>
            </div>

            {/* Right: Live Profile Queue Card Preview */}
            <div className="lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-[0.07em]">
                LIVE PREVIEW · YOUR PROFILE IN THE QUEUE
              </p>
              <div className="mt-3 hb-card p-5 shadow-[5px_5px_0_0_#000000] sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-black bg-[#F2F2F2]">
                      <PersonOutlineIcon className="h-9 w-9" />
                    </div>
                    <div>
                      <span className="hb-pill-dark">UP NEXT</span>
                      <h2 className="mt-2 text-xl font-bold">
                        {fullName.trim() || "Your Name"} — {track}
                      </h2>
                      <p className="text-xs text-neutral-700">
                        {[clubName.trim(), college.trim()].filter(Boolean).join(" · ") ||
                          "India’s Curated Tech Talent Community"}
                      </p>
                    </div>
                  </div>
                  <PlayCircleIcon className="h-11 w-11 shrink-0" />
                </div>

                <div className="mt-5 border-t border-black/15 pt-4 text-sm">
                  <p>
                    <span className="font-bold">Real work:</span>{" "}
                    <span className="text-neutral-800">
                      {projectSummary.trim() ||
                        "Share the apps, designs, models, or systems you built and shipped."}
                    </span>
                  </p>
                  <p className="mt-2">
                    <span className="font-bold">AI workflow:</span>{" "}
                    <span className="text-neutral-800">
                      {aiTools.trim() ||
                        "Tell companies how you use AI tools to build faster and ship more."}
                    </span>
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(parsedSkills.length > 0 ? parsedSkills : ["Skills", "Projects", "AI"]).map(
                    (skill) => (
                      <span
                        key={skill}
                        className="rounded-full border-[1.25px] border-black bg-[#F2F2F2] px-3 py-1 text-xs font-bold"
                      >
                        {skill}
                      </span>
                    )
                  )}
                </div>
              </div>
              <div className="mt-4">
                <EpisodeProgressBar
                  total={8}
                  filled={6}
                  label="Companies browse the queue and press play directly on your profile."
                />
              </div>
            </div>
          </div>
        </section>

        {/* Episode 01 · What We Back */}
        <section id="what-we-back" className="border-t-[1.75px] border-black py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <span className="hb-pill-dark">EPISODE 01 · THE TWO KINDS OF TALENT WE BACK</span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
              Anyone can generate code now.
              <br />
              Companies hire builders who think.
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="hb-card p-6">
                  <CodeLaptopIcon className="h-12 w-12" />
                  <h3 className="mt-4 text-lg font-bold">Talent AI can’t replace</h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-800">
                    Problem-solvers, builders and communicators with real projects behind them.
                  </p>
                </div>
                <div className="hb-card-muted p-6">
                  <AiChipIcon className="h-12 w-12" />
                  <h3 className="mt-4 text-lg font-bold">Talent that wields AI</h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-800">
                    People who use AI tools to learn faster and ship more than anyone else.
                  </p>
                </div>
              </div>
              <div className="lg:col-span-5">
                <SpotlightGraphic />
              </div>
            </div>

            <div className="mt-10 rounded-[18px] bg-black px-6 py-5 text-white sm:px-8">
              <p className="text-lg font-bold">
                Great talent shouldn’t have to wait to be discovered.
              </p>
              <p className="mt-1 text-sm text-neutral-200">
                Every internship we place pays at least {BRAND.minimumStipendFormatted} per month.
                No fees for members — ever.
              </p>
            </div>
          </div>
        </section>

        {/* Episode 02 · How It Works */}
        <section className="border-t-[1.75px] border-black py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <span className="hb-pill-dark">EPISODE 02 · HOW IT WORKS</span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
              From your projects to a paid internship.
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  num: "01",
                  icon: <FormDocIcon className="h-14 w-14" />,
                  title: "Submit one form",
                  desc: "Share your skills, real work, and how you use AI tools.",
                },
                {
                  num: "02",
                  icon: <CheckBadgeIcon className="h-14 w-14 p-1" />,
                  title: "Get vetted",
                  desc: "We review your actual projects — not buzzwords on a PDF.",
                },
                {
                  num: "03",
                  icon: <CommunityClusterIcon className="h-14 w-14" />,
                  title: "Join the queue",
                  desc: "Your profile enters our curated tech talent community.",
                },
                {
                  num: "04",
                  icon: <RupeeCoinIcon className="h-14 w-14" />,
                  title: "Land paid work",
                  desc: "Interview directly with startups & teams paying ₹10,000+/month.",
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
          </div>
        </section>

        {/* Finale · Talent Form (MongoDB) */}
        <section id="talent-form" className="border-t-[1.75px] border-black py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <span className="hb-pill-dark">FINALE · APPLY ({BRAND.contact.applyPath})</span>

            <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-6">
                <div>
                  <h2 className="text-3xl font-bold tracking-[-0.02em]">
                    Put yourself in the queue.
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-800">
                    Whether you’re part of a college tech club or building independently, submit
                    your work below.
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.07em]">
                    WHO SHOULD APPLY
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {WHO_SHOULD_APPLY.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setTrack(item)}
                        className={`rounded-full border-[1.5px] border-black px-3.5 py-1.5 text-xs font-bold transition-colors ${
                          track === item
                            ? "bg-black text-white"
                            : "bg-white text-black hover:bg-[#F2F2F2]"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hb-card p-5 space-y-3 text-sm">
                  <p className="font-bold">The hirebinge promise</p>
                  <ul className="space-y-2 text-xs">
                    {[
                      "Minimum ₹10,000/month paid internships",
                      "Real work with real tech companies",
                      "Zero fees for members",
                    ].map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2">
                        <CheckBadgeIcon className="mt-0.5 h-4 w-4" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="border-t border-black/15 pt-3 text-xs">
                    Questions? Reach{" "}
                    <span className="font-bold">{BRAND.contact.name}</span> on{" "}
                    <a
                      href={BRAND.contact.whatsappHref}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold underline"
                    >
                      {BRAND.contact.phone}
                    </a>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8">
                <form onSubmit={handleSubmit} className="hb-card-muted p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-4">
                    <h3 className="text-2xl font-bold">Talent Community Application</h3>
                    <span className="hb-pill-dark">FREE FOR MEMBERS</span>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="fullName" className="hb-label">
                        Full Name *
                      </label>
                      <input
                        id="fullName"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="indEmail" className="hb-label">
                        Email *
                      </label>
                      <input
                        id="indEmail"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="indPhone" className="hb-label">
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="indPhone"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="indTrack" className="hb-label">
                        Primary Track *
                      </label>
                      <select
                        id="indTrack"
                        value={track}
                        onChange={(e) => setTrack(e.target.value)}
                        className="hb-input"
                      >
                        {WHO_SHOULD_APPLY.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="indCollege" className="hb-label">
                        College / University
                      </label>
                      <input
                        id="indCollege"
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="Optional if independent"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="indClub" className="hb-label">
                        Tech Club (If any)
                      </label>
                      <input
                        id="indClub"
                        value={clubName}
                        onChange={(e) => setClubName(e.target.value)}
                        placeholder="e.g. GDG / ACM / AI Club"
                        className="hb-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="gradYear" className="hb-label">
                        Graduation Year
                      </label>
                      <select
                        id="gradYear"
                        value={graduationYear}
                        onChange={(e) => setGraduationYear(e.target.value)}
                        className="hb-input"
                      >
                        <option value="2025">2025 / Graduated</option>
                        <option value="2026">2026</option>
                        <option value="2027">2027</option>
                        <option value="2028">2028</option>
                        <option value="2029">2029</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="availability" className="hb-label">
                        Availability
                      </label>
                      <select
                        id="availability"
                        value={availability}
                        onChange={(e) => setAvailability(e.target.value)}
                        className="hb-input"
                      >
                        <option value="Immediate · 3–6 months">Immediate · 3–6 months</option>
                        <option value="Within 2 weeks · 3 months">
                          Within 2 weeks · 3 months
                        </option>
                        <option value="Next month · 3–6 months">Next month · 3–6 months</option>
                        <option value="Summer / Semester break">Summer / Semester break</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label htmlFor="indSkills" className="hb-label">
                      Core Skills (Comma separated) *
                    </label>
                    <input
                      id="indSkills"
                      required
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      placeholder="React, Next.js, Python, Figma, SQL..."
                      className="hb-input"
                    />
                  </div>

                  <div className="mt-4">
                    <label htmlFor="projectUrl" className="hb-label">
                      GitHub / Portfolio / Live Project URL
                    </label>
                    <input
                      id="projectUrl"
                      value={projectUrl}
                      onChange={(e) => setProjectUrl(e.target.value)}
                      placeholder="https://github.com/yourhandle or portfolio link"
                      className="hb-input"
                    />
                  </div>

                  <div className="mt-4">
                    <label htmlFor="projectSummary" className="hb-label">
                      Best Real Project You’ve Built *
                    </label>
                    <textarea
                      id="projectSummary"
                      rows={3}
                      required
                      value={projectSummary}
                      onChange={(e) => setProjectSummary(e.target.value)}
                      placeholder="Tell us what problem it solved, how you built it, and any real users or hackathon impact..."
                      className="hb-input"
                    />
                  </div>

                  <div className="mt-4">
                    <label htmlFor="aiTools" className="hb-label">
                      How Do You Use AI Tools to Build Faster?
                    </label>
                    <textarea
                      id="aiTools"
                      rows={2}
                      value={aiTools}
                      onChange={(e) => setAiTools(e.target.value)}
                      placeholder="e.g. Cursor, Claude, v0, RAG workflows, automated testing, prompt evaluation..."
                      className="hb-input"
                    />
                  </div>

                  <label className="mt-4 flex items-center gap-2.5 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={showInQueue}
                      onChange={(e) => setShowInQueue(e.target.checked)}
                      className="h-4 w-4 accent-black"
                    />
                    <span>
                      Feature my anonymized profile card (First Name + skills + project) in the
                      company talent queue preview.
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
                    <Link
                      href="/portal"
                      className="text-xs font-bold underline underline-offset-4 hover:text-neutral-700"
                    >
                      Already have portal credentials? Open /portal →
                    </Link>
                    <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => submitApplication("pre_save")}
                        className="hb-btn-secondary flex-1 sm:flex-none"
                      >
                        Pre-Save Draft
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="hb-btn-primary flex-1 sm:flex-none"
                      >
                        <span>{submitting ? "Sending..." : "Send Application Request"}</span>
                        <span aria-hidden="true">▶</span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer pageIndicator="FOR INDIVIDUALS · TALENT COMMUNITY" />
    </div>
  );
}
