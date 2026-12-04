"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Car,
  ChevronDown,
  Compass,
  FastForward,
  HelpCircle,
  List,
  LogOut,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Ticket,
  Trash2,
  User,
  Wallet,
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
import BellToggle from "@/components/ui/BellToggle";
import RubberSegment from "@/components/ui/RubberSegment";
import SpecularButton from "@/components/ui/SpecularButton";
import ShinyText from "@/components/ui/ShinyText";
import { StyledMapView } from "@/components/driver/StyledMapView";
import { ParkingDetailSheet } from "@/components/driver/ParkingDetailSheet";
import { PaymentSheet } from "@/components/driver/PaymentSheet";
import { BookingTicketSheet } from "@/components/driver/BookingTicketSheet";
import { WalletView } from "@/components/driver/WalletView";
import { AssistantSheet } from "@/components/driver/AssistantSheet";
import { useHasHydrated, useParkStore } from "@/store/useParkStore";
import type { Booking, ParkingLot, Vehicle } from "@/types/parking";

const BENGALURU_LOCATIONS = [
  "Indiranagar, Bengaluru",
  "Koramangala, Bengaluru",
  "MG Road, Bengaluru",
  "HSR Layout, Bengaluru",
  "Whitefield, Bengaluru",
  "Jayanagar, Bengaluru",
  "Malleshwaram, Bengaluru",
];

const FILTERS = ["Covered", "EV Charging", "Under ₹40", "24x7", "Nearest"] as const;

