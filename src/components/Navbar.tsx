"use client";

import React from "react";
import Link from "next/link";
import { UserPreference } from "@/lib/hirebinge-data";
import { HirebingeLogo } from "@/components/BrandIcons";

interface NavbarProps {
  activeTrack?: UserPreference | "portal" | "admin";
  rightBadge?: string;
}

export function Navbar({ activeTrack, rightBadge }: NavbarProps) {
  const navItems: { id: UserPreference | "portal"; label: string; href: string }[] = [
    { id: "individual", label: "Candidate Request", href: "/individual#talent-form" },
    { id: "company", label: "Company Request", href: "/company#company-role-form" },
    { id: "portal", label: "Portal", href: "/portal" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b-[1.75px] border-black bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <Link href="/" className="focus:outline-none">
          <HirebingeLogo size="md" />
        </Link>

        <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {navItems.map((item) => {
            const isActive = activeTrack === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`rounded-full border-[1.5px] border-black px-3.5 py-1.5 text-xs font-bold transition-colors sm:px-4 sm:text-sm ${
                  isActive
                    ? "bg-black text-white"
                    : "bg-white text-black hover:bg-[#F2F2F2]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {rightBadge ? (
            <span className="hidden text-xs font-bold uppercase tracking-[0.07em] text-black md:inline">
              {rightBadge}
            </span>
          ) : null}
          <Link
            href="/admin"
            className={`rounded-full border-[1.5px] border-black px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
              activeTrack === "admin"
                ? "bg-black text-white"
                : "bg-white text-black hover:bg-[#F2F2F2]"
            }`}
          >
            Admin
          </Link>
        </div>
      </div>
    </header>
  );
}
