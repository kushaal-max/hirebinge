"use client";

import React, { useState } from "react";
import { COMMUNITY_NODE_PROFILES } from "@/lib/hirebinge-data";

export function HirebingeLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const iconSize = size === "lg" ? 36 : size === "sm" ? 26 : 30;
  const textClass =
    size === "lg"
      ? "text-[28px] leading-none tracking-[-0.02em]"
      : size === "sm"
      ? "text-[20px] leading-none tracking-[-0.02em]"
      : "text-[24px] leading-none tracking-[-0.02em]";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="16" cy="16" r="12.5" stroke="#000000" strokeWidth="2.2" fill="#FFFFFF" />
        <circle cx="16" cy="12.2" r="3.4" fill="#000000" />
        <path
          d="M9.8 23.2C10.5 19.3 13 17.6 16 17.6C19 17.6 21.5 19.3 22.2 23.2"
          fill="#000000"
        />
        <path
          d="M25.2 25.2L32.5 32.5"
          stroke="#000000"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>
      <span className={textClass}>
        <span className="font-normal">hire</span>
        <span className="font-bold">binge</span>
      </span>
    </span>
  );
}

export function PlayCircleIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#000000" />
      <path d="M19.5 15.5L33 24L19.5 32.5V15.5Z" fill="#FFFFFF" />
    </svg>
  );
}

export function CheckBadgeIcon({ className = "h-5 w-5 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#000000" />
      <path
        d="M7.5 12.4L10.5 15.4L16.8 9.1"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StepNumberCircle({ num }: { num: string }) {
  return (
    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black text-sm font-bold text-white">
      {num}
    </span>
  );
}

export function RupeeCoinIcon({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <circle cx="28" cy="28" r="24" stroke="#000000" strokeWidth="2.2" fill="#FFFFFF" />
      <text
        x="28"
        y="36"
        textAnchor="middle"
        fill="#000000"
        fontSize="24"
        fontWeight="700"
      >
        ₹
      </text>
    </svg>
  );
}

export function PersonOutlineIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="24" cy="15" r="7" stroke="#000000" strokeWidth="2" />
      <path
        d="M9 39C9 31.2 15.7 26.5 24 26.5C32.3 26.5 39 31.2 39 39H9Z"
        stroke="#000000"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AiChipIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="13" y="13" width="22" height="22" rx="3" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <path
        d="M19 7V13M24 7V13M29 7V13M19 35V41M24 35V41M29 35V41M7 19H13M7 24H13M7 29H13M35 19H41M35 24H41M35 29H41"
        stroke="#000000"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <text x="24" y="28" textAnchor="middle" fill="#000000" fontSize="11" fontWeight="700">
        AI
      </text>
    </svg>
  );
}

