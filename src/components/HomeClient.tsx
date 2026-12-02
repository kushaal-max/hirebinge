"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BRAND, PREFERENCE_TRACKS, UserPreference } from "@/lib/hirebinge-data";
import {
  CheckBadgeIcon,
  PersonOutlineIcon,
  PlayCircleIcon,
  QueueStackIcon,
  RupeeCoinIcon,
} from "@/components/BrandIcons";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PreferencePopup } from "@/components/PreferencePopup";

export function HomeClient() {
  const [popupOpen, setPopupOpen] = useState(true);

  const renderIcon = (id: UserPreference) => {
    if (id === "individual") return <PersonOutlineIcon className="h-12 w-12" />;
    return <QueueStackIcon className="h-12 w-12" />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-black">
      <Navbar />

      <PreferencePopup
        isOpen={popupOpen}
        onClose={() => setPopupOpen(false)}
        allowDismiss
      />

      <main className="flex-1">
        {/* Hero Overview */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="hb-pill-dark">THE TALENT COMMUNITY · INDIA</span>
            <button
              type="button"
              onClick={() => setPopupOpen(true)}
              className="hb-btn-secondary py-2 px-4 text-xs"
            >
              Open Preference Pop-Up
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="text-4xl font-bold leading-[1.06] tracking-[-0.025em] sm:text-5xl lg:text-[54px]">
                Hire the way
                <br />
                you binge:
                <br />
                one more, then
                <br />
                one more.
              </h1>
              <div className="mt-6 h-[3px] w-20 bg-black" />
              <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-800 sm:text-lg">
                Pre-vetted tech interns from India’s top talent pool. Talent that AI can’t
                replace, and talent that uses AI to go further — all paid at least{" "}
                <span className="font-bold text-black">
                  {BRAND.minimumStipendFormatted} a month
                </span>
                .
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/individual#talent-form" className="hb-btn-primary">
                  <span>Request Internship (Candidate)</span>
                  <span aria-hidden="true">▶</span>
                </Link>
                <Link href="/company#company-role-form" className="hb-btn-secondary">
                  <span>Request Talent (Company)</span>
                  <span aria-hidden="true">▶</span>
                </Link>
                <Link href="/portal" className="hb-btn-secondary">
                  Login to Portal →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="hb-card-muted p-6 sm:p-7">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
                      FAIR-PAY STANDARD
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      Minimum {BRAND.minimumStipendFormatted}/month
                    </p>
                  </div>
                  <RupeeCoinIcon className="h-14 w-14 shrink-0" />
                </div>
                <p className="mt-4 text-sm leading-relaxed text-neutral-800">
                  Every internship placed through hirebinge pays at least ₹10,000 per month. Zero
                  fees for candidates.
                </p>
                <div className="mt-6 flex items-center gap-3 border-t border-black/15 pt-4">
                  <PlayCircleIcon className="h-10 w-10 shrink-0" />
                  <p className="text-xs leading-snug text-neutral-700">
                    Choose <span className="font-bold text-black">Candidate</span> to submit your
                    request or <span className="font-bold text-black">Company</span> to request
                    pre-vetted talent.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Two Simple Tracks Section */}
        <section className="border-t-[1.75px] border-black bg-[#F2F2F2]/60 py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div>
              <span className="hb-pill-dark">GET STARTED</span>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.02em]">
                Simple 2-way hiring: Candidates &amp; Companies.
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {PREFERENCE_TRACKS.map((track, idx) => (
                <Link
                  key={track.id}
                  href={track.route}
                  className={`group flex flex-col justify-between rounded-[18px] border-[1.75px] border-black p-6 transition-all hover:-translate-y-1 hover:shadow-[5px_5px_0_0_#000000] ${
                    idx === 1 ? "bg-[#F2F2F2]" : "bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="inline-flex h-14 w-14 items-center justify-center rounded-[14px] border-[1.5px] border-black bg-white">
                        {renderIcon(track.id)}
                      </div>
                      <PlayCircleIcon className="h-9 w-9 transition-transform group-hover:scale-105" />
                    </div>
                    <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.07em] text-neutral-600">
                      {track.eyebrow}
                    </p>
                    <h3 className="mt-1 text-2xl font-bold">{track.label}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-800">
                      {track.description}
                    </p>
                    <ul className="mt-4 space-y-2 border-t border-black/15 pt-4">
                      {track.highlights.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2 text-xs">
                          <CheckBadgeIcon className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex items-center justify-between rounded-full border-[1.5px] border-black bg-black px-4 py-2.5 text-xs font-bold text-white">
                    <span>{track.cta}</span>
                    <span aria-hidden="true">▶</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer pageIndicator="00 / OVERVIEW" />
    </div>
  );
}
