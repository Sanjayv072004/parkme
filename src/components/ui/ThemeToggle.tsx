"use client";

import React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useParkStore } from "@/store/useParkStore";
import type { ThemeMode } from "@/types/parking";

const OPTIONS: { id: ThemeMode; label: string; icon: React.ElementType }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useParkStore((s) => s.theme);
  const setTheme = useParkStore((s) => s.setTheme);

  return (
    <div
      role="group"
      aria-label="Theme selection"
      className="inline-flex rounded-xl border border-subtle bg-elevated p-1"
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setTheme(opt.id)}
            aria-pressed={active}
            className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer ${
              active
                ? "bg-surface text-primary shadow-sm border border-subtle"
                : "text-secondary hover:text-primary"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {!compact && <span>{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
