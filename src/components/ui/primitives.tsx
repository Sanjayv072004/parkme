"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 font-medium transition-colors rounded-xl disabled:opacity-45 disabled:pointer-events-none cursor-pointer select-none";
  const variants = {
    primary:
      "bg-[#E85D2A] text-white hover:bg-[#D14E1E] active:bg-[#BE451A]",
    secondary:
      "bg-elevated text-primary border border-subtle hover:bg-hover hover:border-strong",
    ghost: "bg-transparent text-secondary hover:text-primary hover:bg-elevated",
    danger:
      "bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30 hover:bg-[#EF4444]/25",
  };
  const sizes = {
    sm: "min-h-[36px] px-3 text-xs",
    md: "min-h-[44px] px-4 text-sm",
    lg: "min-h-[48px] px-5 text-sm font-semibold",
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

interface BadgeProps {
  tone?: "green" | "amber" | "red" | "neutral" | "accent";
  children: React.ReactNode;
  className?: string;
}

export function Badge({ tone = "neutral", children, className = "" }: BadgeProps) {
  const tones = {
    green: "bg-[#22C55E]/12 text-[#22C55E] border-[#22C55E]/25",
    amber: "bg-[#F59E0B]/12 text-[#F59E0B] border-[#F59E0B]/25",
    red: "bg-[#EF4444]/12 text-[#EF4444] border-[#EF4444]/25",
    accent: "bg-[#E85D2A]/14 text-[#E85D2A] border-[#E85D2A]/25",
    neutral: "bg-elevated text-secondary border-subtle",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Card({
  children,
  className = "",
  elevated = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { elevated?: boolean }) {
  return (
    <div
      className={`rounded-2xl border border-subtle ${
        elevated ? "bg-elevated" : "bg-surface"
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
  maxWidthClass = "max-w-lg",
}: BottomSheetProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70"
          />
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { y: 40, opacity: 0 }}
            animate={prefersReduced ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { y: 40, opacity: 0 }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 360, damping: 32 }
            }
            role="dialog"
            aria-modal="true"
            aria-label={title || "Dialog"}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-subtle bg-surface p-5 shadow-2xl`}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-[17px] font-semibold tracking-tight text-primary">
                {title}
              </h2>
              <button
                onClick={onClose}
                aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-secondary hover:bg-elevated hover:text-primary cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-subtle bg-surface/60 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-elevated text-secondary">
        {icon}
      </div>
      <p className="text-[15px] font-semibold text-primary">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-secondary">
        {subtitle}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-elevated ${className}`}
      aria-hidden="true"
    />
  );
}
