"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Download,
  IndianRupee,
  LogOut,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Skeleton,
} from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import RubberSegment from "@/components/ui/RubberSegment";
import SpecularButton from "@/components/ui/SpecularButton";
import ShinyText from "@/components/ui/ShinyText";
import { useHasHydrated, useParkStore } from "@/store/useParkStore";
import type { AppUser, BookingStatus, ParkingLot } from "@/types/parking";

type AdminTab = "revenue" | "users" | "vendors" | "bookings" | "insights";

export default function AdminPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();

  const {
    lots,
    users,
    bookings,
    payouts,
    setLotStatus,
    recordVendorPayout,
    resetDemoData,
    logout,
  } = useParkStore();

  const [tab, setTab] = useState<AdminTab>("revenue");
  const [revRange, setRevRange] = useState<"daily" | "weekly" | "monthly">(
    "monthly"
  );
  const [userSearch, setUserSearch] = useState("");
  const [userSort, setUserSort] = useState<"spend" | "bookings" | "joinDate">(
    "spend"
  );
  const [drawerUser, setDrawerUser] = useState<AppUser | null>(null);
  const [bookingFilter, setBookingFilter] = useState<"all" | BookingStatus>(
    "all"
  );
  const [toast, setToast] = useState<string | null>(null);

  // Vendor Payout Detail Drawer State
  const [payoutLotId, setPayoutLotId] = useState<string | null>(null);
  const [payoutRange, setPayoutRange] = useState<"week" | "month" | "custom">(
    "month"
  );
  const [customStart, setCustomStart] = useState("2026-11-01");
  const [customEnd, setCustomEnd] = useState("2026-12-31");
  const [itemSearch, setItemSearch] = useState("");
  const [itemSort, setItemSort] = useState<"date" | "amount">("date");

  // Pay Vendor Confirmation Modal State (only inside detail view)
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payAmountInput, setPayAmountInput] = useState("");
  const [payRefInput, setPayRefInput] = useState("");
  const [paySuccess, setPaySuccess] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const validBookings = useMemo(
    () =>
      bookings.filter(
        (b) => b.status === "confirmed" || b.status === "completed"
      ),
    [bookings]
  );

  const grossRevenue = useMemo(
    () => validBookings.reduce((sum, b) => sum + b.totalAmount, 0),
    [validBookings]
  );
  const commission = Math.round(grossRevenue * 0.1);
  const netPayable = grossRevenue - commission;

  const userRows = useMemo(() => {
    const rows = users.map((u) => {
      const uBookings = bookings.filter((b) => b.userId === u.id);
      const totalSpend = uBookings
        .filter((b) => b.status === "confirmed" || b.status === "completed")
        .reduce((s, b) => s + b.totalAmount, 0);
      return {
        ...u,
        totalBookings: uBookings.length,
        totalSpend,
      };
    });

    const filtered = userSearch.trim()
      ? rows.filter(
          (r) =>
            r.name.toLowerCase().includes(userSearch.toLowerCase()) ||
            r.area.toLowerCase().includes(userSearch.toLowerCase()) ||
            r.phone.includes(userSearch)
        )
      : rows;

    return filtered.sort((a, b) => {
      if (userSort === "spend") return b.totalSpend - a.totalSpend;
      if (userSort === "bookings") return b.totalBookings - a.totalBookings;
      return b.joinDate.localeCompare(a.joinDate);
    });
  }, [users, bookings, userSearch, userSort]);

  const filteredBookings = useMemo(() => {
    if (bookingFilter === "all") return bookings;
    return bookings.filter((b) => b.status === bookingFilter);
  }, [bookings, bookingFilter]);

  // Compute per-vendor financial summary
  const vendorFinancials = useMemo(() => {
    return lots.map((lot) => {
      const lBookings = bookings.filter((b) => b.lotId === lot.id);
      const gross = lBookings.reduce((s, b) => s + b.totalAmount, 0);
      const refunds = lBookings
        .filter((b) => b.status === "cancelled")
        .reduce((s, b) => s + (b.refundAmount ?? b.totalAmount), 0);
      const effective = Math.max(0, gross - refunds);
      const comm = Math.round(effective * 0.1);
      const net = effective - comm;
      const lPayouts = payouts.filter((p) => p.lotId === lot.id);
      const paid = lPayouts.reduce((s, p) => s + p.paidAmount, 0);
      const pending = Math.max(0, net - paid);
      const payoutStatus: "Unpaid" | "Partially paid" | "Paid" =
        paid === 0 ? "Unpaid" : pending === 0 ? "Paid" : "Partially paid";
      return {
        lot,
        gross,
        comm,
        refunds,
        net,
        paid,
        pending,
        payoutStatus,
        lPayouts,
      };
    });
  }, [lots, bookings, payouts]);

  const detailVendor = useMemo(
    () => vendorFinancials.find((v) => v.lot.id === payoutLotId) ?? null,
    [vendorFinancials, payoutLotId]
  );

  // Itemised bookings inside Vendor Payout Detail
  const detailBookings = useMemo(() => {
    if (!detailVendor) return [];
    const nowRef = new Date("2026-12-04T00:00:00.000Z").getTime();
    let list = bookings.filter((b) => b.lotId === detailVendor.lot.id);

    if (payoutRange === "week") {
      const weekAgo = nowRef - 7 * 24 * 3600000;
      list = list.filter((b) => new Date(b.createdAt).getTime() >= weekAgo);
    } else if (payoutRange === "month") {
      const monthAgo = nowRef - 30 * 24 * 3600000;
      list = list.filter((b) => new Date(b.createdAt).getTime() >= monthAgo);
    } else {
      const start = new Date(customStart).getTime();
      const end = new Date(customEnd).getTime() + 86400000;
      list = list.filter((b) => {
        const t = new Date(b.createdAt).getTime();
        return t >= start && t <= end;
      });
    }

    if (itemSearch.trim()) {
      const q = itemSearch.toLowerCase();
      list = list.filter(
        (b) =>
          b.id.toLowerCase().includes(q) ||
          b.driverName.toLowerCase().includes(q) ||
          b.slotLabel.toLowerCase().includes(q)
      );
    }

    return [...list].sort((a, b) =>
      itemSort === "amount"
        ? b.totalAmount - a.totalAmount
        : b.createdAt.localeCompare(a.createdAt)
    );
  }, [
    detailVendor,
    bookings,
    payoutRange,
    customStart,
    customEnd,
    itemSearch,
    itemSort,
  ]);

  const detailPeriodTotals = useMemo(() => {
    const gross = detailBookings.reduce((s, b) => s + b.totalAmount, 0);
    const refunds = detailBookings
      .filter((b) => b.status === "cancelled")
      .reduce((s, b) => s + (b.refundAmount ?? b.totalAmount), 0);
    const effective = Math.max(0, gross - refunds);
    const comm = Math.round(effective * 0.1);
    const net = effective - comm;
    return { count: detailBookings.length, gross, refunds, comm, net };
  }, [detailBookings]);

  const repeatUsersCount = useMemo(
    () =>
      users.filter((u) => bookings.filter((b) => b.userId === u.id).length > 1)
        .length,
    [users, bookings]
  );
  const repeatRate = Math.round(
    (repeatUsersCount / Math.max(users.length, 1)) * 100
  );
  const cancelledCount = bookings.filter((b) => b.status === "cancelled").length;
  const refundRate = Math.round(
    (cancelledCount / Math.max(bookings.length, 1)) * 100
  );

  const topLocations = useMemo(() => {
    return lots
      .map((l) => {
        const rev = validBookings
          .filter((b) => b.lotId === l.id)
          .reduce((s, b) => s + b.totalAmount, 0);
        const busy = l.slots.filter((s) => s.status === "busy").length;
        const occ = Math.round((busy / Math.max(l.slots.length, 1)) * 100);
        return { id: l.id, name: l.name, area: l.area, rev, occ };
      })
      .sort((a, b) => b.rev - a.rev);
  }, [lots, validBookings]);

  const peakHours = [
    { hour: "09:00", load: 62 },
    { hour: "11:00", load: 74 },
    { hour: "13:00", load: 58 },
    { hour: "17:00", load: 81 },
    { hour: "19:00", load: 94 },
    { hour: "21:00", load: 78 },
  ];

  const revSeries =
    revRange === "daily"
      ? [
          { label: "Mon", val: 3100 },
          { label: "Tue", val: 3650 },
          { label: "Wed", val: 3420 },
          { label: "Thu", val: 4180 },
          { label: "Fri", val: 5120 },
          { label: "Sat", val: 6240 },
          { label: "Sun", val: 4890 },
        ]
      : revRange === "weekly"
        ? [
            { label: "W1", val: 18400 },
            { label: "W2", val: 21200 },
            { label: "W3", val: 23900 },
            { label: "W4", val: grossRevenue },
          ]
        : [
            { label: "Sep", val: 64200 },
            { label: "Oct", val: 72800 },
            { label: "Nov", val: 81500 },
            { label: "Dec", val: grossRevenue + 14200 },
          ];
  const maxRev = Math.max(...revSeries.map((r) => r.val), 1);

  const exportCsv = (filename: string, rows: typeof bookings) => {
    const header = "ID,Date,Driver,Slot,Hours,Amount,Commission,Refund,Share\n";
    const body = rows
      .map((b) => {
        const ref = b.status === "cancelled" ? b.refundAmount ?? b.totalAmount : 0;
        const eff = Math.max(0, b.totalAmount - ref);
        const comm = Math.round(eff * 0.1);
        const share = eff - comm;
        return `${b.id},${b.createdAt.slice(0, 10)},"${b.driverName}",${b.slotLabel},${b.hours},${b.totalAmount},${comm},${ref},${share}`;
      })
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filename}`);
  };

  const openPayModal = (lot: ParkingLot, pending: number) => {
    setPayAmountInput(String(pending));
    setPayRefInput(`NEFT${Date.now().toString().slice(-8)}`);
    setPaySuccess(false);
    setPayModalOpen(true);
  };

  const handleConfirmPayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailVendor) return;
    const maxPayable = detailVendor.pending;
    const amt = Math.min(maxPayable, Math.max(1, Number(payAmountInput) || 0));
    if (amt <= 0 || !payRefInput.trim()) return;

    recordVendorPayout({
      vendorId: detailVendor.lot.vendorId,
      lotId: detailVendor.lot.id,
      lotName: detailVendor.lot.name,
      period:
        payoutRange === "week"
          ? "This Week"
          : payoutRange === "month"
            ? "This Month"
            : `${customStart} to ${customEnd}`,
      grossAmount: detailVendor.gross,
      commissionAmount: detailVendor.comm,
      refundsAmount: detailVendor.refunds,
      netAmount: detailVendor.net,
      paidAmount: amt,
      status: amt >= maxPayable ? "paid" : "partial",
      referenceId: payRefInput.trim().toUpperCase(),
    });
    setPaySuccess(true);
    showToast(`Recorded ₹${amt.toLocaleString("en-IN")} payout`);
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-canvas p-6">
        <Skeleton className="h-16 w-full max-w-6xl mx-auto" />
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: "revenue", label: "Revenue", icon: IndianRupee },
    { id: "users", label: "Users", icon: Users },
    { id: "vendors", label: "Vendors", icon: Building2 },
    { id: "bookings", label: "Bookings", icon: ClipboardList },
    { id: "insights", label: "Insights", icon: BarChart3 },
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
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider">
                <ShinyText
                  text="ParkMee Admin"
                  color="#E85D2A"
                  shineColor="#ffffff"
                  speed={2.5}
                  shineWidth={40}
                />
              </div>
              <div className="mt-1 text-base font-bold">Bengaluru Ops</div>
            </div>
            <div className="lg:hidden">
              <ThemeToggle compact />
            </div>
          </div>

          <nav className="mt-5 flex lg:flex-col gap-1.5 overflow-x-auto pb-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setPayoutLotId(null);
                  }}
                  className={`flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#E85D2A] text-white"
                      : "text-secondary hover:bg-elevated hover:text-primary"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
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
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl space-y-6">
        <div className="flex justify-end gap-2 lg:hidden">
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

        {/* REVENUE */}
        {tab === "revenue" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-semibold tracking-tight">
                  Platform Revenue
                </h1>
                <p className="text-xs text-secondary">
                  Live totals synced across Driver bookings & Vendor payouts
                </p>
              </div>
              <RubberSegment
                items={[
                  { value: "daily", label: "Daily" },
                  { value: "weekly", label: "Weekly" },
                  { value: "monthly", label: "Monthly" },
                ]}
                value={revRange}
                onChange={(val) =>
                  setRevRange(val as "daily" | "weekly" | "monthly")
                }
                trackColor="var(--bg-elevated)"
                thumbColor="#E85D2A"
                textColor="var(--text-primary)"
                activeTextColor="#ffffff"
                size="md"
                radius={10}
                aria-label="Revenue range"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-5">
                <div className="text-xs text-secondary">Gross Revenue</div>
                <div className="mt-1 text-[28px] font-bold tabular-nums">
                  ₹{grossRevenue.toLocaleString("en-IN")}
                </div>
                <div className="mt-1 text-[11px] text-[#22C55E] tabular-nums">
                  {validBookings.length} confirmed & completed bookings
                </div>
              </Card>
              <Card className="p-5">
                <div className="text-xs text-secondary">
                  Platform Commission (10%)
                </div>
                <div className="mt-1 text-[28px] font-bold text-[#E85D2A] tabular-nums">
                  ₹{commission.toLocaleString("en-IN")}
                </div>
                <div className="mt-1 text-[11px] text-secondary">
                  Retained marketplace fee
                </div>
              </Card>
              <Card className="p-5">
                <div className="text-xs text-secondary">
                  Net Payable to Vendors
                </div>
                <div className="mt-1 text-[28px] font-bold tabular-nums">
                  ₹{netPayable.toLocaleString("en-IN")}
                </div>
                <div className="mt-1 text-[11px] text-secondary">
                  90% vendor share
                </div>
              </Card>
            </div>

            <Card className="p-5">
              <div className="mb-4 text-sm font-semibold capitalize">
                {revRange} Revenue Trend
              </div>
              <div className="flex h-52 items-end gap-4">
                {revSeries.map((pt) => (
                  <div
                    key={pt.label}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <span className="text-[11px] text-secondary tabular-nums">
                      ₹{pt.val >= 1000 ? `${(pt.val / 1000).toFixed(1)}k` : pt.val}
                    </span>
                    <div className="flex h-36 w-full items-end justify-center">
                      <div
                        className="w-full max-w-[44px] rounded-t-lg bg-[#E85D2A]"
                        style={{
                          height: `${Math.max(12, (pt.val / maxRev) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="text-xs text-secondary">{pt.label}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* USERS */}
        {tab === "users" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-[22px] font-semibold tracking-tight">
                Customers ({userRows.length})
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex h-10 items-center gap-2 rounded-xl border border-subtle bg-surface px-3">
                  <Search className="h-4 w-4 text-muted" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, phone, area…"
                    className="w-44 bg-transparent text-xs text-primary outline-none"
                  />
                </div>
                <select
                  value={userSort}
                  onChange={(e) =>
                    setUserSort(
                      e.target.value as "spend" | "bookings" | "joinDate"
                    )
                  }
                  className="h-10 rounded-xl border border-subtle bg-surface px-3 text-xs text-primary outline-none"
                >
                  <option value="spend">Sort: Total Spend</option>
                  <option value="bookings">Sort: Bookings</option>
                  <option value="joinDate">Sort: Join Date</option>
                </select>
              </div>
            </div>

            <Card className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-subtle text-secondary">
                  <tr>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Wallet</th>
                    <th className="px-4 py-3 font-medium">Bookings</th>
                    <th className="px-4 py-3 font-medium">Total Spend</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle">
                  {userRows.map((u) => (
                    <tr
                      key={u.id}
                      onClick={() => setDrawerUser(u)}
                      className="hover:bg-elevated cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-primary">
                          {u.name}
                        </div>
                        <div className="text-[11px] text-secondary tabular-nums">
                          +91 {u.phone} • {u.area}
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        ₹{u.walletBalance}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {u.totalBookings}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        ₹{u.totalSpend.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-secondary tabular-nums">
                        {u.joinDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        )}

        {/* VENDORS LIST OR PAYOUT DETAIL VIEW */}
        {tab === "vendors" && !detailVendor && (
          <div className="space-y-5">
            <div>
              <h1 className="text-[22px] font-semibold tracking-tight">
                Vendors & Payouts
              </h1>
              <p className="text-xs text-secondary">
                Select “View payout details” to inspect itemised bookings and
                settle vendor balances.
              </p>
            </div>

            <Card className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-subtle text-secondary">
                  <tr>
                    <th className="px-4 py-3 font-medium">Vendor / Lot</th>
                    <th className="px-4 py-3 font-medium">Gross</th>
                    <th className="px-4 py-3 font-medium">Commission</th>
                    <th className="px-4 py-3 font-medium">Refunds</th>
                    <th className="px-4 py-3 font-medium">Net Payable</th>
                    <th className="px-4 py-3 font-medium">Paid</th>
                    <th className="px-4 py-3 font-medium">Pending</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle">
                  {vendorFinancials.map((vf) => (
                    <tr key={vf.lot.id} className="hover:bg-elevated/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-primary">
                          {vf.lot.name}
                        </div>
                        <div className="text-[11px] text-secondary">
                          {vf.lot.area} • {vf.lot.status}
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        ₹{vf.gross.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-secondary">
                        ₹{vf.comm.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#EF4444]">
                        ₹{vf.refunds.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        ₹{vf.net.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#22C55E]">
                        ₹{vf.paid.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 font-bold tabular-nums text-[#E85D2A]">
                        ₹{vf.pending.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            vf.payoutStatus === "Paid"
                              ? "green"
                              : vf.payoutStatus === "Partially paid"
                                ? "amber"
                                : "neutral"
                          }
                        >
                          {vf.payoutStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setPayoutLotId(vf.lot.id)}
                          >
                            View payout details
                          </Button>
                          {vf.lot.status !== "approved" ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setLotStatus(vf.lot.id, "approved");
                                showToast(`${vf.lot.name} approved`);
                              }}
                            >
                              Approve
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-[#EF4444]"
                              onClick={() => {
                                setLotStatus(vf.lot.id, "suspended");
                                showToast(`${vf.lot.name} suspended`);
                              }}
                            >
                              Suspend
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        )}

        {/* VENDOR PAYOUT DETAIL VIEW */}
        {tab === "vendors" && detailVendor && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => setPayoutLotId(null)}
                  className="mb-1 text-xs font-semibold text-[#E85D2A] hover:underline cursor-pointer"
                >
                  ← Back to all vendors
                </button>
                <h1 className="text-[22px] font-semibold tracking-tight">
                  {detailVendor.lot.name} — Payout Details
                </h1>
                <p className="text-xs text-secondary">
                  {detailVendor.lot.area} • Overall Pending: ₹
                  {detailVendor.pending.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  tone={
                    detailVendor.payoutStatus === "Paid"
                      ? "green"
                      : detailVendor.payoutStatus === "Partially paid"
                        ? "amber"
                        : "neutral"
                  }
                >
                  {detailVendor.payoutStatus}
                </Badge>
                <SpecularButton
                  size="sm"
                  radius={12}
                  tint="#E85D2A"
                  tintOpacity={0.9}
                  textColor="#ffffff"
                  lineColor="#ffffff"
                  baseColor="#E85D2A"
                  intensity={0.95}
                  idleIntensity={0.35}
                  disabled={detailVendor.pending <= 0}
                  onClick={() =>
                    openPayModal(detailVendor.lot, detailVendor.pending)
                  }
                  className="font-semibold"
                >
                  Pay vendor (₹{detailVendor.pending.toLocaleString("en-IN")})
                </SpecularButton>
              </div>
            </div>

            {/* Date range selector */}
            <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
              <RubberSegment
                items={[
                  { value: "week", label: "This week" },
                  { value: "month", label: "This month" },
                  { value: "custom", label: "Custom" },
                ]}
                value={payoutRange}
                onChange={(val) =>
                  setPayoutRange(val as "week" | "month" | "custom")
                }
                trackColor="var(--bg-elevated)"
                thumbColor="#E85D2A"
                textColor="var(--text-primary)"
                activeTextColor="#ffffff"
                size="md"
                radius={10}
                aria-label="Payout date range"
              />
              {payoutRange === "custom" && (
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="h-9 rounded-lg border border-subtle bg-elevated px-2 text-primary"
                  />
                  <span className="text-secondary">to</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="h-9 rounded-lg border border-subtle bg-elevated px-2 text-primary"
                  />
                </div>
              )}
            </Card>

            {/* Period Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <Card className="p-4">
                <div className="text-[11px] text-secondary">Period Gross</div>
                <div className="mt-1 text-lg font-bold tabular-nums">
                  ₹{detailPeriodTotals.gross.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] text-secondary">Bookings</div>
                <div className="mt-1 text-lg font-bold tabular-nums">
                  {detailPeriodTotals.count}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] text-secondary">
                  Commission (10%)
                </div>
                <div className="mt-1 text-lg font-bold tabular-nums">
                  -₹{detailPeriodTotals.comm.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] text-secondary">
                  Refunds & Adj.
                </div>
                <div className="mt-1 text-lg font-bold text-[#EF4444] tabular-nums">
                  -₹{detailPeriodTotals.refunds.toLocaleString("en-IN")}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-[11px] text-secondary">Net Payable</div>
                <div className="mt-1 text-lg font-bold text-[#22C55E] tabular-nums">
                  ₹{detailPeriodTotals.net.toLocaleString("en-IN")}
                </div>
              </Card>
            </div>

            {/* Itemised Booking Table */}
            <Card className="p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">
                  Itemised Bookings ({detailBookings.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex h-9 items-center gap-2 rounded-xl border border-subtle bg-elevated px-2.5">
                    <Search className="h-3.5 w-3.5 text-muted" />
                    <input
                      type="text"
                      value={itemSearch}
                      onChange={(e) => setItemSearch(e.target.value)}
                      placeholder="Filter ID, driver, slot…"
                      className="w-36 bg-transparent text-xs text-primary outline-none"
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setItemSort((s) => (s === "date" ? "amount" : "date"))
                    }
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    Sort: {itemSort}
                  </Button>
                  <SpecularButton
                    size="sm"
                    radius={10}
                    tint="var(--text-primary)"
                    tintOpacity={0.05}
                    textColor="var(--text-primary)"
                    lineColor="#E85D2A"
                    baseColor="var(--border-strong)"
                    onClick={() =>
                      exportCsv(
                        `payout-${detailVendor.lot.id}.csv`,
                        detailBookings
                      )
                    }
                    className="font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV
                  </SpecularButton>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-subtle text-secondary">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Booking ID</th>
                      <th className="px-3 py-2.5 font-medium">Date</th>
                      <th className="px-3 py-2.5 font-medium">Driver</th>
                      <th className="px-3 py-2.5 font-medium">Slot</th>
                      <th className="px-3 py-2.5 font-medium">Hours</th>
                      <th className="px-3 py-2.5 font-medium">Amount</th>
                      <th className="px-3 py-2.5 font-medium">Comm.</th>
                      <th className="px-3 py-2.5 font-medium">Refund</th>
                      <th className="px-3 py-2.5 font-medium">Vendor Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle">
                    {detailBookings.map((b) => {
                      const ref =
                        b.status === "cancelled"
                          ? b.refundAmount ?? b.totalAmount
                          : 0;
                      const eff = Math.max(0, b.totalAmount - ref);
                      const comm = Math.round(eff * 0.1);
                      const share = eff - comm;
                      return (
                        <tr key={b.id}>
                          <td className="px-3 py-2.5 font-mono">{b.id}</td>
                          <td className="px-3 py-2.5 text-secondary tabular-nums">
                            {new Date(b.createdAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                            })}
                          </td>
                          <td className="px-3 py-2.5">{b.driverName}</td>
                          <td className="px-3 py-2.5 tabular-nums">
                            {b.slotLabel}
                          </td>
                          <td className="px-3 py-2.5 tabular-nums">
                            {b.hours}h
                          </td>
                          <td className="px-3 py-2.5 tabular-nums">
                            ₹{b.totalAmount}
                          </td>
                          <td className="px-3 py-2.5 text-secondary tabular-nums">
                            ₹{comm}
                          </td>
                          <td className="px-3 py-2.5 text-[#EF4444] tabular-nums">
                            {ref > 0 ? `-₹${ref}` : "—"}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-[#22C55E] tabular-nums">
                            ₹{share}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Previous Payouts History */}
            <Card className="p-5">
              <h2 className="mb-3 text-sm font-semibold">
                Previous Payouts History
              </h2>
              {detailVendor.lPayouts.length === 0 ? (
                <p className="text-xs text-secondary">
                  No payouts issued for this vendor yet.
                </p>
              ) : (
                <div className="divide-y divide-subtle">
                  {detailVendor.lPayouts.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-primary">
                          {p.period}
                        </div>
                        <div className="text-[11px] font-mono text-secondary">
                          Ref: {p.referenceId} •{" "}
                          {p.paidAt
                            ? new Date(p.paidAt).toLocaleDateString("en-IN")
                            : "—"}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold tabular-nums">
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

        {/* ALL BOOKINGS */}
        {tab === "bookings" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-[22px] font-semibold tracking-tight">
                All Bookings ({filteredBookings.length})
              </h1>
              <RubberSegment
                items={[
                  { value: "all", label: "All" },
                  { value: "confirmed", label: "Confirmed" },
                  { value: "completed", label: "Completed" },
                  { value: "cancelled", label: "Cancelled" },
                ]}
                value={bookingFilter}
                onChange={(val) =>
                  setBookingFilter(val as "all" | BookingStatus)
                }
                trackColor="var(--bg-elevated)"
                thumbColor="#E85D2A"
                textColor="var(--text-primary)"
                activeTextColor="#ffffff"
                size="sm"
                radius={10}
                equalSlots={false}
                aria-label="Filter all bookings"
              />
            </div>

            <Card className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-subtle text-secondary">
                  <tr>
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Driver</th>
                    <th className="px-4 py-3 font-medium">Parking Lot</th>
                    <th className="px-4 py-3 font-medium">Slot</th>
                    <th className="px-4 py-3 font-medium">Method</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle">
                  {filteredBookings.slice(0, 35).map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-mono">{b.id}</td>
                      <td className="px-4 py-3">{b.driverName}</td>
                      <td className="px-4 py-3">{b.lotName}</td>
                      <td className="px-4 py-3 tabular-nums">{b.slotLabel}</td>
                      <td className="px-4 py-3 text-secondary">
                        {b.paymentMethod}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        ₹{b.totalAmount}
                      </td>
                      <td className="px-4 py-3">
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        )}

        {/* INSIGHTS */}
        {tab === "insights" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-semibold tracking-tight">
                  Marketplace Insights
                </h1>
                <p className="text-xs text-secondary">
                  Demand heatmap, retention, and area utilization
                </p>
              </div>
              <SpecularButton
                size="sm"
                radius={12}
                tint="var(--text-primary)"
                tintOpacity={0.05}
                textColor="var(--text-primary)"
                lineColor="#E85D2A"
                baseColor="var(--border-strong)"
                onClick={() =>
                  exportCsv("parkmee-admin-report.csv", bookings.slice(0, 25))
                }
                className="font-semibold"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </SpecularButton>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-5">
                <div className="text-xs text-secondary">
                  Repeat-Customer Rate
                </div>
                <div className="mt-1 text-2xl font-bold text-[#22C55E] tabular-nums">
                  {repeatRate}%
                </div>
              </Card>
              <Card className="p-5">
                <div className="text-xs text-secondary">Cancellation Rate</div>
                <div className="mt-1 text-2xl font-bold text-[#F59E0B] tabular-nums">
                  {refundRate}%
                </div>
              </Card>
              <Card className="p-5">
                <div className="text-xs text-secondary">New Users (30d)</div>
                <div className="mt-1 text-2xl font-bold tabular-nums">+18%</div>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="p-5">
                <h2 className="mb-4 text-sm font-semibold">
                  Peak Hours Heatmap
                </h2>
                <div className="space-y-3">
                  {peakHours.map((ph) => (
                    <div key={ph.hour} className="flex items-center gap-3 text-xs">
                      <span className="w-12 text-secondary tabular-nums">
                        {ph.hour}
                      </span>
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-elevated">
                        <div
                          className="h-full rounded-full bg-[#E85D2A]"
                          style={{ width: `${ph.load}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-semibold tabular-nums">
                        {ph.load}%
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="mb-4 text-sm font-semibold">
                  Top-Earning Locations & Occupancy
                </h2>
                <div className="space-y-3">
                  {topLocations.slice(0, 6).map((loc) => (
                    <div
                      key={loc.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-medium text-primary">
                          {loc.name}
                        </div>
                        <div className="text-[11px] text-secondary">
                          {loc.area} • {loc.occ}% occupied
                        </div>
                      </div>
                      <span className="font-bold tabular-nums">
                        ₹{loc.rev.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* Pay Vendor Confirmation Modal (inside Payout Detail view) */}
      <BottomSheet
        open={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        title="Confirm Vendor Payout"
      >
        {detailVendor && paySuccess ? (
          <div className="flex flex-col items-center py-6 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#22C55E]/15 text-[#22C55E]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div className="text-lg font-bold text-primary">
              Payout Recorded!
            </div>
            <p className="text-xs text-secondary">
              Updated {detailVendor.lot.name} payout history and Admin totals.
            </p>
            <Button className="w-full" onClick={() => setPayModalOpen(false)}>
              Done
            </Button>
          </div>
        ) : (
          detailVendor && (
            <form onSubmit={handleConfirmPayout} className="space-y-4">
              <div className="space-y-2 rounded-xl border border-subtle bg-elevated p-3.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-secondary">Gross Revenue</span>
                  <span className="tabular-nums">
                    ₹{detailVendor.gross.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary">Commission (10%)</span>
                  <span className="tabular-nums">
                    -₹{detailVendor.comm.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary">Refunds</span>
                  <span className="text-[#EF4444] tabular-nums">
                    -₹{detailVendor.refunds.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary">Already Paid</span>
                  <span className="text-[#22C55E] tabular-nums">
                    -₹{detailVendor.paid.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between border-t border-subtle pt-2 font-bold text-primary">
                  <span>Pending Balance</span>
                  <span className="tabular-nums">
                    ₹{detailVendor.pending.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-secondary">
                  Payable Amount (₹ — lower for part payment)
                </label>
                <input
                  type="number"
                  min={1}
                  max={detailVendor.pending}
                  required
                  value={payAmountInput}
                  onChange={(e) => setPayAmountInput(e.target.value)}
                  className="h-11 w-full rounded-xl border border-subtle bg-elevated px-3 text-sm font-bold text-primary outline-none focus:border-[#E85D2A] tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-secondary">
                  Payment Reference ID
                </label>
                <input
                  type="text"
                  required
                  value={payRefInput}
                  onChange={(e) => setPayRefInput(e.target.value)}
                  className="h-11 w-full rounded-xl border border-subtle bg-elevated px-3 font-mono text-xs text-primary outline-none focus:border-[#E85D2A]"
                />
              </div>

              <Button type="submit" size="lg" className="w-full">
                Confirm payout
              </Button>
            </form>
          )
        )}
      </BottomSheet>

      {/* User Detail Drawer */}
      {drawerUser && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setDrawerUser(null)}
            className="fixed inset-0 bg-black/70"
          />
          <div className="relative z-10 h-full w-full max-w-md overflow-y-auto border-l border-subtle bg-surface p-6">
            <div className="flex items-center justify-between border-b border-subtle pb-4">
              <div>
                <h2 className="text-lg font-semibold">{drawerUser.name}</h2>
                <p className="text-xs text-secondary tabular-nums">
                  +91 {drawerUser.phone} • {drawerUser.area}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerUser(null)}
                aria-label="Close drawer"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-secondary hover:bg-elevated cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">
                  Registered Vehicles
                </h3>
                <div className="space-y-2">
                  {drawerUser.vehicles.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-xl border border-subtle bg-elevated p-3 text-xs"
                    >
                      <div className="font-semibold">{v.label}</div>
                      <div className="text-secondary tabular-nums">
                        {v.plate} • {v.type.toUpperCase()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">
                  Booking History
                </h3>
                <div className="space-y-2">
                  {bookings
                    .filter((b) => b.userId === drawerUser.id)
                    .map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between rounded-xl border border-subtle bg-elevated p-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold">{b.lotName}</div>
                          <div className="text-secondary">
                            {b.id} • Slot {b.slotLabel}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold tabular-nums">
                            ₹{b.totalAmount}
                          </div>
                          <div className="text-[11px] text-secondary">
                            {b.status}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
