"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Car,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { SplashScreen } from "@/components/ui/SplashScreen";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import Heatwave from "@/components/ui/Heatwave";
import CodeSlots, { type CodeSlotsStatus } from "@/components/ui/CodeSlots";
import SpecularButton from "@/components/ui/SpecularButton";
import ShinyText from "@/components/ui/ShinyText";
import { useParkStore } from "@/store/useParkStore";
import type { UserRole } from "@/types/parking";

const ROLE_OPTIONS: {
  id: UserRole;
  label: string;
  desc: string;
  demoPhone: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "driver",
    label: "Driver",
    desc: "Find & book hourly parking",
    demoPhone: "9845011223",
    icon: <Car className="h-5 w-5" />,
  },
  {
    id: "vendor",
    label: "Parking owner",
    desc: "Manage spaces & live bookings",
    demoPhone: "9845099100",
    icon: <Building2 className="h-5 w-5" />,
  },
  {
    id: "admin",
    label: "Admin",
    desc: "Oversee revenue, payouts & users",
    demoPhone: "9845000001",
    icon: <ShieldCheck className="h-5 w-5" />,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const login = useParkStore((s) => s.login);

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [role, setRole] = useState<UserRole>("driver");
  const [phone, setPhone] = useState("9845011223");
  const [otp, setOtp] = useState("");
  const [otpStatus, setOtpStatus] = useState<CodeSlotsStatus>("idle");
  const [error, setError] = useState("");

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    setError("");
    setStep("otp");
  };

  const verifyAndEnter = (code: string) => {
    if (!/^\d{4}$/.test(code.trim())) {
      setOtpStatus("error");
      setError("Enter any 4-digit OTP to continue.");
      return;
    }
    setError("");
    setOtpStatus("success");
    setTimeout(() => {
      login(role, phone);
      router.push(`/${role}`);
    }, 480);
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyAndEnter(otp);
  };

  const selectRoleQuick = (r: (typeof ROLE_OPTIONS)[number]) => {
    const changed = r.id !== role;
    setRole(r.id);
    setPhone(r.demoPhone);
    setOtp("");
    setOtpStatus("idle");
    setError("");
    if (changed) {
      setStep("otp");
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-4 py-10">
      <div className="fixed inset-0 z-0">
        <Heatwave
          colors={["#ffffff", "#dd6811", "#dd9f66", "#292b2b", "#db6a1e"]}
          source="bottom"
          spacing={0.9}
          spread={1}
          heat={0.9}
          speed={1}
          mouseInteraction={true}
          clickWave={true}
          haze={0}
          grain={0.09}
          opacity={0.95}
          mouseStrength={0.7}
        />
      </div>

      <SplashScreen />

      <div className="relative z-10 w-full max-w-[400px]">
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-subtle bg-surface px-3 py-1 text-xs font-medium text-secondary">
              <span className="h-2 w-2 rounded-full bg-[#E85D2A]" />
              Bengaluru Parking Marketplace
            </div>
            <h1 className="mt-3 text-[28px] font-bold tracking-tight">
              <ShinyText
                text="ParkMee"
                color="#E85D2A"
                shineColor="#ffffff"
                speed={2.2}
                shineWidth={45}
                softness={0.8}
                glow={0.18}
              />
            </h1>
            <p className="mt-1 text-sm font-semibold text-[#09090b] dark:text-[#f4f4f6] drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Hourly verified parking. Sign in to continue.
            </p>
          </div>
          <ThemeToggle compact />
        </div>

        <Card className="p-5">
          {/* Role selector */}
          <div className="mb-5">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-secondary">
              Select Role
            </label>
            <div className="grid grid-cols-1 gap-2">
              {ROLE_OPTIONS.map((opt) => {
                const active = role === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectRoleQuick(opt)}
                    className={`flex min-h-[52px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-[#E85D2A] bg-[#E85D2A]/12 text-primary"
                        : "border-subtle bg-elevated text-secondary hover:border-strong hover:text-primary"
                    }`}
                  >
                    <span className={active ? "text-[#E85D2A]" : "text-secondary"}>
                      {opt.icon}
                    </span>
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-primary">
                        {opt.label}
                      </div>
                      <div className="text-xs text-secondary">{opt.desc}</div>
                    </div>
                    <span
                      className={`h-4 w-4 rounded-full border-2 ${
                        active
                          ? "border-[#E85D2A] bg-[#E85D2A]"
                          : "border-strong"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {step === "phone" ? (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="phone-input"
                  className="mb-1.5 block text-xs font-medium text-secondary"
                >
                  Mobile Number
                </label>
                <div className="flex items-center rounded-xl border border-subtle bg-elevated px-3 focus-within:border-[#E85D2A]">
                  <Smartphone className="mr-2 h-4 w-4 text-muted" />
                  <span className="mr-2 text-sm font-medium text-secondary">
                    +91
                  </span>
                  <input
                    id="phone-input"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9845011223"
                    className="h-12 w-full bg-transparent text-sm text-primary placeholder-muted outline-none tabular-nums"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-[#EF4444]">{error}</p>
              )}

              <SpecularButton
                type="submit"
                size="md"
                radius={12}
                tint="#E85D2A"
                tintOpacity={0.88}
                textColor="#ffffff"
                lineColor="#ffffff"
                baseColor="#E85D2A"
                intensity={0.95}
                idleIntensity={0.4}
                className="w-full font-semibold"
              >
                Send OTP
                <ArrowRight className="h-4 w-4" />
              </SpecularButton>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="otp-input"
                    className="text-xs font-medium text-secondary"
                  >
                    Enter 4-digit OTP sent to +91 {phone}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("phone");
                      setOtp("");
                      setOtpStatus("idle");
                      setError("");
                    }}
                    className="text-xs font-medium text-[#E85D2A] hover:underline cursor-pointer"
                  >
                    Change
                  </button>
                </div>
                <div className="flex justify-center py-2">
                  <CodeSlots
                    length={4}
                    value={otp}
                    status={otpStatus}
                    autoFocus
                    onChange={(code) => {
                      setOtp(code);
                      if (otpStatus !== "idle") setOtpStatus("idle");
                      if (error) setError("");
                    }}
                    onComplete={(code) => verifyAndEnter(code)}
                    accentColor="#E85D2A"
                    inkColor="var(--text-primary)"
                    slotColor="var(--bg-elevated)"
                    digitColor="#ffffff"
                    dangerColor="#EF4444"
                    slotSize={52}
                    gap={10}
                    radius={12}
                    ariaLabel="4-digit OTP"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-[#EF4444]">{error}</p>
              )}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setOtp("1234")}
                >
                  Fill 1234
                </Button>
                <SpecularButton
                  type="submit"
                  size="md"
                  radius={12}
                  tint="#E85D2A"
                  tintOpacity={0.88}
                  textColor="#ffffff"
                  lineColor="#ffffff"
                  baseColor="#E85D2A"
                  intensity={0.95}
                  idleIntensity={0.4}
                  className="flex-1 font-semibold"
                >
                  Verify & Enter
                </SpecularButton>
              </div>
            </form>
          )}
        </Card>

        <div className="mt-4 rounded-xl border border-subtle bg-surface px-4 py-3 text-xs text-secondary">
          <span className="font-semibold text-primary">Demo hint:</span> Pick
          any role above, use the pre-filled phone number, and enter{" "}
          <span className="font-mono text-primary">any 4 digits</span> (e.g.{" "}
          <span className="font-mono text-primary">1234</span>) as OTP.
        </div>
      </div>
    </main>
  );
}
