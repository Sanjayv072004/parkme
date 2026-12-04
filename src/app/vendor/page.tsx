"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ClipboardList,
  Grid3X3,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Skeleton,
} from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import RubberSegment from "@/components/ui/RubberSegment";
import SpecularButton from "@/components/ui/SpecularButton";
import ShinyText from "@/components/ui/ShinyText";
import { useHasHydrated, useParkStore } from "@/store/useParkStore";
import type { Amenity, ParkingSlot } from "@/types/parking";

type VendorTab = "overview" | "bookings" | "space" | "slots" | "earnings";

const ALL_AMENITIES: Amenity[] = [
  "Covered",
  "EV Charging",
  "24x7",
  "CCTV",
  "Valet",
  "Security Guard",
  "Bike Zone",
];

export default function VendorPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();

  const {
    lots,
    bookings,
    payouts,
    currentVendorLotId,
    setCurrentVendorLotId,
    cancelBooking,
    updateLotDetails,
    addSlot,
    renameSlot,
    removeSlot,
    toggleSlotStatus,
    resetDemoData,
    logout,
  } = useParkStore();

  const [tab, setTab] = useState<VendorTab>("overview");
  const [bookingFilter, setBookingFilter] = useState<
    "all" | "confirmed" | "completed" | "cancelled"
  >("all");
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Slot add/rename state
  const [newSlotLabel, setNewSlotLabel] = useState("");
  const [newSlotType, setNewSlotType] = useState<ParkingSlot["type"]>("car");
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [editingSlotLabel, setEditingSlotLabel] = useState("");
  const [chartRange, setChartRange] = useState<"daily" | "monthly">("daily");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const lot = useMemo(
    () => lots.find((l) => l.id === currentVendorLotId) ?? lots[0],
    [lots, currentVendorLotId]
  );

  // My space form state synced on lot switch
  const [spaceName, setSpaceName] = useState("");
  const [spaceAddress, setSpaceAddress] = useState("");
  const [spaceDesc, setSpaceDesc] = useState("");
  const [spacePrice, setSpacePrice] = useState("");
  const [spacePeakPrice, setSpacePeakPrice] = useState("");
  const [spaceHours, setSpaceHours] = useState("");
  const [spaceAmenities, setSpaceAmenities] = useState<Amenity[]>([]);
  const [spacePhotos, setSpacePhotos] = useState<string[]>([]);
  const [formLotId, setFormLotId] = useState<string>("");

  if (lot && formLotId !== lot.id) {
    setFormLotId(lot.id);
    setSpaceName(lot.name);
    setSpaceAddress(lot.address);
    setSpaceDesc(lot.description);
    setSpacePrice(String(lot.pricePerHour));
    setSpacePeakPrice(lot.peakPricePerHour ? String(lot.peakPricePerHour) : "");
    setSpaceHours(lot.openHours);
    setSpaceAmenities(lot.amenities);
    setSpacePhotos(lot.photos);
  }

  const lotBookings = useMemo(
    () => bookings.filter((b) => b.lotId === lot?.id),
    [bookings, lot]
  );

  const filteredBookings = useMemo(() => {
    if (bookingFilter === "all") return lotBookings;
    return lotBookings.filter((b) => b.status === bookingFilter);
  }, [lotBookings, bookingFilter]);

  const activeConfirmedCount = lotBookings.filter(
    (b) => b.status === "confirmed"
  ).length;

  const lotPayouts = useMemo(
    () => payouts.filter((p) => p.lotId === lot?.id),
    [payouts, lot]
  );

  // Financial breakdown mirroring Admin
  const grossBookings = lotBookings.reduce((s, b) => s + b.totalAmount, 0);
  const refundsTotal = lotBookings
    .filter((b) => b.status === "cancelled")
    .reduce((s, b) => s + (b.refundAmount ?? b.totalAmount), 0);
  const effectiveGross = Math.max(0, grossBookings - refundsTotal);
  const commissionAmount = Math.round(effectiveGross * 0.1);
  const netPayable = effectiveGross - commissionAmount;
  const alreadyPaid = lotPayouts.reduce((s, p) => s + p.paidAmount, 0);
  const pendingBalance = Math.max(0, netPayable - alreadyPaid);
  const payoutStatusLabel =
    alreadyPaid === 0
      ? "Unpaid"
      : pendingBalance === 0
        ? "Paid"
        : "Partially paid";

  const freeSlots = lot?.slots.filter((s) => s.status === "free").length ?? 0;
  const totalSlots = lot?.slots.length ?? 0;
  const occupancyPct =
    totalSlots > 0 ? Math.round(((totalSlots - freeSlots) / totalSlots) * 100) : 0;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setSpacePhotos((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= spacePhotos.length) return;
    const next = [...spacePhotos];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setSpacePhotos(next);
  };

  const handleSaveSpace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lot) return;
    updateLotDetails(lot.id, {
      name: spaceName.trim() || lot.name,
      address: spaceAddress.trim() || lot.address,
      description: spaceDesc.trim(),
      pricePerHour: Math.max(10, Number(spacePrice) || lot.pricePerHour),
      peakPricePerHour: spacePeakPrice ? Number(spacePeakPrice) : undefined,
      openHours: spaceHours.trim() || lot.openHours,
      amenities: spaceAmenities,
      photos: spacePhotos.length > 0 ? spacePhotos : lot.photos,
    });
    showToast("Space details saved and synced");
  };

  const dailyBars = [
    { label: "Mon", val: 450 },
    { label: "Tue", val: 620 },
    { label: "Wed", val: 540 },
    { label: "Thu", val: 780 },
    { label: "Fri", val: 920 },
    { label: "Sat", val: 1120 },
    { label: "Sun", val: 840 },
  ];

  const monthlyBars = [
    { label: "Jul", val: 8400 },
    { label: "Aug", val: 9200 },
    { label: "Sep", val: 10900 },
    { label: "Oct", val: 12100 },
    { label: "Nov", val: 14600 },
    { label: "Dec", val: effectiveGross + 2400 },
  ];

  const activeBars = chartRange === "daily" ? dailyBars : monthlyBars;
  const maxBar = Math.max(...activeBars.map((b) => b.val), 1);

  if (!hydrated || !lot) {
    return (
      <div className="min-h-screen bg-canvas p-6">
        <Skeleton className="h-16 w-full max-w-6xl mx-auto" />
      </div>
    );
  }

  const navItems: {
    id: VendorTab;
    label: string;
    icon: React.ElementType;
    badge?: number;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "bookings",
      label: "Bookings",
      icon: ClipboardList,
      badge: activeConfirmedCount,
    },
    { id: "space", label: "My Space", icon: Building2 },
    { id: "slots", label: "Slot Management", icon: Grid3X3 },
    { id: "earnings", label: "Earnings", icon: IndianRupee },
  ];

  return (
    <div className="min-h-screen bg-canvas text-primary flex flex-col lg:flex-row">
      {toast && (
        <div className="fixed right-4 top-4 z-50 rounded-xl border border-[#22C55E]/35 bg-surface px-4 py-2.5 text-xs font-medium text-[#22C55E] shadow-xl">
          {toast}
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-subtle bg-surface p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wider">
                <ShinyText
                  text="ParkMee Vendor"
                  color="#E85D2A"
                  shineColor="#ffffff"
                  speed={2.5}
                  shineWidth={40}
                />
              </div>
              <div className="mt-1 text-base font-bold text-primary truncate">
                {lot.name}
              </div>
            </div>
            <div className="lg:hidden">
              <ThemeToggle compact />
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-[11px] font-medium text-secondary">
              Active Lot
            </label>
            <select
              value={lot.id}
              onChange={(e) => setCurrentVendorLotId(e.target.value)}
              className="h-10 w-full rounded-xl border border-subtle bg-elevated px-2.5 text-xs text-primary outline-none focus:border-[#E85D2A]"
            >
              {lots.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.area})
                </option>
              ))}
            </select>
          </div>

          <nav className="mt-5 flex lg:flex-col gap-1.5 overflow-x-auto pb-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex min-h-[44px] shrink-0 items-center justify-between gap-2 rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#E85D2A] text-white"
                      : "text-secondary hover:bg-elevated hover:text-primary"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                        active
                          ? "bg-white text-[#E85D2A]"
                          : "bg-[#22C55E]/20 text-[#22C55E]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 hidden lg:flex flex-col gap-2.5 border-t border-subtle pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-secondary">Theme</span>
            <ThemeToggle compact />
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              resetDemoData();
              showToast("Demo data reset");
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset demo data
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="text-[#EF4444] hover:text-[#EF4444]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl">
        {/* OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-semibold tracking-tight">
                  Dashboard Overview
                </h1>
                <p className="text-xs text-secondary">
                  Live metrics for {lot.name} • {lot.area}
                </p>
              </div>
              <div className="flex items-center gap-2 lg:hidden">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    resetDemoData();
                    showToast("Demo data reset");
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <Card className="p-4">
                <div className="text-xs text-secondary">Net Payable</div>
                <div className="mt-1 text-2xl font-bold text-[#E85D2A] tabular-nums">
                  ₹{netPayable.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-secondary">Pending Payout</div>
                <div className="mt-1 text-2xl font-bold tabular-nums">
                  ₹{pendingBalance.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-secondary">Occupancy</div>
                <div className="mt-1 text-2xl font-bold tabular-nums">
                  {occupancyPct}%
                </div>
                <div className="text-[11px] text-[#22C55E] tabular-nums">
                  {freeSlots} of {totalSlots} free
                </div>
              </Card>
              <Card
                onClick={() => setTab("bookings")}
                className="p-4 cursor-pointer hover:border-strong"
              >
                <div className="text-xs text-secondary">Active Confirmed</div>
                <div className="mt-1 text-2xl font-bold text-[#22C55E] tabular-nums">
                  {activeConfirmedCount}
                </div>
                <div className="text-[11px] text-secondary">View live list →</div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-secondary">Rating</div>
                <div className="mt-1 flex items-center gap-1.5 text-2xl font-bold tabular-nums">
                  {lot.rating}
                  <Star className="h-5 w-5 fill-[#F59E0B] text-[#F59E0B]" />
                </div>
                <div className="text-[11px] text-secondary">
                  {lot.reviewCount} reviews
                </div>
              </Card>
            </div>

            <Card className="p-5">
              <h2 className="mb-3 text-base font-semibold">Recent Activity</h2>
              <div className="divide-y divide-subtle">
                {lotBookings.slice(0, 6).map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-primary">
                        {b.driverName}
                      </span>{" "}
                      <span className="text-secondary">
                        ({b.vehicle.plate}) • Slot {b.slotLabel} • {b.hours}h
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold tabular-nums">
                        ₹{b.totalAmount}
                      </span>
                      <Badge
                        tone={
                          b.status === "confirmed"
                            ? "green"
                            : b.status === "cancelled"
                              ? "red"
                              : "neutral"
                        }
                      >
                        {b.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* BOOKINGS (Read-only live list + emergency cancel) */}
        {tab === "bookings" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-semibold tracking-tight">
                  Live Bookings
                </h1>
                <p className="text-xs text-secondary">
                  Bookings confirm instantly when drivers pay. Emergency cancel
                  frees the slot and refunds 100% to the driver&apos;s wallet.
                </p>
              </div>
              <RubberSegment
                items={[
                  { value: "all", label: "All" },
                  { value: "confirmed", label: "Confirmed" },
                  { value: "completed", label: "Completed" },
                  { value: "cancelled", label: "Cancelled" },
                ]}
                value={bookingFilter}
                onChange={(val) =>
                  setBookingFilter(
                    val as "all" | "confirmed" | "completed" | "cancelled"
                  )
                }
                trackColor="var(--bg-elevated)"
                thumbColor="#E85D2A"
                textColor="var(--text-primary)"
                activeTextColor="#ffffff"
                size="sm"
                radius={10}
                equalSlots={false}
                aria-label="Filter vendor bookings"
              />
            </div>

            {filteredBookings.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="h-5 w-5" />}
                title="No bookings in this view"
                subtitle="Incoming confirmed bookings will appear here automatically."
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredBookings.map((b) => (
                  <Card key={b.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge
                          tone={
                            b.status === "confirmed"
                              ? "green"
                              : b.status === "cancelled"
                                ? "red"
                                : "neutral"
                          }
                        >
                          {b.status}
                        </Badge>
                        <h3 className="mt-2 text-base font-semibold">
                          {b.driverName}
                        </h3>
                        <p className="text-xs text-secondary tabular-nums">
                          +91 {b.driverPhone} • {b.vehicle.label} (
                          {b.vehicle.plate})
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-primary tabular-nums">
                          ₹{b.totalAmount}
                        </div>
                        <div className="text-[11px] text-secondary">
                          {b.paymentMethod}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-elevated p-2.5 text-xs">
                      <div>
                        <div className="text-secondary">Slot</div>
                        <div className="font-semibold tabular-nums">
                          {b.slotLabel}
                        </div>
                      </div>
                      <div>
                        <div className="text-secondary">Duration</div>
                        <div className="font-semibold tabular-nums">
                          {b.hours} hr{b.hours > 1 ? "s" : ""}
                        </div>
                      </div>
                      <div>
                        <div className="text-secondary">Ref</div>
                        <div className="font-mono text-[11px] truncate">
                          {b.id}
                        </div>
                      </div>
                    </div>

                    {b.status === "confirmed" && (
                      <Button
                        variant="danger"
                        size="sm"
                        className="w-full"
                        onClick={() => setCancelTargetId(b.id)}
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel booking (Emergency full refund)
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MY SPACE */}
        {tab === "space" && (
          <form onSubmit={handleSaveSpace} className="space-y-5 max-w-3xl">
            <h1 className="text-[22px] font-semibold tracking-tight">
              My Space Details
            </h1>

            <Card className="p-5 space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-secondary">
                  Parking Photos ({spacePhotos.length})
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {spacePhotos.map((src, idx) => (
                    <div
                      key={src.slice(0, 32) + idx}
                      className="relative h-28 overflow-hidden rounded-xl border border-subtle bg-elevated"
                    >
                      <img
                        src={src}
                        alt={`Lot photo ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between rounded-lg bg-black/80 px-1.5 py-1">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => movePhoto(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move photo left"
                            className="p-1 text-zinc-300 hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePhoto(idx, 1)}
                            disabled={idx === spacePhotos.length - 1}
                            aria-label="Move photo right"
                            className="p-1 text-zinc-300 hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setSpacePhotos((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label="Delete photo"
                          className="p-1 text-[#EF4444] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <label className="flex h-28 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-strong bg-elevated text-xs text-secondary hover:border-[#E85D2A] hover:text-primary">
                    <Upload className="mb-1.5 h-5 w-5" />
                    Upload photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-secondary">
                    Space Name
                  </label>
                  <input
                    type="text"
                    value={spaceName}
                    onChange={(e) => setSpaceName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-subtle bg-elevated px-3 text-sm text-primary outline-none focus:border-[#E85D2A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-secondary">
                    Opening Hours
                  </label>
                  <input
                    type="text"
                    value={spaceHours}
                    onChange={(e) => setSpaceHours(e.target.value)}
                    className="h-11 w-full rounded-xl border border-subtle bg-elevated px-3 text-sm text-primary outline-none focus:border-[#E85D2A]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-secondary">
                  Address
                </label>
                <input
                  type="text"
                  value={spaceAddress}
                  onChange={(e) => setSpaceAddress(e.target.value)}
                  className="h-11 w-full rounded-xl border border-subtle bg-elevated px-3 text-sm text-primary outline-none focus:border-[#E85D2A]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-secondary">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={spaceDesc}
                  onChange={(e) => setSpaceDesc(e.target.value)}
                  className="w-full rounded-xl border border-subtle bg-elevated p-3 text-sm text-primary outline-none focus:border-[#E85D2A]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-secondary">
                    Hourly Price (₹)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={spacePrice}
                    onChange={(e) => setSpacePrice(e.target.value)}
                    className="h-11 w-full rounded-xl border border-subtle bg-elevated px-3 text-sm text-primary outline-none focus:border-[#E85D2A] tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-secondary">
                    Peak Price (Optional ₹)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={spacePeakPrice}
                    onChange={(e) => setSpacePeakPrice(e.target.value)}
                    placeholder="e.g. 70"
                    className="h-11 w-full rounded-xl border border-subtle bg-elevated px-3 text-sm text-primary outline-none focus:border-[#E85D2A] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs text-secondary">
                  Amenities
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_AMENITIES.map((a) => {
                    const active = spaceAmenities.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() =>
                          setSpaceAmenities((prev) =>
                            prev.includes(a)
                              ? prev.filter((x) => x !== a)
                              : [...prev, a]
                          )
                        }
                        className={`min-h-[36px] rounded-full border px-3 text-xs font-medium cursor-pointer ${
                          active
                            ? "border-[#E85D2A] bg-[#E85D2A]/14 text-primary"
                            : "border-subtle bg-elevated text-secondary"
                        }`}
                      >
                        {a}
                      </button>
                    );
                  })}
                </div>
              </div>

              <SpecularButton
                type="submit"
                size="md"
                radius={12}
                tint="#E85D2A"
                tintOpacity={0.9}
                textColor="#ffffff"
                lineColor="#ffffff"
                baseColor="#E85D2A"
                intensity={0.95}
                idleIntensity={0.4}
                className="font-semibold"
              >
                Save Changes
              </SpecularButton>
            </Card>
          </form>
        )}

        {/* SLOT MANAGEMENT */}
        {tab === "slots" && (
          <div className="space-y-5">
            <div>
              <h1 className="text-[22px] font-semibold tracking-tight">
                Slot Management
              </h1>
              <p className="text-xs text-secondary tabular-nums">
                {freeSlots} free • {totalSlots - freeSlots} busy • {totalSlots}{" "}
                total bays
              </p>
            </div>

            <Card className="p-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newSlotLabel.trim()) return;
                  addSlot(lot.id, newSlotLabel, newSlotType);
                  setNewSlotLabel("");
                  showToast("Slot added");
                }}
                className="flex flex-wrap items-center gap-2.5"
              >
                <input
                  type="text"
                  value={newSlotLabel}
                  onChange={(e) => setNewSlotLabel(e.target.value)}
                  placeholder="Slot label (e.g. C1)"
                  className="h-11 w-40 rounded-xl border border-subtle bg-elevated px-3 text-sm text-primary outline-none focus:border-[#E85D2A]"
                />
                <select
                  value={newSlotType}
                  onChange={(e) =>
                    setNewSlotType(e.target.value as ParkingSlot["type"])
                  }
                  className="h-11 rounded-xl border border-subtle bg-elevated px-3 text-xs text-primary outline-none"
                >
                  <option value="car">Car</option>
                  <option value="ev">EV</option>
                  <option value="bike">Bike</option>
                </select>
                <Button type="submit">
                  <Plus className="h-4 w-4" />
                  Add Slot
                </Button>
              </form>
            </Card>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {lot.slots.map((slot) => (
                <Card key={slot.id} className="p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    {editingSlotId === slot.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editingSlotLabel.trim()) {
                            renameSlot(lot.id, slot.id, editingSlotLabel);
                          }
                          setEditingSlotId(null);
                        }}
                      >
                        <input
                          type="text"
                          value={editingSlotLabel}
                          onChange={(e) => setEditingSlotLabel(e.target.value)}
                          autoFocus
                          className="h-8 w-16 rounded-lg border border-[#E85D2A] bg-elevated px-2 text-xs text-primary outline-none"
                        />
                      </form>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="text-base font-bold tabular-nums">
                          {slot.label}
                        </span>
                        <span className="text-[10px] uppercase text-secondary">
                          {slot.type}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Rename ${slot.label}`}
                        onClick={() => {
                          setEditingSlotId(slot.id);
                          setEditingSlotLabel(slot.label);
                        }}
                        className="p-1.5 text-secondary hover:text-primary cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${slot.label}`}
                        onClick={() => removeSlot(lot.id, slot.id)}
                        className="p-1.5 text-secondary hover:text-[#EF4444] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleSlotStatus(lot.id, slot.id)}
                    className={`min-h-[40px] w-full rounded-xl border text-xs font-semibold cursor-pointer ${
                      slot.status === "free"
                        ? "border-[#22C55E]/40 bg-[#22C55E]/12 text-[#22C55E]"
                        : "border-[#EF4444]/40 bg-[#EF4444]/12 text-[#EF4444]"
                    }`}
                  >
                    {slot.status === "free"
                      ? "Free (Tap to Busy)"
                      : "Busy (Tap to Free)"}
                  </button>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* EARNINGS (Mirrors Admin payout breakdown, read-only) */}
        {tab === "earnings" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-semibold tracking-tight">
                  Earnings & Payouts
                </h1>
                <p className="text-xs text-secondary">
                  Read-only settlement breakdown synced with Admin payouts
                </p>
              </div>
              <Badge
                tone={
                  payoutStatusLabel === "Paid"
                    ? "green"
                    : payoutStatusLabel === "Partially paid"
                      ? "amber"
                      : "neutral"
                }
              >
                {payoutStatusLabel}
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <Card className="p-3.5">
                <div className="text-[11px] text-secondary">Gross Bookings</div>
                <div className="mt-1 text-lg font-bold tabular-nums">
                  ₹{grossBookings.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-3.5">
                <div className="text-[11px] text-secondary">Refunds</div>
                <div className="mt-1 text-lg font-bold text-[#EF4444] tabular-nums">
                  -₹{refundsTotal.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-3.5">
                <div className="text-[11px] text-secondary">Commission (10%)</div>
                <div className="mt-1 text-lg font-bold tabular-nums">
                  -₹{commissionAmount.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-3.5">
                <div className="text-[11px] text-secondary">Net Payable</div>
                <div className="mt-1 text-lg font-bold text-primary tabular-nums">
                  ₹{netPayable.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-3.5">
                <div className="text-[11px] text-secondary">Already Paid</div>
                <div className="mt-1 text-lg font-bold text-[#22C55E] tabular-nums">
                  ₹{alreadyPaid.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-3.5">
                <div className="text-[11px] text-secondary">Pending Balance</div>
                <div className="mt-1 text-lg font-bold text-[#E85D2A] tabular-nums">
                  ₹{pendingBalance.toLocaleString("en-IN")}
                </div>
              </Card>
            </div>

            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="text-xs text-secondary">
                  {chartRange === "daily" ? "Last 7 Days" : "Last 6 Months"}{" "}
                  Revenue (₹)
                </div>
                <RubberSegment
                  items={[
                    { value: "daily", label: "Daily" },
                    { value: "monthly", label: "Monthly" },
                  ]}
                  value={chartRange}
                  onChange={(val) => setChartRange(val as "daily" | "monthly")}
                  trackColor="var(--bg-elevated)"
                  thumbColor="#E85D2A"
                  textColor="var(--text-primary)"
                  activeTextColor="#ffffff"
                  size="sm"
                  radius={10}
                  aria-label="Chart range"
                />
              </div>
              <div className="flex h-44 items-end gap-3">
                {activeBars.map((bar) => (
                  <div
                    key={bar.label}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <div className="text-[10px] text-secondary tabular-nums">
                      ₹{bar.val >= 1000 ? `${(bar.val / 1000).toFixed(1)}k` : bar.val}
                    </div>
                    <div className="flex w-full items-end justify-center h-28">
                      <div
                        className="w-full max-w-[36px] rounded-t-lg bg-[#E85D2A]"
                        style={{
                          height: `${Math.max(10, (bar.val / maxBar) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="text-xs text-secondary">{bar.label}</div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="mb-3 text-base font-semibold">
                Payout History from Admin
              </h2>
              {lotPayouts.length === 0 ? (
                <p className="text-xs text-secondary">
                  No payouts recorded yet for this lot.
                </p>
              ) : (
                <div className="divide-y divide-subtle">
                  {lotPayouts.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-primary">
                          {p.period}
                        </div>
                        <div className="text-secondary font-mono text-[11px]">
                          Ref: {p.referenceId} •{" "}
                          {p.paidAt
                            ? new Date(p.paidAt).toLocaleDateString("en-IN")
                            : "—"}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold tabular-nums">
                          ₹{p.paidAmount.toLocaleString("en-IN")}
                        </span>
                        <Badge
                          tone={p.status === "paid" ? "green" : "amber"}
                        >
                          {p.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </main>

      {/* Emergency Cancel Modal */}
      <BottomSheet
        open={!!cancelTargetId}
        onClose={() => setCancelTargetId(null)}
        title="Emergency Cancel Booking"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-secondary">
            Cancelling this confirmed booking will immediately free the slot and
            credit a <span className="font-semibold text-primary">100% refund</span>{" "}
            to the driver&apos;s ParkMee Wallet.
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setCancelTargetId(null)}
            >
              Keep booking
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={() => {
                if (cancelTargetId) {
                  cancelBooking(cancelTargetId, "vendor");
                  showToast("Booking cancelled • Full refund sent to driver wallet");
                  setCancelTargetId(null);
                }
              }}
            >
              Confirm Cancel & Refund
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