export function BuildingPersonIcon({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="8" width="28" height="40" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <rect x="11" y="14" width="4" height="4" stroke="#000000" strokeWidth="1.5" />
      <rect x="18" y="14" width="4" height="4" stroke="#000000" strokeWidth="1.5" />
      <rect x="25" y="14" width="4" height="4" fill="#000000" />
      <rect x="11" y="22" width="4" height="4" stroke="#000000" strokeWidth="1.5" />
      <rect x="18" y="22" width="4" height="4" stroke="#000000" strokeWidth="1.5" />
      <rect x="25" y="22" width="4" height="4" stroke="#000000" strokeWidth="1.5" />
      <rect x="11" y="30" width="4" height="4" fill="#000000" />
      <rect x="18" y="30" width="4" height="4" stroke="#000000" strokeWidth="1.5" />
      <rect x="25" y="30" width="4" height="4" stroke="#000000" strokeWidth="1.5" />
      <rect x="16" y="40" width="8" height="8" fill="#000000" />
      <circle cx="48" cy="28" r="5" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <path
        d="M38 47C38 41 42.3 37.5 48 37.5C53.7 37.5 58 41 58 47H38Z"
        stroke="#000000"
        strokeWidth="2"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function FormDocIcon({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect x="11" y="6" width="34" height="42" rx="4" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <circle cx="20" cy="18" r="4" fill="#000000" />
      <path d="M28 16H38M28 21H34" stroke="#000000" strokeWidth="2" strokeLinecap="round" />
      <path d="M17 30H39M17 36H39M17 42H32" stroke="#000000" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 52H42" stroke="#000000" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function CommunityClusterIcon({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="28" r="7.5" fill="#000000" />
      <path d="M30 24.5L36 28L30 31.5V24.5Z" fill="#FFFFFF" />
      <line x1="25" y1="22" x2="18" y2="17" stroke="#000000" strokeWidth="1.5" strokeDasharray="2 2" />
      <line x1="39" y1="22" x2="46" y2="17" stroke="#000000" strokeWidth="1.5" strokeDasharray="2 2" />
      <line x1="32" y1="20" x2="32" y2="14" stroke="#000000" strokeWidth="1.5" strokeDasharray="2 2" />
      <line x1="26" y1="34" x2="21" y2="41" stroke="#000000" strokeWidth="1.5" strokeDasharray="2 2" />
      <line x1="38" y1="34" x2="43" y2="41" stroke="#000000" strokeWidth="1.5" strokeDasharray="2 2" />
      {/* Mini person icons */}
      {[
        [32, 9],
        [14, 21],
        [50, 21],
        [20, 42],
        [44, 42],
      ].map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy - 2} r="2.6" stroke="#000000" strokeWidth="1.6" fill="#FFFFFF" />
          <path
            d={`M${cx - 4.5} ${cy + 5}C${cx - 4.5} ${cy + 2.2} ${cx - 2.3} ${cy + 1} ${cx} ${cy + 1}C${cx + 2.3} ${cy + 1} ${cx + 4.5} ${cy + 2.2} ${cx + 4.5} ${cy + 5}H${cx - 4.5}Z`}
            stroke="#000000"
            strokeWidth="1.6"
            fill="#FFFFFF"
          />
        </g>
      ))}
    </svg>
  );
}

export function GradCapIcon({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 44" fill="none" className={className} aria-hidden="true">
      <path d="M28 6L6 16L28 26L50 16L28 6Z" fill="#000000" />
      <path d="M15 21V31C15 34.5 20.8 37 28 37C35.2 37 41 34.5 41 31V21" stroke="#000000" strokeWidth="2.4" fill="#FFFFFF" />
      <path d="M46 18V32" stroke="#000000" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="46" cy="34" r="2.2" fill="#000000" />
    </svg>
  );
}

export function ChecklistDocIcon({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect x="11" y="9" width="32" height="38" rx="4" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <path d="M18 19H36M18 27H36M18 35H29" stroke="#000000" strokeWidth="2" strokeLinecap="round" />
      <circle cx="41" cy="43" r="6.5" fill="#000000" />
      <path d="M38.2 43.2L40.2 45.2L44 41.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function QueueStackIcon({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
      <rect x="16" y="21" width="38" height="24" rx="4" stroke="#000000" strokeWidth="1.8" fill="#FFFFFF" />
      <rect x="12" y="16" width="38" height="24" rx="4" stroke="#000000" strokeWidth="1.8" fill="#FFFFFF" />
      <rect x="8" y="11" width="38" height="24" rx="4" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <path d="M23 18.5L32 23L23 27.5V18.5Z" fill="#000000" />
    </svg>
  );
}

export function InterviewPairIcon({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
      <rect x="20" y="7" width="30" height="14" rx="4" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <circle cx="29" cy="14" r="1.5" fill="#000000" />
      <circle cx="35" cy="14" r="1.5" fill="#000000" />
      <circle cx="41" cy="14" r="1.5" fill="#000000" />
      <circle cx="19" cy="31" r="5" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <path d="M9 48C9 41.5 13.3 38.5 19 38.5C24.7 38.5 29 41.5 29 48H9Z" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <circle cx="45" cy="31" r="5" fill="#000000" />
      <path d="M35 48C35 41.5 39.3 38.5 45 38.5C50.7 38.5 55 41.5 55 48H35Z" fill="#000000" />
    </svg>
  );
}

