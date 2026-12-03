"use client";

import { useEffect } from "react";
import { useParkStore } from "@/store/useParkStore";

export function ThemeSync() {
  const theme = useParkStore((s) => s.theme);

  useEffect(() => {
    const apply = (mode: "light" | "dark") => {
      document.documentElement.setAttribute("data-theme", mode);
      if (mode === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    };

    if (theme === "system") {
      const mql = window.matchMedia("(prefers-color-scheme: dark)");
      apply(mql.matches ? "dark" : "light");
      const listener = (e: MediaQueryListEvent) =>
        apply(e.matches ? "dark" : "light");
      mql.addEventListener("change", listener);
      return () => mql.removeEventListener("change", listener);
    }

    apply(theme);
  }, [theme]);

  return null;
}
