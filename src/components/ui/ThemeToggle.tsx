"use client";

import React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import RubberSegment from "@/components/ui/RubberSegment";
import { useParkStore } from "@/store/useParkStore";
import type { ThemeMode } from "@/types/parking";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useParkStore((s) => s.theme);
  const setTheme = useParkStore((s) => s.setTheme);

  const items = [
    {
      value: "light",
      label: compact ? "" : "Light",
      icon: <Sun className="h-3.5 w-3.5" />,
    },
    {
      value: "dark",
      label: compact ? "" : "Dark",
      icon: <Moon className="h-3.5 w-3.5" />,
    },
    {
      value: "system",
      label: compact ? "" : "System",
      icon: <Monitor className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <RubberSegment
      items={items}
      value={theme}
      onChange={(val) => setTheme(val as ThemeMode)}
      trackColor="var(--bg-elevated)"
      thumbColor="#E85D2A"
      textColor="var(--text-primary)"
      activeTextColor="#ffffff"
      size="sm"
      radius={10}
      inset={3}
      equalSlots={compact}
      aria-label="Theme selection"
    />
  );
}