export function CodeLaptopIcon({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" fill="none" className={className} aria-hidden="true">
      <rect x="11" y="7" width="42" height="27" rx="3" stroke="#000000" strokeWidth="2" fill="#FFFFFF" />
      <path d="M6 34H58L55 40H9L6 34Z" stroke="#000000" strokeWidth="2" strokeLinejoin="round" fill="#FFFFFF" />
      <text x="32" y="25" textAnchor="middle" fill="#000000" fontSize="13" fontWeight="700">
        &lt;/&gt;
      </text>
    </svg>
  );
}

export function EpisodeProgressBar({
  total = 12,
  filled = 4,
  label,
}: {
  total?: number;
  filled?: number;
  label?: string;
}) {
  return (
    <div className="w-full">
      <div className="flex w-full items-center gap-1.5 sm:gap-2">
        {Array.from({ length: total }).map((_, idx) => {
          const isFilled = idx < filled;
          return (
            <span
              key={idx}
              className={`h-2.5 flex-1 rounded-full border-[1.25px] border-black transition-colors ${
                isFilled ? "bg-black" : "bg-white"
              }`}
            />
          );
        })}
      </div>
      {label ? (
        <p className="mt-2.5 text-xs text-neutral-600">{label}</p>
      ) : null}
    </div>
  );
}

export function TalentCommunityRing() {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const nodes = [
    { angle: -112, filled: false },
    { angle: -68, filled: false },
    { angle: -22, filled: true },
    { angle: 22, filled: false },
    { angle: 68, filled: true },
    { angle: 112, filled: false },
    { angle: 158, filled: false },
    { angle: -158, filled: true },
  ];

  const activeProfile = COMMUNITY_NODE_PROFILES[activeIndex];

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[340px]">
        <svg viewBox="0 0 340 340" className="w-full h-auto overflow-visible">
          {/* Outer light gray ring */}
          <circle
            cx="170"
            cy="170"
            r="128"
            fill="#F2F2F2"
            stroke="#000000"
            strokeWidth="1.8"
          />
          {/* Inner white circle */}
          <circle
            cx="170"
            cy="170"
            r="82"
            fill="#FFFFFF"
            stroke="#000000"
            strokeWidth="1.8"
          />
          {/* Dashed spokes */}
          {nodes.map((node, i) => {
            const rad = (node.angle * Math.PI) / 180;
            const x1 = 170 + Math.cos(rad) * 44;
            const y1 = 170 + Math.sin(rad) * 44;
            const x2 = 170 + Math.cos(rad) * 128;
            const y2 = 170 + Math.sin(rad) * 128;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#000000"
                strokeWidth={activeIndex === i ? "2" : "1.3"}
                strokeDasharray="4 4"
              />
            );
          })}
          {/* Center Play Button */}
          <circle cx="170" cy="170" r="42" fill="#000000" />
          <path d="M159 152L189 170L159 188V152Z" fill="#FFFFFF" />

          {/* 8 Person Nodes */}
          {nodes.map((node, i) => {
            const rad = (node.angle * Math.PI) / 180;
            const cx = 170 + Math.cos(rad) * 128;
            const cy = 170 + Math.sin(rad) * 128;
            const isSelected = activeIndex === i;
            const personColor = node.filled ? "#000000" : "none";

            return (
              <g
                key={i}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => setActiveIndex(i)}
                className="cursor-pointer"
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 24 : 21}
                  fill="#FFFFFF"
                  stroke="#000000"
                  strokeWidth={isSelected ? "2.6" : "1.8"}
                />
                <circle
                  cx={cx}
                  cy={cy - 4.5}
                  r="4.5"
                  fill={personColor}
                  stroke="#000000"
                  strokeWidth="1.6"
                />
                <path
                  d={`M${cx - 8.5} ${cy + 9.5}C${cx - 8.5} ${cy + 4} ${cx - 4.5} ${cy + 1.5} ${cx} ${cy + 1.5}C${cx + 4.5} ${cy + 1.5} ${cx + 8.5} ${cy + 4} ${cx + 8.5} ${cy + 9.5}H${cx - 8.5}Z`}
                  fill={personColor}
                  stroke="#000000"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
        </svg>
      </div>
      <p className="mt-2 text-xs font-bold uppercase tracking-[0.08em] text-black">
        THE TALENT COMMUNITY
      </p>
      <div className="mt-2.5 rounded-full border-[1.5px] border-black bg-[#F2F2F2] px-4 py-1.5 text-center text-xs">
        <span className="font-bold">{activeProfile.role}:</span>{" "}
        <span className="text-neutral-700">{activeProfile.detail}</span>
      </div>
    </div>
  );
}

