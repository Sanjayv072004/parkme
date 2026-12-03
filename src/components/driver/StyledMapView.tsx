"use client";

import React from "react";
import { MapPin, Navigation } from "lucide-react";
import type { ParkingLot } from "@/types/parking";

interface StyledMapViewProps {
  lots: ParkingLot[];
  selectedLotId: string | null;
  onSelectLot: (lot: ParkingLot) => void;
  className?: string;
}

export function StyledMapView({
  lots,
  selectedLotId,
  onSelectLot,
  className = "h-[360px]",
}: StyledMapViewProps) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-subtle bg-surface ${className}`}
    >
      <svg
        viewBox="0 0 400 340"
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <rect width="400" height="340" fill="var(--map-bg)" />
        <path
          d="M0 68H400M0 136H400M0 204H400M0 272H400M80 0V340M160 0V340M240 0V340M320 0V340"
          stroke="var(--map-grid)"
          strokeWidth="1"
        />
        <path
          d="M30 280 Q 150 220 200 140 T 370 90"
          stroke="var(--map-road)"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M40 80 Q 170 110 260 220 T 340 310"
          stroke="var(--map-road)"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <circle
          cx="195"
          cy="145"
          r="24"
          stroke="var(--map-road)"
          strokeWidth="3"
          fill="none"
        />
        <text
          x="195"
          y="149"
          textAnchor="middle"
          fill="var(--map-label)"
          fontSize="9"
          fontWeight="600"
        >
          CBD
        </text>
        <text x="278" y="108" fill="var(--map-label)" fontSize="8" fontWeight="600">
          INDIRANAGAR
        </text>
        <text x="220" y="244" fill="var(--map-label)" fontSize="8" fontWeight="600">
          KORAMANGALA
        </text>
        <text x="95" y="255" fill="var(--map-label)" fontSize="8" fontWeight="600">
          JAYANAGAR
        </text>
      </svg>

      {/* Current user pulse dot */}
      <div
        className="pointer-events-none absolute flex items-center justify-center"
        style={{ left: "58%", top: "46%", transform: "translate(-50%, -50%)" }}
      >
        <span className="h-6 w-6 rounded-full bg-[#E85D2A]/20" />
        <span className="absolute h-2.5 w-2.5 rounded-full border-2 border-white bg-[#E85D2A]" />
      </div>

      {/* Price pins */}
      {lots.map((lot) => {
        const freeCount = lot.slots.filter((s) => s.status === "free").length;
        const isSelected = selectedLotId === lot.id;
        return (
          <button
            key={lot.id}
            type="button"
            onClick={() => onSelectLot(lot)}
            style={{
              left: `${lot.mapPos.x}%`,
              top: `${lot.mapPos.y}%`,
              transform: "translate(-50%, -50%)",
            }}
            className={`absolute flex min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums transition-transform cursor-pointer ${
              isSelected
                ? "z-20 scale-110 border-white bg-[#E85D2A] text-white shadow-lg"
                : freeCount === 0
                  ? "z-10 border-[#EF4444]/40 bg-surface text-[#EF4444]"
                  : "z-10 border-strong bg-surface text-primary hover:border-[#E85D2A]"
            }`}
          >
            <MapPin className="h-3 w-3 shrink-0" />
            <span>₹{lot.pricePerHour}</span>
          </button>
        );
      })}

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-xl border border-subtle bg-surface/95 px-3 py-2 text-[11px] text-secondary">
        <span className="flex items-center gap-1.5">
          <Navigation className="h-3.5 w-3.5 text-[#E85D2A]" />
          Tap a price pin to inspect lot
        </span>
        <span className="tabular-nums">{lots.length} lots shown</span>
      </div>
    </div>
  );
}
