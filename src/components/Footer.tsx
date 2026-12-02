import React from "react";
import Link from "next/link";
import { BRAND } from "@/lib/hirebinge-data";
import { HirebingeLogo } from "@/components/BrandIcons";

export function Footer({ pageIndicator }: { pageIndicator?: string }) {
  return (
    <footer className="border-t-[1.75px] border-black bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <HirebingeLogo size="sm" />
            <p className="mt-3 text-sm italic text-neutral-800">{BRAND.tagline}</p>
            <p className="mt-2 text-xs text-neutral-600">
              Our fair-pay standard: every internship pays at least{" "}
              <span className="font-bold text-black">{BRAND.minimumStipendFormatted}</span> per month.
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.07em] text-black">
              TRACKS
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/individual#talent-form" className="hover:underline underline-offset-4">
                  Candidate Request — Apply for internships
                </Link>
              </li>
              <li>
                <Link href="/company#company-role-form" className="hover:underline underline-offset-4">
                  Company Request — Request pre-vetted talent
                </Link>
              </li>
              <li>
                <Link href="/apply" className="hover:underline underline-offset-4">
                  Direct Apply ({BRAND.contact.applyPath})
                </Link>
              </li>
              <li>
                <Link href="/portal" className="hover:underline underline-offset-4">
                  Credential Portal (/portal)
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:underline underline-offset-4">
                  Admin Console (/admin)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.07em] text-black">
              CONTACT
            </p>
            <div className="mt-3 space-y-1.5 text-sm">
              <p className="font-bold">
                {BRAND.contact.name}, {BRAND.contact.role}
              </p>
              <p>
                Phone / WhatsApp:{" "}
                <a
                  href={BRAND.contact.whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline underline-offset-4"
                >
                  {BRAND.contact.phone}
                </a>
              </p>
              <p>
                Email:{" "}
                <a
                  href={`mailto:${BRAND.contact.email}`}
                  className="font-bold underline underline-offset-4"
                >
                  {BRAND.contact.email}
                </a>
              </p>
              <p className="text-neutral-700">Website: {BRAND.contact.website}</p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-black/20 pt-4 text-xs">
          <span className="italic text-neutral-700">{BRAND.tagline}</span>
          <span className="font-bold text-black">{pageIndicator || "hirebinge.in"}</span>
        </div>
      </div>
    </footer>
  );
}
