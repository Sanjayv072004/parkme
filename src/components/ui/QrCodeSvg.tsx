"use client";

import React from "react";

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

/** Deterministic crisp SVG QR-style matrix for UPI and ticket verification */
export function QrCodeSvg({ value, size = 180, className = "" }: QrCodeSvgProps) {
  const grid = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= grid - 7;
    const inBottomLeft = r >= grid - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const finderCell = (r: number, c: number) => {
    const lr = r >= grid - 7 ? r - (grid - 7) : r;
    const lc = c >= grid - 7 ? c - (grid - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: React.ReactNode[] = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      let filled = false;
      if (isFinder(r, c)) {
        filled = finderCell(r, c);
      } else {
        const bit = ((hash >>> ((r * 7 + c * 13) % 24)) ^ (r * 31 + c * 17)) & 1;
        filled = bit === 1;
      }
      if (filled) {
        cells.push(
          <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#09090B" />
        );
      }
    }
  }

  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl bg-white p-3 ${className}`}
      style={{ width: size, height: size }}
      aria-label={`QR code for ${value}`}
    >
      <svg
        viewBox={`0 0 ${grid} ${grid}`}
        className="h-full w-full"
        shapeRendering="crispEdges"
      >
        {cells}
      </svg>
    </div>
  );
}