export function SpotlightGraphic() {
  return (
    <div className="flex flex-col items-center">
      <div className="hb-card w-full p-5">
        <svg viewBox="0 0 320 190" className="w-full h-auto" aria-hidden="true">
          {/* Light beam cone */}
          <polygon points="160,26 78,158 242,158" fill="#EDEDED" />
          {/* Top play circle */}
          <circle cx="160" cy="26" r="16" fill="#000000" />
          <path d="M155.5 19.5L167 26L155.5 32.5V19.5Z" fill="#FFFFFF" />
          {/* Spotlighted talent silhouette */}
          <circle cx="160" cy="96" r="17" fill="#000000" />
          <path
            d="M131 154C131 133 143 121 160 121C177 121 189 133 189 154H131Z"
            fill="#000000"
          />
          {/* Queue slots at bottom */}
          {[18, 76, 134, 192, 250].map((x) => (
            <rect
              key={x}
              x={x}
              y="170"
              width="52"
              height="9"
              rx="2"
              fill="#FFFFFF"
              stroke="#000000"
              strokeWidth="1.4"
            />
          ))}
        </svg>
      </div>
      <p className="mt-3 text-sm font-bold text-black">Your members, in the spotlight.</p>
    </div>
  );
}

export function FilterFunnelGraphic() {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2 sm:gap-3">
      {/* The pile */}
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 96 96" className="h-24 w-24" aria-hidden="true">
          <rect
            x="16"
            y="20"
            width="52"
            height="62"
            rx="4"
            transform="rotate(-9 42 51)"
            fill="#FFFFFF"
            stroke="#000000"
            strokeWidth="1.8"
          />
          <rect
            x="22"
            y="16"
            width="52"
            height="62"
            rx="4"
            transform="rotate(6 48 47)"
            fill="#FFFFFF"
            stroke="#000000"
            strokeWidth="1.8"
          />
          <rect
            x="21"
            y="14"
            width="52"
            height="62"
            rx="4"
            fill="#FFFFFF"
            stroke="#000000"
            strokeWidth="2"
          />
          <circle cx="34" cy="29" r="5" fill="#000000" />
          <path d="M44 27H62M44 33H58" stroke="#000000" strokeWidth="2" strokeLinecap="round" />
          <path d="M30 45H64M30 53H64M30 61H54" stroke="#000000" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="mt-1 text-xs font-bold">The pile</span>
      </div>

      <span className="text-lg font-bold">→</span>

      {/* hirebinge filters */}
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 96 96" className="h-24 w-24" aria-hidden="true">
          <path
            d="M16 18H80L56 49V74L40 80V49L16 18Z"
            fill="#F2F2F2"
            stroke="#000000"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
        <span className="mt-1 text-xs font-bold">hirebinge filters</span>
      </div>

      <span className="text-lg font-bold">→</span>

      {/* Your shortlist */}
      <div className="flex flex-col items-center">
        <div className="flex w-full max-w-[116px] flex-col gap-2">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-[9px] border-[1.75px] border-black bg-white px-2.5 py-1.5"
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full border-[1.5px] border-black" />
                <span className="h-1.5 w-6 rounded-full bg-neutral-300" />
              </span>
              <span className="text-[10px]">▶</span>
            </div>
          ))}
        </div>
        <span className="mt-2 text-xs font-bold">Your shortlist</span>
      </div>
    </div>
  );
}
