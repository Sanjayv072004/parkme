"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import lotsSeed from "@/data/lots.json";
import usersSeed from "@/data/users.json";
import bookingsSeed from "@/data/bookings.json";
import payoutsSeed from "@/data/payouts.json";
import walletTxSeed from "@/data/walletTransactions.json";
import type {
  AppUser,
  Booking,
  ParkingLot,
  ParkingSlot,
  ThemeMode,
  UserRole,
  Vehicle,
  VendorPayout,
  WalletTransaction,
} from "@/types/parking";

interface CreateBookingInput {
  lotId: string;
  slotId: string;
  vehicle: Vehicle;
  startTime: string;
  hours: number;
  paymentMethod: "UPI QR" | "Wallet";
}

interface ParkState {
  role: UserRole | null;
  theme: ThemeMode;
  timeOffsetMs: number;
  loginPhone: string;
  currentUserId: string;
  currentVendorLotId: string;
  selectedLocation: string;
  lots: ParkingLot[];
  users: AppUser[];
  bookings: Booking[];
  payouts: VendorPayout[];
  walletTransactions: WalletTransaction[];

  setTheme: (theme: ThemeMode) => void;
  login: (role: UserRole, phone: string) => void;
  logout: () => void;
  setSelectedLocation: (area: string) => void;
  setCurrentVendorLotId: (lotId: string) => void;

  createBooking: (input: CreateBookingInput) => Booking | null;
  extendBooking: (bookingId: string, extraHours: number) => void;
  endParking: (bookingId: string) => void;
  cancelBooking: (bookingId: string, cancelledBy: "driver" | "vendor") => void;
  fastForwardOneHour: () => number;

  topUpWallet: (userId: string, amount: number, referenceId: string) => void;

  addVehicle: (userId: string, vehicle: Omit<Vehicle, "id">) => void;
  updateVehicle: (userId: string, vehicle: Vehicle) => void;
  deleteVehicle: (userId: string, vehicleId: string) => void;

  updateLotDetails: (
    lotId: string,
    updates: Partial<
      Pick<
        ParkingLot,
        | "name"
        | "address"
        | "description"
        | "amenities"
        | "pricePerHour"
        | "peakPricePerHour"
        | "openHours"
        | "photos"
      >
    >
  ) => void;
  addSlot: (lotId: string, label: string, type: ParkingSlot["type"]) => void;
  renameSlot: (lotId: string, slotId: string, label: string) => void;
  removeSlot: (lotId: string, slotId: string) => void;
  toggleSlotStatus: (lotId: string, slotId: string) => void;

  setLotStatus: (lotId: string, status: ParkingLot["status"]) => void;
  recordVendorPayout: (input: {
    vendorId: string;
    lotId: string;
    lotName: string;
    period: string;
    grossAmount: number;
    commissionAmount: number;
    refundsAmount: number;
    netAmount: number;
    paidAmount: number;
    status: "paid" | "partial";
    referenceId: string;
  }) => void;
  resetDemoData: () => void;
}

const getInitialSeed = () => ({
  lots: structuredClone(lotsSeed) as ParkingLot[],
  users: structuredClone(usersSeed) as AppUser[],
  bookings: structuredClone(bookingsSeed) as Booking[],
  payouts: structuredClone(payoutsSeed) as VendorPayout[],
  walletTransactions: structuredClone(walletTxSeed) as WalletTransaction[],
  selectedLocation: "Indiranagar, Bengaluru",
  currentUserId: "user-1",
  currentVendorLotId: "lot-indiranagar",
  timeOffsetMs: 0,
});

export function computeRefundBreakdown(
  booking: Booking,
  cancelledBy: "driver" | "vendor",
  nowMs: number
) {
  if (cancelledBy === "vendor") {
    return {
      amountPaid: booking.totalAmount,
      cancellationFee: 0,
      refundAmount: booking.totalAmount,
      feeReason: "Full refund (cancelled by parking owner)",
    };
  }
  const startMs = new Date(booking.startTime).getTime();
  const minsBeforeStart = (startMs - nowMs) / (1000 * 60);
  const isFree = minsBeforeStart >= 30;
  const fee = isFree ? 0 : Math.round(booking.totalAmount * 0.2);
  return {
    amountPaid: booking.totalAmount,
    cancellationFee: fee,
    refundAmount: booking.totalAmount - fee,
    feeReason: isFree
      ? "Free cancellation (30+ mins before start)"
      : "20% late cancellation fee (<30 mins before start)",
  };
}

