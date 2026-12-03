"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Navigation,
  Plus,
  RotateCcw,
  SquareCheck,
} from "lucide-react";
import { Badge, BottomSheet, Button } from "@/components/ui/primitives";
import { computeRefundBreakdown } from "@/store/useParkStore";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import type { Booking } from "@/types/parking";

interface BookingTicketSheetProps {
  booking: Booking | null;
  timeOffsetMs: number;
  onClose: () => void;
  onExtend: (bookingId: string, extraHours: number) => void;
  onEndParking: (bookingId: string) => void;
  onCancel: (bookingId: string) => void;
  onBookAgain: (lotId: string) => void;
}

export function BookingTicketSheet({
  booking,
  timeOffsetMs,
  onClose,
  onExtend,
  onEndParking,
  onCancel,
  onBookAgain,
}: BookingTicketSheetProps) {
  const [directionsMsg, setDirectionsMsg] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [remainingText, setRemainingText] = useState("");

  useEffect(() => {
    if (!booking) return;
    setDirectionsMsg(false);
    setConfirmCancel(false);

    const updateTimer = () => {
      const endMs =
        new Date(booking.startTime).getTime() +
        booking.hours * 60 * 60 * 1000;
      const diff = Math.max(0, endMs - (Date.now() + timeOffsetMs));
      const hrs = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);
      setRemainingText(
        `${String(hrs).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`
      );
    };

    updateTimer();
    const id = setInterval(updateTimer, 1000);
    return () => clearInterval(id);
  }, [booking, timeOffsetMs]);

  if (!booking) return null;

  const statusTone =
    booking.status === "confirmed"
      ? "green"
      : booking.status === "cancelled"
        ? "red"
        : "neutral";

  const statusLabel =
    booking.status === "confirmed"
      ? "Confirmed"
      : booking.status === "cancelled"
        ? "Cancelled • Refunded"
        : "Completed";

  const breakdown = computeRefundBreakdown(
    booking,
    "driver",
    Date.now() + timeOffsetMs
  );

  return (
    <BottomSheet
      open={!!booking}
      onClose={onClose}
      title={`Booking ${booking.id}`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Badge tone={statusTone}>
            {booking.status === "confirmed" && (
              <CheckCircle2 className="h-3 w-3" />
            )}
            {statusLabel}
          </Badge>
          <span className="text-xs font-mono text-secondary">
            {booking.utrRef}
          </span>
        </div>

        {booking.status === "confirmed" && !confirmCancel && (
          <div className="flex flex-col items-center rounded-2xl border border-subtle bg-elevated p-5">
            <QrCodeSvg
              value={`PARKMEE-TICKET:${booking.id}:${booking.slotLabel}`}
              size={156}
            />
            <div className="mt-3 text-xs text-secondary">
              Scan at gate • Assigned Slot
            </div>
            <div className="mt-1 text-2xl font-bold text-[#22C55E] tabular-nums">
              {booking.slotLabel}
            </div>
            <div className="mt-2 flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-primary tabular-nums border border-subtle">
              <Clock className="h-3.5 w-3.5 text-[#E85D2A]" />
              Time remaining: {remainingText}
            </div>
          </div>
        )}

        {booking.status === "cancelled" && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3.5 text-xs">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
            <div className="space-y-1">
              <p className="font-semibold text-[#EF4444]">
                Refunded ₹{booking.refundAmount ?? booking.totalAmount} to Wallet
              </p>
              <p className="text-secondary">
                Paid ₹{booking.totalAmount} • Cancellation fee ₹
                {booking.cancellationFee ?? 0} • Cancelled by{" "}
                {booking.cancelledBy ?? "driver"}.
              </p>
            </div>
          </div>
        )}

        {confirmCancel && booking.status === "confirmed" ? (
          <div className="space-y-3 rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/8 p-4 text-xs">
            <div className="font-semibold text-primary">
              Cancel Booking & Wallet Refund Breakdown
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-secondary">Amount Paid</span>
                <span className="font-medium tabular-nums">
                  ₹{breakdown.amountPaid}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Cancellation Fee</span>
                <span className="font-medium text-[#F59E0B] tabular-nums">
                  - ₹{breakdown.cancellationFee}
                </span>
              </div>
              <div className="flex justify-between border-t border-subtle pt-1.5 font-bold text-[#22C55E]">
                <span>Refunded to Wallet</span>
                <span className="tabular-nums">₹{breakdown.refundAmount}</span>
              </div>
            </div>
            <p className="text-[11px] text-secondary">{breakdown.feeReason}</p>
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setConfirmCancel(false)}
              >
                Keep booking
              </Button>
              <Button
                type="button"
                variant="danger"
                className="flex-1"
                onClick={() => {
                  onCancel(booking.id);
                  setConfirmCancel(false);
                  onClose();
                }}
              >
                Confirm cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2 rounded-xl border border-subtle bg-elevated p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-secondary">Parking Lot</span>
                <span className="font-semibold text-primary">
                  {booking.lotName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Vehicle</span>
                <span className="font-medium text-primary tabular-nums">
                  {booking.vehicle.label} ({booking.vehicle.plate})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Duration</span>
                <span className="font-medium text-primary tabular-nums">
                  {booking.hours} hr{booking.hours > 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex justify-between border-t border-subtle pt-2">
                <span className="text-secondary">
                  Paid ({booking.paymentMethod})
                </span>
                <span className="font-bold text-primary tabular-nums">
                  ₹{booking.totalAmount}
                </span>
              </div>
            </div>

            {directionsMsg && (
              <div className="rounded-xl border border-subtle bg-elevated px-3 py-2 text-xs text-secondary">
                Route preview: Head 600m toward {booking.lotArea} • ETA 4 mins.
              </div>
            )}

            {booking.status === "confirmed" ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => setDirectionsMsg(true)}
                  >
                    <Navigation className="h-4 w-4" />
                    Directions
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    className="flex-1"
                    onClick={() => onExtend(booking.id, 1)}
                  >
                    <Plus className="h-4 w-4" />
                    Extend +1 hr
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      onEndParking(booking.id);
                      onClose();
                    }}
                  >
                    <SquareCheck className="h-4 w-4 text-[#22C55E]" />
                    End parking
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    className="flex-1"
                    onClick={() => setConfirmCancel(true)}
                  >
                    Cancel booking
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="primary"
                className="w-full"
                onClick={() => {
                  onClose();
                  onBookAgain(booking.lotId);
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Book again
              </Button>
            )}
          </>
        )}
      </div>
    </BottomSheet>
  );
}
