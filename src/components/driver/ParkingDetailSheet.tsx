"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bike,
  Car,
  Clock,
  MapPin,
  Minus,
  Plus,
  Star,
  Zap,
} from "lucide-react";
import { Badge, BottomSheet } from "@/components/ui/primitives";
import SpecularButton from "@/components/ui/SpecularButton";
import type { ParkingLot, Vehicle } from "@/types/parking";

interface ParkingDetailSheetProps {
  lot: ParkingLot | null;
  vehicles: Vehicle[];
  onClose: () => void;
  onProceedToPay: (payload: {
    lot: ParkingLot;
    slotId: string;
    slotLabel: string;
    hours: number;
    startTime: string;
    vehicle: Vehicle;
  }) => void;
}

const START_OPTIONS = [
  { id: "now", label: "Now", offsetMins: 0 },
  { id: "1h", label: "+1 hr", offsetMins: 60 },
  { id: "2h", label: "+2 hrs", offsetMins: 120 },
  { id: "4h", label: "+4 hrs", offsetMins: 240 },
];

export function ParkingDetailSheet({
  lot,
  vehicles,
  onClose,
  onProceedToPay,
}: ParkingDetailSheetProps) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [hours, setHours] = useState(2);
  const [startOpt, setStartOpt] = useState("now");
  const [vehicleId, setVehicleId] = useState<string>(vehicles[0]?.id ?? "");

  useEffect(() => {
    setPhotoIdx(0);
    setSelectedSlotId(null);
    setHours(2);
    setStartOpt("now");
    setVehicleId(vehicles[0]?.id ?? "");
  }, [lot?.id, vehicles]);

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) ?? vehicles[0],
    [vehicles, vehicleId]
  );

  if (!lot) return null;

  const freeSlots = lot.slots.filter((s) => s.status === "free");
  const chosenSlot = lot.slots.find((s) => s.id === selectedSlotId);
  const total = lot.pricePerHour * hours;

  const handleContinue = () => {
    if (!chosenSlot || !activeVehicle) return;
    const offset =
      START_OPTIONS.find((o) => o.id === startOpt)?.offsetMins ?? 0;
    const startIso = new Date(Date.now() + offset * 60 * 1000).toISOString();
    onProceedToPay({
      lot,
      slotId: chosenSlot.id,
      slotLabel: chosenSlot.label,
      hours,
      startTime: startIso,
      vehicle: activeVehicle,
    });
  };

  return (
    <BottomSheet
      open={!!lot}
      onClose={onClose}
      title={lot.name}
      maxWidthClass="max-w-4xl"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Gallery & Lot Info */}
        <div className="space-y-4 lg:col-span-7">
          <div className="space-y-2">
            <div className="relative h-52 sm:h-64 w-full overflow-hidden rounded-xl border border-subtle bg-elevated">
              <img
                src={lot.photos[photoIdx] || lot.photos[0]}
                alt={`${lot.name} view ${photoIdx + 1}`}
                className="h-full w-full object-cover"
              />
              <div className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/80 px-2.5 py-1 text-xs font-semibold text-white">
                <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                <span className="tabular-nums">{lot.rating}</span>
                <span className="text-zinc-300">({lot.reviewCount})</span>
              </div>
            </div>
            {lot.photos.length > 1 && (
              <div className="flex gap-2">
                {lot.photos.map((src, idx) => (
                  <button
                    key={src + idx}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    className={`h-14 w-24 overflow-hidden rounded-lg border cursor-pointer ${
                      idx === photoIdx
                        ? "border-[#E85D2A]"
                        : "border-subtle opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={src}
                      alt={`Thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-secondary">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E85D2A]" />
                <span>{lot.address}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-secondary">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>{lot.openHours}</span>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-xl font-bold text-primary tabular-nums">
                ₹{lot.pricePerHour}
                <span className="text-xs font-normal text-secondary">/hr</span>
              </div>
              <div className="text-[11px] font-medium text-[#22C55E] tabular-nums">
                {freeSlots.length} free now
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-secondary">
            {lot.description}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {lot.amenities.map((a) => (
              <Badge key={a} tone="neutral">
                {a}
              </Badge>
            ))}
          </div>
        </div>

        {/* Right Column: Sticky Booking Card */}
        <div className="space-y-4 rounded-2xl border border-subtle bg-elevated/50 p-4 lg:col-span-5 lg:sticky lg:top-0">
          {/* Live Slot Grid */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Select a Slot
              </span>
              <div className="flex items-center gap-2.5 text-[11px] text-secondary">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#22C55E]" /> Free
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#EF4444]" /> Busy
                </span>
                {selectedSlotId && (
                  <button
                    type="button"
                    onClick={() => setSelectedSlotId(null)}
                    className="font-semibold text-[#E85D2A] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {lot.slots.map((slot) => {
                const isBusy = slot.status === "busy";
                const isSelected = selectedSlotId === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      setSelectedSlotId(isSelected ? null : slot.id)
                    }
                    className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border text-xs font-semibold transition-all ${
                      isBusy
                        ? "cursor-not-allowed border-subtle bg-elevated/50 text-muted"
                        : isSelected
                          ? "cursor-pointer border-[#E85D2A] bg-[#E85D2A]/16 text-primary"
                          : "cursor-pointer border-[#22C55E]/35 bg-surface text-primary hover:border-[#22C55E]"
                    }`}
                  >
                    <span className="flex items-center gap-1 tabular-nums">
                      {slot.type === "ev" && (
                        <Zap className="h-3 w-3 text-[#22C55E]" />
                      )}
                      {slot.type === "bike" && <Bike className="h-3 w-3" />}
                      {slot.label}
                    </span>
                    <span
                      className={`text-[10px] font-medium ${
                        isBusy
                          ? "text-[#EF4444]"
                          : isSelected
                            ? "text-[#E85D2A]"
                            : "text-[#22C55E]"
                      }`}
                    >
                      {isBusy ? "Busy" : isSelected ? "Picked" : "Free"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Start Time */}
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-secondary">
              Arrival Time
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {START_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStartOpt(opt.id)}
                  className={`min-h-[38px] rounded-xl border px-2 text-xs font-medium cursor-pointer ${
                    startOpt === opt.id
                      ? "border-[#E85D2A] bg-[#E85D2A]/14 text-primary"
                      : "border-subtle bg-surface text-secondary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Duration Stepper */}
          <div className="flex items-center justify-between rounded-xl border border-subtle bg-surface px-3.5 py-2.5">
            <div>
              <div className="text-xs font-semibold text-primary">Duration</div>
              <div className="text-[11px] text-secondary">1 to 12 hours</div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease hours"
                onClick={() => setHours((h) => Math.max(1, h - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-strong bg-elevated text-primary hover:bg-hover cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-12 text-center text-sm font-bold text-primary tabular-nums">
                {hours} hr{hours > 1 ? "s" : ""}
              </span>
              <button
                type="button"
                aria-label="Increase hours"
                onClick={() => setHours((h) => Math.min(12, h + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-strong bg-elevated text-primary hover:bg-hover cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Vehicle selector */}
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-secondary">
              Vehicle
            </span>
            <div className="space-y-2">
              {vehicles.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVehicleId(v.id)}
                  className={`flex min-h-[46px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-left cursor-pointer ${
                    activeVehicle?.id === v.id
                      ? "border-[#E85D2A] bg-[#E85D2A]/12"
                      : "border-subtle bg-surface"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {v.type === "car" ? (
                      <Car className="h-4 w-4 text-secondary" />
                    ) : (
                      <Bike className="h-4 w-4 text-secondary" />
                    )}
                    <div>
                      <div className="text-xs font-semibold text-primary">
                        {v.label}
                      </div>
                      <div className="text-[11px] text-secondary tabular-nums">
                        {v.plate}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium uppercase text-secondary">
                    {v.type}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Sticky CTA */}
          <div className="flex items-center justify-between gap-3 border-t border-subtle pt-4">
            <div>
              <div className="text-[11px] text-secondary">Total Payable</div>
              <div className="text-xl font-bold text-primary tabular-nums">
                ₹{total}
              </div>
            </div>
            <SpecularButton
              size="md"
              radius={12}
              tint="#E85D2A"
              tintOpacity={0.9}
              textColor="#ffffff"
              lineColor="#ffffff"
              baseColor="#E85D2A"
              intensity={0.95}
              idleIntensity={0.35}
              disabled={!chosenSlot || !activeVehicle}
              onClick={handleContinue}
              className="flex-1 font-semibold"
            >
              {chosenSlot ? `Continue • ₹${total}` : "Select a free slot"}
            </SpecularButton>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