export default function DriverPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();

  const {
    lots,
    users,
    bookings,
    walletTransactions,
    currentUserId,
    selectedLocation,
    timeOffsetMs,
    setSelectedLocation,
    createBooking,
    extendBooking,
    endParking,
    cancelBooking,
    fastForwardOneHour,
    topUpWallet,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    resetDemoData,
    logout,
  } = useParkStore();

  const [tab, setTab] = useState<"explore" | "bookings" | "wallet" | "profile">(
    "explore"
  );
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [locationOpen, setLocationOpen] = useState(false);
  const [loadingLots, setLoadingLots] = useState(false);

  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<{
    lot: ParkingLot;
    slotId: string;
    slotLabel: string;
    hours: number;
    startTime: string;
    vehicle: Vehicle;
  } | null>(null);

  const [bookingsSubTab, setBookingsSubTab] = useState<
    "active" | "upcoming" | "past"
  >("active");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    null
  );
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [addMoneyOpen, setAddMoneyOpen] = useState(false);

  // Profile modals
  const [vehicleSheetOpen, setVehicleSheetOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [vehType, setVehType] = useState<"car" | "bike">("car");
  const [vehLabel, setVehLabel] = useState("");
  const [vehPlate, setVehPlate] = useState("");
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    setNowMs(Date.now() + timeOffsetMs);
  }, [bookingsSubTab, bookings.length, timeOffsetMs]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? users[0],
    [users, currentUserId]
  );

  const userTxns = useMemo(
    () => walletTransactions.filter((t) => t.userId === currentUser?.id),
    [walletTransactions, currentUser]
  );

  const approvedLots = useMemo(
    () => lots.filter((l) => l.status === "approved"),
    [lots]
  );

  const filteredLots = useMemo(() => {
    let list = [...approvedLots];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.area.toLowerCase().includes(q) ||
          l.address.toLowerCase().includes(q)
      );
    }
    if (activeFilters.includes("Covered")) {
      list = list.filter((l) => l.amenities.includes("Covered"));
    }
    if (activeFilters.includes("EV Charging")) {
      list = list.filter((l) => l.amenities.includes("EV Charging"));
    }
    if (activeFilters.includes("Under ₹40")) {
      list = list.filter((l) => l.pricePerHour <= 40);
    }
    if (activeFilters.includes("24x7")) {
      list = list.filter((l) => l.amenities.includes("24x7"));
    }
    if (activeFilters.includes("Nearest")) {
      list.sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return list;
  }, [approvedLots, search, activeFilters]);

  const userBookings = useMemo(
    () => bookings.filter((b) => b.userId === currentUser?.id),
    [bookings, currentUser]
  );

  const filteredBookings = useMemo(() => {
    if (bookingsSubTab === "active") {
      return userBookings.filter(
        (b) =>
          b.status === "confirmed" &&
          new Date(b.startTime).getTime() <= nowMs + 15 * 60 * 1000
      );
    }
    if (bookingsSubTab === "upcoming") {
      return userBookings.filter(
        (b) =>
          b.status === "confirmed" &&
          new Date(b.startTime).getTime() > nowMs + 15 * 60 * 1000
      );
    }
    return userBookings.filter(
      (b) => b.status === "completed" || b.status === "cancelled"
    );
  }, [userBookings, bookingsSubTab, nowMs]);

  const selectedLot = useMemo(
    () => lots.find((l) => l.id === selectedLotId) ?? null,
    [lots, selectedLotId]
  );

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) ?? null,
    [bookings, selectedBookingId]
  );

  const toggleFilter = (f: string) => {
    setActiveFilters((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  };

  const handleSelectLocation = (loc: string) => {
    setLocationOpen(false);
    setLoadingLots(true);
    setSelectedLocation(loc);
    setTimeout(() => setLoadingLots(false), 300);
  };

  const handleCompleteBooking = (method: "Wallet" | "UPI QR") => {
    if (!pendingOrder) return;
    const created = createBooking({
      lotId: pendingOrder.lot.id,
      slotId: pendingOrder.slotId,
      vehicle: pendingOrder.vehicle,
      startTime: pendingOrder.startTime,
      hours: pendingOrder.hours,
      paymentMethod: method,
    });
    setPendingOrder(null);
    setSelectedLotId(null);
    if (created) {
      setTab("bookings");
      setBookingsSubTab("active");
      setSelectedBookingId(created.id);
      showToast(`Booking ${created.id} confirmed! Gate QR ready.`);
    }
  };

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setVehType("car");
    setVehLabel("");
    setVehPlate("");
    setVehicleSheetOpen(true);
  };

  const openEditVehicle = (v: Vehicle) => {
    setEditingVehicle(v);
    setVehType(v.type);
    setVehLabel(v.label);
    setVehPlate(v.plate);
    setVehicleSheetOpen(true);
  };

  const saveVehicleForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehLabel.trim() || !vehPlate.trim() || !currentUser) return;
    if (editingVehicle) {
      updateVehicle(currentUser.id, {
        id: editingVehicle.id,
        type: vehType,
        label: vehLabel.trim(),
        plate: vehPlate.trim().toUpperCase(),
      });
      showToast("Vehicle updated");
    } else {
      addVehicle(currentUser.id, {
        type: vehType,
        label: vehLabel.trim(),
        plate: vehPlate.trim().toUpperCase(),
      });
      showToast("Vehicle added");
    }
    setVehicleSheetOpen(false);
  };

  if (!hydrated) {
    return (
      <div className="mx-auto min-h-screen max-w-6xl bg-canvas p-6 space-y-4">
        <Skeleton className="h-14 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-52 w-full" />
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "explore", label: "Explore", icon: Compass },
    { id: "bookings", label: "Bookings", icon: Ticket },
    { id: "wallet", label: "Wallet", icon: Wallet },
    { id: "profile", label: "Profile", icon: User },
  ] as const;

  return (
    <div className="min-h-screen bg-canvas text-primary pb-20 lg:pb-8">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed right-4 top-4 z-50 rounded-xl border border-[#22C55E]/35 bg-surface px-4 py-2.5 text-xs font-medium text-[#22C55E] shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Desktop Top Navigation Bar (>=1024px) */}
      <header className="hidden lg:block sticky top-0 z-30 border-b border-subtle bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold tracking-tight">
              <ShinyText
                text="ParkMee"
                color="#E85D2A"
                shineColor="#ffffff"
                speed={2.4}
                shineWidth={40}
                softness={0.8}
              />
            </span>
            <RubberSegment
              items={navItems.map((item) => {
                const Icon = item.icon;
                return {
                  value: item.id,
                  label: item.label,
                  icon: <Icon className="h-3.5 w-3.5" />,
                };
              })}
              value={tab}
              onChange={(val) =>
                setTab(val as "explore" | "bookings" | "wallet" | "profile")
              }
              trackColor="var(--bg-elevated)"
              thumbColor="#E85D2A"
              textColor="var(--text-primary)"
              activeTextColor="#ffffff"
              size="md"
              radius={12}
              equalSlots={false}
              aria-label="Desktop Navigation"
            />
          </div>

          <div className="flex items-center gap-3">
            <SpecularButton
              type="button"
              size="sm"
              radius={12}
              tint="var(--text-primary)"
              tintOpacity={0.05}
              textColor="var(--text-primary)"
              lineColor="#E85D2A"
              baseColor="var(--border-strong)"
              intensity={0.85}
              idleIntensity={0.3}
              onClick={() => setTab("wallet")}
              className="tabular-nums font-semibold"
            >
              <Wallet className="h-3.5 w-3.5 text-[#E85D2A]" />
              ₹{currentUser?.walletBalance.toLocaleString("en-IN") ?? 0}
            </SpecularButton>
            <ThemeToggle compact />
          </div>
        </div>
      </header>

      {/* Main Responsive Container */}
      <main className="mx-auto w-full max-w-7xl px-4 pt-4 lg:px-6 lg:pt-6">
        {/* EXPLORE TAB */}
        {tab === "explore" && (
          <div className="space-y-4">
            {/* Top Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setLocationOpen(true)}
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-1 text-left cursor-pointer"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E85D2A]/14 text-[#E85D2A]">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-[11px] font-medium text-secondary">
                    Parking near
                  </div>
                  <div className="flex items-center gap-1 text-sm font-semibold text-primary">
                    <span>{selectedLocation}</span>
                    <ChevronDown className="h-4 w-4 text-secondary" />
                  </div>
                </div>
              </button>

              <div className="flex flex-1 max-w-md items-center gap-2 rounded-xl border border-subtle bg-surface/85 backdrop-blur-sm px-3 h-11 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] focus-within:border-[#E85D2A] transition-colors">
                <Search className="h-4 w-4 text-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search area, street, or lot name…"
                  className="w-full bg-transparent text-sm text-primary placeholder-muted outline-none"
                />
              </div>

              {/* Mobile/Tablet Map-List toggle (hidden on lg where split view is always shown) */}
              <div className="lg:hidden">
                <RubberSegment
                  items={[
                    {
                      value: "list",
                      label: "List",
                      icon: <List className="h-3.5 w-3.5" />,
                    },
                    {
                      value: "map",
                      label: "Map",
                      icon: <MapIcon className="h-3.5 w-3.5" />,
                    },
                  ]}
                  value={viewMode}
                  onChange={(val) => setViewMode(val as "list" | "map")}
                  trackColor="var(--bg-elevated)"
                  thumbColor="#E85D2A"
                  textColor="var(--text-primary)"
                  activeTextColor="#ffffff"
                  size="sm"
                  radius={10}
                  aria-label="Toggle list or map view"
                />
              </div>
            </div>

            {/* Filter Chips */}
            <div className="flex gap-2 overflow-x-auto pb-1.5 pt-0.5">
              {FILTERS.map((f) => {
                const active = activeFilters.includes(f);
                return (
                  <SpecularButton
                    key={f}
                    type="button"
                    size="sm"
                    radius={999}
                    tint={active ? "#E85D2A" : "var(--text-primary)"}
                    tintOpacity={active ? 0.9 : 0.04}
                    textColor={active ? "#ffffff" : "var(--text-primary)"}
                    lineColor={active ? "#ffffff" : "#E85D2A"}
                    baseColor={active ? "#E85D2A" : "var(--border-strong)"}
                    intensity={active ? 0.95 : 0.7}
                    idleIntensity={active ? 0.45 : 0.22}
                    onClick={() => toggleFilter(f)}
                    className="shrink-0 text-xs font-medium"
                  >
                    {f}
                  </SpecularButton>
                );
              })}
            </div>

            {/* Responsive Split Layout on Desktop (>=1024px) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Results List (always shown on lg, or when viewMode === 'list' on mobile/tablet) */}
              <div
                className={`lg:col-span-6 ${
                  viewMode === "map" ? "hidden lg:block" : "block"
                }`}
              >
                {loadingLots ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3">
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-48 w-full" />
                  </div>
                ) : filteredLots.length === 0 ? (
                  <EmptyState
                    icon={<MapPin className="h-5 w-5" />}
                    title="No matching parking lots"
                    subtitle="Try clearing an active filter or searching another Bengaluru area."
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSearch("");
                          setActiveFilters([]);
                        }}
                      >
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3">
                    {filteredLots.map((lot) => {
                      const freeCount = lot.slots.filter(
                        (s) => s.status === "free"
                      ).length;
                      return (
                        <Card
                          key={lot.id}
                          onClick={() => setSelectedLotId(lot.id)}
                          className="overflow-hidden transition-colors hover:border-strong cursor-pointer flex flex-col sm:flex-row lg:flex-row"
                        >
                          <div className="relative h-36 sm:h-auto sm:w-44 shrink-0 bg-elevated">
                            <img
                              src={lot.photos[0]}
                              alt={lot.name}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute left-2.5 top-2.5 rounded-full bg-black/80 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                              {lot.distanceKm} km
                            </div>
                          </div>
                          <div className="flex flex-1 flex-col justify-between p-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-[15px] font-semibold text-primary">
                                  {lot.name}
                                </h3>
                                <p className="text-xs text-secondary">
                                  {lot.area}
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-base font-bold text-primary tabular-nums">
                                  ₹{lot.pricePerHour}
                                </span>
                                <span className="text-xs text-secondary">
                                  /hr
                                </span>
                              </div>
                            </div>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                              <Badge tone={freeCount > 0 ? "green" : "red"}>
                                {freeCount > 0
                                  ? `${freeCount} slots free`
                                  : "Full"}
                              </Badge>
                              <div className="flex items-center gap-1 text-xs text-secondary">
                                <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                                <span className="font-semibold text-primary tabular-nums">
                                  {lot.rating}
                                </span>
                                <span>• {lot.amenities.slice(0, 2).join(", ")}</span>
                              </div>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Map (always shown on lg sticky right column, or when viewMode === 'map' on mobile/tablet) */}
              <div
                className={`lg:col-span-6 ${
                  viewMode === "map" ? "block" : "hidden lg:block"
                }`}
              >
                <div className="lg:sticky lg:top-24">
                  <StyledMapView
                    lots={filteredLots}
                    selectedLotId={selectedLotId}
                    onSelectLot={(lot) => setSelectedLotId(lot.id)}
                    className="h-[380px] lg:h-[calc(100vh-190px)]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BOOKINGS TAB */}
        {tab === "bookings" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-[22px] font-semibold tracking-tight">
                Your Bookings
              </h1>
              <RubberSegment
                items={[
                  { value: "active", label: "Active" },
                  { value: "upcoming", label: "Upcoming" },
                  { value: "past", label: "Past" },
                ]}
                value={bookingsSubTab}
                onChange={(val) =>
                  setBookingsSubTab(val as "active" | "upcoming" | "past")
                }
                trackColor="var(--bg-elevated)"
                thumbColor="#E85D2A"
                textColor="var(--text-primary)"
                activeTextColor="#ffffff"
                size="md"
                radius={10}
                className="w-full sm:w-auto"
                aria-label="Bookings filter"
              />
            </div>

            {filteredBookings.length === 0 ? (
              <EmptyState
                icon={<Ticket className="h-5 w-5" />}
                title={`No ${bookingsSubTab} bookings`}
                subtitle="Book a parking slot from Explore to get your instant Gate QR ticket."
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setTab("explore")}
                  >
                    Find parking
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredBookings.map((b: Booking) => {
                  const tone =
                    b.status === "confirmed"
                      ? "green"
                      : b.status === "cancelled"
                        ? "red"
                        : "neutral";
                  const label =
                    b.status === "confirmed"
                      ? "Confirmed"
                      : b.status === "cancelled"
                        ? "Cancelled • Refunded"
                        : "Completed";
                  return (
                    <Card
                      key={b.id}
                      onClick={() => setSelectedBookingId(b.id)}
                      className="p-4 hover:border-strong cursor-pointer flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-mono text-secondary">
                            {b.id} • Slot {b.slotLabel}
                          </div>
                          <h3 className="mt-0.5 text-[15px] font-semibold text-primary">
                            {b.lotName}
                          </h3>
                          <p className="text-xs text-secondary">
                            {new Date(b.startTime).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                            })}{" "}
                            • {b.vehicle.plate}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-primary tabular-nums">
                            ₹{b.totalAmount}
                          </div>
                          <div className="text-[11px] text-secondary tabular-nums">
                            {b.hours} hr{b.hours > 1 ? "s" : ""}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-subtle pt-3">
                        <Badge tone={tone}>{label}</Badge>
                        {b.status === "confirmed" ? (
                          <span className="text-xs font-semibold text-[#E85D2A]">
                            View ticket →
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLotId(b.lotId);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#E85D2A] hover:underline cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Book again
                          </button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* WALLET TAB */}
        {tab === "wallet" && currentUser && (
          <WalletView
            balance={currentUser.walletBalance}
            transactions={userTxns}
            addMoneyOpen={addMoneyOpen}
            onOpenAddMoney={() => setAddMoneyOpen(true)}
            onCloseAddMoney={() => setAddMoneyOpen(false)}
            onTopUpSuccess={(amt, ref) => {
              topUpWallet(currentUser.id, amt, ref);
              showToast(`₹${amt} credited to Wallet`);
            }}
          />
        )}

        {/* PROFILE TAB */}
        {tab === "profile" && currentUser && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <Card className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E85D2A]/15 text-[#E85D2A]">
                    <User className="h-6 w-6" />
                  </div>
                  <div>
                    <h1 className="text-lg font-semibold text-primary">
                      {currentUser.name}
                    </h1>
                    <p className="text-xs text-secondary tabular-nums">
                      +91 {currentUser.phone} • {currentUser.area}
                    </p>
                  </div>
                </div>
                <ThemeToggle compact />
              </Card>

              {/* Wallet Quick Card */}
              <Card
                onClick={() => setTab("wallet")}
                className="p-4 flex items-center justify-between cursor-pointer hover:border-strong"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E85D2A]/14 text-[#E85D2A]">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs text-secondary">ParkMee Wallet</div>
                    <div className="text-base font-bold text-primary tabular-nums">
                      ₹{currentUser.walletBalance.toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#E85D2A]">
                  Manage →
                </span>
              </Card>

              {/* Saved Vehicles */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-primary">
                    Saved Vehicles
                  </h2>
                  <Button size="sm" variant="secondary" onClick={openAddVehicle}>
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
                <div className="space-y-2">
                  {currentUser.vehicles.map((v) => (
                    <Card
                      key={v.id}
                      className="flex items-center justify-between p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <Car className="h-4 w-4 text-secondary" />
                        <div>
                          <div className="text-xs font-semibold text-primary">
                            {v.label}
                          </div>
                          <div className="text-[11px] text-secondary tabular-nums">
                            {v.plate} • {v.type.toUpperCase()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Edit ${v.label}`}
                          onClick={() => openEditVehicle(v)}
                          className="flex h-10 w-10 items-center justify-center rounded-lg text-secondary hover:bg-elevated hover:text-primary cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {currentUser.vehicles.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Delete ${v.label}`}
                            onClick={() => {
                              deleteVehicle(currentUser.id, v.id);
                              showToast("Vehicle removed");
                            }}
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-secondary hover:bg-[#EF4444]/15 hover:text-[#EF4444] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-6">
              {/* Demo Tools & Preferences */}
              <Card className="divide-y divide-subtle">
                <div className="flex min-h-[54px] items-center justify-between px-4 py-2">
                  <span className="text-xs font-medium text-primary">
                    Appearance
                  </span>
                  <ThemeToggle />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const moved = fastForwardOneHour();
                    showToast(
                      moved > 0
                        ? `Fast-forwarded +1 hr • ${moved} booking(s) moved to Past`
                        : "Fast-forwarded +1 hr"
                    );
                  }}
                  className="flex min-h-[50px] w-full items-center justify-between px-4 text-xs font-medium text-primary hover:bg-elevated/60 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <FastForward className="h-4 w-4 text-[#E85D2A]" />
                    Fast-forward 1 hour (Demo tool)
                  </span>
                  <span className="text-secondary tabular-nums">
                    +{Math.round(timeOffsetMs / 3600000)}h offset
                  </span>
                </button>
                <div className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-2 text-xs font-medium text-primary">
                  <span>Booking & Gate Alerts</span>
                  <BellToggle
                    offLabel="Alerts off"
                    onLabel="Alerts on"
                    size="sm"
                    radius={18}
                    color="var(--text-primary)"
                    background="var(--bg-elevated)"
                    onColor="#ffffff"
                    onBackground="#E85D2A"
                    badgeColor="#22C55E"
                    count={
                      userBookings.filter((b) => b.status === "confirmed")
                        .length
                    }
                    badge
                    waves
                    pressed={notifEnabled}
                    onChange={(next) => {
                      setNotifEnabled(next);
                      showToast(
                        next
                          ? "Booking & gate alerts enabled"
                          : "Booking & gate alerts muted"
                      );
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="flex min-h-[50px] w-full items-center justify-between px-4 text-xs font-medium text-primary cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <HelpCircle className="h-4 w-4 text-secondary" />
                    Help & Support
                  </span>
                  <span className="text-secondary">→</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    showToast("Demo data reset to defaults");
                  }}
                  className="flex min-h-[50px] w-full items-center justify-between px-4 text-xs font-medium text-primary cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <RotateCcw className="h-4 w-4 text-secondary" />
                    Reset demo data
                  </span>
                  <span className="text-secondary">Restore seed</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                  className="flex min-h-[50px] w-full items-center justify-between px-4 text-xs font-medium text-[#EF4444] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <LogOut className="h-4 w-4" />
                    Logout / Switch Role
                  </span>
                </button>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* Floating AI Assistant Button */}
      <button
        type="button"
        onClick={() => setAssistantOpen((o) => !o)}
        aria-label="Open Parking Assistant"
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-strong bg-surface text-primary shadow-xl hover:border-[#E85D2A] hover:text-[#E85D2A] cursor-pointer"
      >
        <MessageSquare className="h-5 w-5" />
      </button>

      {/* Mobile & Tablet Bottom Navigation Bar (<1024px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-30 grid grid-cols-4 border-t border-subtle bg-surface/95 backdrop-blur-sm lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
                active ? "text-[#E85D2A]" : "text-secondary"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Change Location Modal/Sheet */}
      <BottomSheet
        open={locationOpen}
        onClose={() => setLocationOpen(false)}
        title="Select Area in Bengaluru"
      >
        <div className="space-y-2">
          {BENGALURU_LOCATIONS.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => handleSelectLocation(loc)}
              className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-4 text-sm font-medium cursor-pointer ${
                selectedLocation === loc
                  ? "border-[#E85D2A] bg-[#E85D2A]/12 text-primary"
                  : "border-subtle bg-elevated text-secondary hover:text-primary"
              }`}
            >
              <span>{loc}</span>
              {selectedLocation === loc && (
                <span className="h-2 w-2 rounded-full bg-[#E85D2A]" />
              )}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Lot Detail Modal/Sheet */}
      <ParkingDetailSheet
        lot={selectedLot}
        vehicles={currentUser?.vehicles ?? []}
        onClose={() => setSelectedLotId(null)}
        onProceedToPay={(payload) => setPendingOrder(payload)}
      />

      {/* Payment Modal/Sheet (Wallet + UPI QR) */}
      <PaymentSheet
        pendingOrder={pendingOrder}
        walletBalance={currentUser?.walletBalance ?? 0}
        onClose={() => setPendingOrder(null)}
        onPayWithWallet={() => handleCompleteBooking("Wallet")}
        onPayWithQr={() => handleCompleteBooking("UPI QR")}
        onOpenAddMoney={() => {
          setPendingOrder(null);
          setTab("wallet");
          setAddMoneyOpen(true);
        }}
      />

      {/* Booking Ticket Modal/Sheet */}
      <BookingTicketSheet
        booking={selectedBooking}
        timeOffsetMs={timeOffsetMs}
        onClose={() => setSelectedBookingId(null)}
        onExtend={(id, hrs) => {
          extendBooking(id, hrs);
          showToast(`Extended booking by +${hrs} hr`);
        }}
        onEndParking={(id) => {
          endParking(id);
          showToast("Parking ended • Slot freed & moved to Past");
        }}
        onCancel={(id) => {
          cancelBooking(id, "driver");
          showToast("Booking cancelled • Refund credited to Wallet");
        }}
        onBookAgain={(lotId) => {
          setTab("explore");
          setSelectedLotId(lotId);
        }}
      />

      {/* Assistant */}
      <AssistantSheet
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />

      {/* Add/Edit Vehicle */}
      <BottomSheet
        open={vehicleSheetOpen}
        onClose={() => setVehicleSheetOpen(false)}
        title={editingVehicle ? "Edit Vehicle" : "Add Vehicle"}
      >
        <form onSubmit={saveVehicleForm} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(["car", "bike"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setVehType(t)}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold uppercase cursor-pointer ${
                  vehType === t
                    ? "border-[#E85D2A] bg-[#E85D2A]/14 text-primary"
                    : "border-subtle bg-elevated text-secondary"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div>
            <label className="mb-1 block text-xs text-secondary">
              Vehicle Model
            </label>
            <input
              type="text"
              required
              value={vehLabel}
              onChange={(e) => setVehLabel(e.target.value)}
              placeholder="e.g. Hyundai Creta"
              className="h-11 w-full rounded-xl border border-subtle bg-elevated px-3 text-sm text-primary outline-none focus:border-[#E85D2A]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-secondary">
              Registration Plate
            </label>
            <input
              type="text"
              required
              value={vehPlate}
              onChange={(e) => setVehPlate(e.target.value)}
              placeholder="e.g. KA 03 MN 4821"
              className="h-11 w-full rounded-xl border border-subtle bg-elevated px-3 text-sm uppercase text-primary outline-none focus:border-[#E85D2A]"
            />
          </div>
          <Button type="submit" className="w-full" size="lg">
            Save Vehicle
          </Button>
        </form>
      </BottomSheet>

      {/* Help */}
      <BottomSheet
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Help & Support"
      >
        <div className="space-y-3 text-xs leading-relaxed text-secondary">
          <p className="text-primary font-medium">
            Instant Confirmation & Wallet Refunds
          </p>
          <p>
            • All bookings confirm immediately after Wallet or UPI QR payment.
            <br />• Cancelling 30+ mins before start gives a 100% Wallet refund;
            within 30 mins incurs a 20% fee.
            <br />• Support: 24x7 Bengaluru Ops Desk (+91 80 4123 9000).
          </p>
        </div>
      </BottomSheet>
    </div>
  );
}