export const useParkStore = create<ParkState>()(
  persist(
    (set, get) => ({
      role: null,
      theme: "dark",
      loginPhone: "9845011223",
      ...getInitialSeed(),

      setTheme: (theme) => set({ theme }),

      login: (role, phone) => {
        const cleanPhone = phone.replace(/\D/g, "").slice(-10) || "9845011223";
        const matchedUser = get().users.find((u) => u.phone === cleanPhone);
        set({
          role,
          loginPhone: cleanPhone,
          currentUserId: matchedUser ? matchedUser.id : "user-1",
        });
      },

      logout: () => set({ role: null }),

      setSelectedLocation: (area) => set({ selectedLocation: area }),

      setCurrentVendorLotId: (lotId) => set({ currentVendorLotId: lotId }),

      createBooking: ({
        lotId,
        slotId,
        vehicle,
        startTime,
        hours,
        paymentMethod,
      }) => {
        const state = get();
        const lot = state.lots.find((l) => l.id === lotId);
        const user = state.users.find((u) => u.id === state.currentUserId);
        if (!lot || !user) return null;

        const slot = lot.slots.find((s) => s.id === slotId);
        if (!slot || slot.status !== "free") return null;

        const totalAmount = lot.pricePerHour * hours;
        if (paymentMethod === "Wallet" && user.walletBalance < totalAmount) {
          return null;
        }

        const bookingId = `PKM-${Math.floor(9100 + Math.random() * 899)}`;
        const utrRef =
          paymentMethod === "Wallet"
            ? `WLT${Date.now().toString().slice(-9)}`
            : `UPI${Date.now().toString().slice(-12)}`;
        const nowIso = new Date(Date.now() + state.timeOffsetMs).toISOString();

        const newBooking: Booking = {
          id: bookingId,
          lotId: lot.id,
          lotName: lot.name,
          lotArea: lot.area,
          lotAddress: lot.address,
          userId: user.id,
          driverName: user.name,
          driverPhone: user.phone,
          slotId: slot.id,
          slotLabel: slot.label,
          vehicle,
          startTime,
          hours,
          pricePerHour: lot.pricePerHour,
          totalAmount,
          status: "confirmed",
          paymentMethod,
          utrRef,
          createdAt: nowIso,
        };

        const nextUsers =
          paymentMethod === "Wallet"
            ? state.users.map((u) =>
                u.id === user.id
                  ? { ...u, walletBalance: u.walletBalance - totalAmount }
                  : u
              )
            : state.users;

        const nextTxns =
          paymentMethod === "Wallet"
            ? [
                {
                  id: `TXN-${Date.now().toString().slice(-6)}`,
                  userId: user.id,
                  type: "payment" as const,
                  amount: totalAmount,
                  description: `${lot.name} (Slot ${slot.label}, ${hours} hr${hours > 1 ? "s" : ""})`,
                  referenceId: bookingId,
                  createdAt: nowIso,
                },
                ...state.walletTransactions,
              ]
            : state.walletTransactions;

        set({
          bookings: [newBooking, ...state.bookings],
          users: nextUsers,
          walletTransactions: nextTxns,
          lots: state.lots.map((l) =>
            l.id === lotId
              ? {
                  ...l,
                  slots: l.slots.map((s) =>
                    s.id === slotId ? { ...s, status: "busy" } : s
                  ),
                }
              : l
          ),
        });

        return newBooking;
      },

      extendBooking: (bookingId, extraHours) =>
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  hours: b.hours + extraHours,
                  totalAmount: (b.hours + extraHours) * b.pricePerHour,
                }
              : b
          ),
        })),

      endParking: (bookingId) =>
        set((state) => {
          const target = state.bookings.find((b) => b.id === bookingId);
          if (!target) return state;
          const nowIso = new Date(
            Date.now() + state.timeOffsetMs
          ).toISOString();
          return {
            bookings: state.bookings.map((b) =>
              b.id === bookingId
                ? { ...b, status: "completed", endedAt: nowIso }
                : b
            ),
            lots: state.lots.map((l) =>
              l.id === target.lotId
                ? {
                    ...l,
                    slots: l.slots.map((s) =>
                      s.id === target.slotId ? { ...s, status: "free" } : s
                    ),
                  }
                : l
            ),
          };
        }),

      cancelBooking: (bookingId, cancelledBy) =>
        set((state) => {
          const target = state.bookings.find((b) => b.id === bookingId);
          if (!target || target.status !== "confirmed") return state;

          const nowMs = Date.now() + state.timeOffsetMs;
          const { cancellationFee, refundAmount } = computeRefundBreakdown(
            target,
            cancelledBy,
            nowMs
          );
          const nowIso = new Date(nowMs).toISOString();

          return {
            bookings: state.bookings.map((b) =>
              b.id === bookingId
                ? {
                    ...b,
                    status: "cancelled",
                    cancellationFee,
                    refundAmount,
                    cancelledBy,
                  }
                : b
            ),
            users: state.users.map((u) =>
              u.id === target.userId
                ? { ...u, walletBalance: u.walletBalance + refundAmount }
                : u
            ),
            walletTransactions: [
              {
                id: `TXN-${Date.now().toString().slice(-6)}`,
                userId: target.userId,
                type: "refund",
                amount: refundAmount,
                description: `Refund for ${target.id} (${cancelledBy === "vendor" ? "Owner cancelled" : "Driver cancelled"})`,
                referenceId: target.id,
                createdAt: nowIso,
              },
              ...state.walletTransactions,
            ],
            lots: state.lots.map((l) =>
              l.id === target.lotId
                ? {
                    ...l,
                    slots: l.slots.map((s) =>
                      s.id === target.slotId ? { ...s, status: "free" } : s
                    ),
                  }
                : l
            ),
          };
        }),

      fastForwardOneHour: () => {
        const state = get();
        const nextOffset = state.timeOffsetMs + 60 * 60 * 1000;
        const simulatedNow = Date.now() + nextOffset;

        const completedSlotKeys = new Set<string>();
        let movedCount = 0;

        const nextBookings = state.bookings.map((b) => {
          if (b.status !== "confirmed") return b;
          const endMs =
            new Date(b.startTime).getTime() + b.hours * 60 * 60 * 1000;
          if (endMs <= simulatedNow) {
            movedCount += 1;
            completedSlotKeys.add(`${b.lotId}:${b.slotId}`);
            return {
              ...b,
              status: "completed" as const,
              endedAt: new Date(simulatedNow).toISOString(),
            };
          }
          return b;
        });

        const nextLots = state.lots.map((l) => ({
          ...l,
          slots: l.slots.map((s) =>
            completedSlotKeys.has(`${l.id}:${s.id}`)
              ? { ...s, status: "free" as const }
              : s
          ),
        }));

        set({
          timeOffsetMs: nextOffset,
          bookings: nextBookings,
          lots: nextLots,
        });
        return movedCount;
      },

      topUpWallet: (userId, amount, referenceId) =>
        set((state) => {
          const nowIso = new Date(
            Date.now() + state.timeOffsetMs
          ).toISOString();
          return {
            users: state.users.map((u) =>
              u.id === userId
                ? { ...u, walletBalance: u.walletBalance + amount }
                : u
            ),
            walletTransactions: [
              {
                id: `TXN-${Date.now().toString().slice(-6)}`,
                userId,
                type: "topup",
                amount,
                description: "Wallet top-up via UPI QR",
                referenceId,
                createdAt: nowIso,
              },
              ...state.walletTransactions,
            ],
          };
        }),

      addVehicle: (userId, vehicle) =>
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  vehicles: [
                    ...u.vehicles,
                    { ...vehicle, id: `veh-${Date.now()}` },
                  ],
                }
              : u
          ),
        })),

      updateVehicle: (userId, vehicle) =>
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  vehicles: u.vehicles.map((v) =>
                    v.id === vehicle.id ? vehicle : v
                  ),
                }
              : u
          ),
        })),

      deleteVehicle: (userId, vehicleId) =>
        set((state) => ({
          users: state.users.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  vehicles: u.vehicles.filter((v) => v.id !== vehicleId),
                }
              : u
          ),
        })),

      updateLotDetails: (lotId, updates) =>
        set((state) => ({
          lots: state.lots.map((l) =>
            l.id === lotId ? { ...l, ...updates } : l
          ),
        })),

      addSlot: (lotId, label, type) =>
        set((state) => ({
          lots: state.lots.map((l) =>
            l.id === lotId
              ? {
                  ...l,
                  slots: [
                    ...l.slots,
                    {
                      id: `${lotId}-${Date.now()}`,
                      label: label.trim().toUpperCase(),
                      status: "free",
                      type,
                    },
                  ],
                }
              : l
          ),
        })),

      renameSlot: (lotId, slotId, label) =>
        set((state) => ({
          lots: state.lots.map((l) =>
            l.id === lotId
              ? {
                  ...l,
                  slots: l.slots.map((s) =>
                    s.id === slotId
                      ? { ...s, label: label.trim().toUpperCase() }
                      : s
                  ),
                }
              : l
          ),
        })),

      removeSlot: (lotId, slotId) =>
        set((state) => ({
          lots: state.lots.map((l) =>
            l.id === lotId
              ? { ...l, slots: l.slots.filter((s) => s.id !== slotId) }
              : l
          ),
        })),

      toggleSlotStatus: (lotId, slotId) =>
        set((state) => ({
          lots: state.lots.map((l) =>
            l.id === lotId
              ? {
                  ...l,
                  slots: l.slots.map((s) =>
                    s.id === slotId
                      ? {
                          ...s,
                          status: s.status === "free" ? "busy" : "free",
                        }
                      : s
                  ),
                }
              : l
          ),
        })),

      setLotStatus: (lotId, status) =>
        set((state) => ({
          lots: state.lots.map((l) =>
            l.id === lotId ? { ...l, status } : l
          ),
        })),

      recordVendorPayout: (input) =>
        set((state) => ({
          payouts: [
            {
              id: `PAY-${Math.floor(200 + Math.random() * 799)}`,
              ...input,
              paidAt: new Date(
                Date.now() + state.timeOffsetMs
              ).toISOString(),
            },
            ...state.payouts,
          ],
        })),

      resetDemoData: () => {
        const seed = getInitialSeed();
        set({
          ...seed,
        });
      },
    }),
    {
      name: "parkmee-store-v2",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export function useHasHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  return hydrated;
}
