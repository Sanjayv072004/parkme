"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  QrCode,
  Timer,
  Wallet,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/primitives";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import SpecularButton from "@/components/ui/SpecularButton";
import type { ParkingLot, Vehicle } from "@/types/parking";

interface PaymentSheetProps {
  pendingOrder: {
    lot: ParkingLot;
    slotId: string;
    slotLabel: string;
    hours: number;
    startTime: string;
    vehicle: Vehicle;
  } | null;
  walletBalance: number;
  onClose: () => void;
  onPayWithWallet: () => void;
  onPayWithQr: () => void;
  onOpenAddMoney: () => void;
}

export function PaymentSheet({
  pendingOrder,
  walletBalance,
  onClose,
  onPayWithWallet,
  onPayWithQr,
  onOpenAddMoney,
}: PaymentSheetProps) {
  const [method, setMethod] = useState<"wallet" | "qr">("wallet");
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [verifying, setVerifying] = useState(false);
  const [upiLaunched, setUpiLaunched] = useState(false);

  const amount = pendingOrder
    ? pendingOrder.lot.pricePerHour * pendingOrder.hours
    : 0;
  const hasEnoughWallet = walletBalance >= amount;

  useEffect(() => {
    if (!pendingOrder) return;
    setSecondsLeft(300);
    setVerifying(false);
    setUpiLaunched(false);
    setMethod(walletBalance >= amount ? "wallet" : "qr");

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [pendingOrder, walletBalance, amount]);

  if (!pendingOrder) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const upiUri = `upi://pay?pa=${pendingOrder.lot.upiId}&pn=${encodeURIComponent(
    pendingOrder.lot.upiName
  )}&am=${amount}&cu=INR`;

  const triggerConfirm = (type: "wallet" | "qr") => {
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      if (type === "wallet") onPayWithWallet();
      else onPayWithQr();
    }, 900);
  };

  return (
    <BottomSheet
      open={!!pendingOrder}
      onClose={onClose}
      title="Choose Payment Method"
    >
      {verifying ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="h-10 w-10 animate-spin text-[#E85D2A]" />
          <p className="mt-4 text-base font-semibold text-primary">
            Confirming Instant Booking…
          </p>
          <p className="mt-1 text-xs text-secondary">
            Allocating Slot {pendingOrder.slotLabel} at {pendingOrder.lot.name}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary */}
          <div className="flex items-center justify-between rounded-xl border border-subtle bg-elevated px-3.5 py-2.5">
            <div>
              <div className="text-sm font-semibold text-primary">
                {pendingOrder.lot.name}
              </div>
              <div className="text-xs text-secondary">
                Slot {pendingOrder.slotLabel} • {pendingOrder.hours} hr
                {pendingOrder.hours > 1 ? "s" : ""} •{" "}
                {pendingOrder.vehicle.plate}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-secondary">Payable</div>
              <div className="text-xl font-bold text-[#E85D2A] tabular-nums">
                ₹{amount}
              </div>
            </div>
          </div>

          {/* Method Tabs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMethod("wallet")}
              className={`flex min-h-[54px] items-center justify-between rounded-xl border px-3 py-2 text-left cursor-pointer ${
                method === "wallet"
                  ? "border-[#E85D2A] bg-[#E85D2A]/12"
                  : "border-subtle bg-elevated"
              }`}
            >
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#E85D2A]" />
                <div>
                  <div className="text-xs font-semibold text-primary">
                    Wallet
                  </div>
                  <div className="text-[11px] text-secondary tabular-nums">
                    Bal: ₹{walletBalance}
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMethod("qr")}
              className={`flex min-h-[54px] items-center gap-2 rounded-xl border px-3 py-2 text-left cursor-pointer ${
                method === "qr"
                  ? "border-[#E85D2A] bg-[#E85D2A]/12"
                  : "border-subtle bg-elevated"
              }`}
            >
              <QrCode className="h-4 w-4 text-[#E85D2A]" />
              <div>
                <div className="text-xs font-semibold text-primary">UPI QR</div>
                <div className="text-[11px] text-secondary">Scan & pay</div>
              </div>
            </button>
          </div>

          {method === "wallet" ? (
            <div className="space-y-3 rounded-2xl border border-subtle bg-elevated p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-secondary">Available Balance</span>
                <span className="font-bold text-primary tabular-nums">
                  ₹{walletBalance}
                </span>
              </div>
              {!hasEnoughWallet ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">
                    Insufficient wallet balance (need ₹{amount - walletBalance}{" "}
                    more).
                  </div>
                  <SpecularButton
                    type="button"
                    size="sm"
                    radius={12}
                    tint="var(--text-primary)"
                    tintOpacity={0.06}
                    textColor="var(--text-primary)"
                    lineColor="#E85D2A"
                    baseColor="var(--border-strong)"
                    className="w-full font-semibold"
                    onClick={onOpenAddMoney}
                  >
                    <Plus className="h-4 w-4" />
                    Add money to Wallet
                  </SpecularButton>
                </div>
              ) : (
                <SpecularButton
                  type="button"
                  size="md"
                  radius={12}
                  tint="#E85D2A"
                  tintOpacity={0.9}
                  textColor="#ffffff"
                  lineColor="#ffffff"
                  baseColor="#E85D2A"
                  intensity={0.95}
                  idleIntensity={0.4}
                  className="w-full font-semibold"
                  onClick={() => triggerConfirm("wallet")}
                >
                  Pay ₹{amount} from Wallet
                </SpecularButton>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-col items-center rounded-2xl border border-subtle bg-elevated p-4">
                <QrCodeSvg value={upiUri} size={172} />
                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#F59E0B] tabular-nums">
                  <Timer className="h-3.5 w-3.5" />
                  QR expires in {String(mins).padStart(2, "0")}:
                  {String(secs).padStart(2, "0")}
                </div>
                <p className="mt-1 text-[11px] font-mono text-secondary">
                  {pendingOrder.lot.upiId}
                </p>
              </div>

              {upiLaunched && (
                <div className="flex items-center gap-2 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-2 text-xs text-[#22C55E]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  UPI app intent triggered. Tap “I&apos;ve paid” once done.
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <SpecularButton
                  type="button"
                  size="sm"
                  radius={12}
                  tint="var(--text-primary)"
                  tintOpacity={0.06}
                  textColor="var(--text-primary)"
                  lineColor="#E85D2A"
                  baseColor="var(--border-strong)"
                  onClick={() => setUpiLaunched(true)}
                  className="font-semibold"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open UPI app
                </SpecularButton>
                <SpecularButton
                  type="button"
                  size="sm"
                  radius={12}
                  tint="#E85D2A"
                  tintOpacity={0.9}
                  textColor="#ffffff"
                  lineColor="#ffffff"
                  baseColor="#E85D2A"
                  intensity={0.95}
                  idleIntensity={0.4}
                  onClick={() => triggerConfirm("qr")}
                  className="font-semibold"
                >
                  I&apos;ve paid
                </SpecularButton>
              </div>
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
