"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, Timer } from "lucide-react";
import { BottomSheet, Button } from "@/components/ui/primitives";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import type { ParkingLot, Vehicle } from "@/types/parking";

interface UpiQrPaymentSheetProps {
  pendingOrder: {
    lot: ParkingLot;
    slotId: string;
    slotLabel: string;
    hours: number;
    startTime: string;
    vehicle: Vehicle;
  } | null;
  onClose: () => void;
  onPaymentVerified: () => void;
}

export function UpiQrPaymentSheet({
  pendingOrder,
  onClose,
  onPaymentVerified,
}: UpiQrPaymentSheetProps) {
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [verifying, setVerifying] = useState(false);
  const [upiLaunched, setUpiLaunched] = useState(false);

  useEffect(() => {
    if (!pendingOrder) return;
    setSecondsLeft(300);
    setVerifying(false);
    setUpiLaunched(false);

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [pendingOrder]);

  if (!pendingOrder) return null;

  const amount = pendingOrder.lot.pricePerHour * pendingOrder.hours;
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const upiUri = `upi://pay?pa=${pendingOrder.lot.upiId}&pn=${encodeURIComponent(
    pendingOrder.lot.upiName
  )}&am=${amount}&cu=INR`;

  const handleConfirmPaid = () => {
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      onPaymentVerified();
    }, 1200);
  };

  return (
    <BottomSheet open={!!pendingOrder} onClose={onClose} title="UPI QR Payment">
      {verifying ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="h-10 w-10 animate-spin text-[#E85D2A]" />
          <p className="mt-4 text-base font-semibold text-[#F4F4F6]">
            Verifying UPI Payment…
          </p>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Confirming ₹{amount} transfer to {pendingOrder.lot.upiName}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-[#24242A] bg-[#1A1A1F] px-3.5 py-2.5">
            <div>
              <div className="text-xs text-[#A1A1AA]">Paying to</div>
              <div className="text-sm font-semibold text-[#F4F4F6]">
                {pendingOrder.lot.upiName}
              </div>
              <div className="text-[11px] font-mono text-[#A1A1AA]">
                {pendingOrder.lot.upiId}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-[#A1A1AA]">Amount</div>
              <div className="text-xl font-bold text-[#E85D2A] tabular-nums">
                ₹{amount}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center rounded-2xl border border-[#24242A] bg-[#1A1A1F] p-5">
            <QrCodeSvg value={upiUri} size={184} />
            <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#F59E0B] tabular-nums">
              <Timer className="h-3.5 w-3.5" />
              QR expires in {String(mins).padStart(2, "0")}:
              {String(secs).padStart(2, "0")}
            </div>
            <p className="mt-1 text-[11px] text-[#A1A1AA]">
              Slot {pendingOrder.slotLabel} • {pendingOrder.hours} hr
              {pendingOrder.hours > 1 ? "s" : ""} • {pendingOrder.vehicle.plate}
            </p>
          </div>

          {upiLaunched && (
            <div className="flex items-center gap-2 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-2 text-xs text-[#22C55E]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              UPI app intent triggered. Complete payment and tap “I&apos;ve paid”.
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setUpiLaunched(true)}
            >
              <ExternalLink className="h-4 w-4" />
              Open UPI app
            </Button>
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleConfirmPaid}
            >
              I&apos;ve paid
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
