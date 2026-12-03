export type UserRole = "driver" | "vendor" | "admin";

export type ThemeMode = "light" | "dark" | "system";

export type Amenity =
  | "Covered"
  | "EV Charging"
  | "24x7"
  | "CCTV"
  | "Valet"
  | "Security Guard"
  | "Bike Zone";

export interface ParkingSlot {
  id: string;
  label: string;
  status: "free" | "busy";
  type: "car" | "bike" | "ev";
}

export interface ParkingLot {
  id: string;
  vendorId: string;
  name: string;
  area: string;
  address: string;
  description: string;
  distanceKm: number;
  pricePerHour: number;
  peakPricePerHour?: number;
  rating: number;
  reviewCount: number;
  openHours: string;
  amenities: Amenity[];
  photos: string[];
  mapPos: { x: number; y: number };
  upiId: string;
  upiName: string;
  status: "approved" | "pending" | "suspended";
  slots: ParkingSlot[];
}

export interface Vehicle {
  id: string;
  type: "car" | "bike";
  plate: string;
  label: string;
}

export interface AppUser {
  id: string;
  name: string;
  phone: string;
  area: string;
  joinDate: string;
  walletBalance: number;
  vehicles: Vehicle[];
}

export type BookingStatus = "confirmed" | "completed" | "cancelled";

export interface Booking {
  id: string;
  lotId: string;
  lotName: string;
  lotArea: string;
  lotAddress: string;
  userId: string;
  driverName: string;
  driverPhone: string;
  slotId: string;
  slotLabel: string;
  vehicle: Vehicle;
  startTime: string;
  hours: number;
  pricePerHour: number;
  totalAmount: number;
  status: BookingStatus;
  cancellationFee?: number;
  refundAmount?: number;
  cancelledBy?: "driver" | "vendor";
  endedAt?: string;
  paymentMethod: "UPI QR" | "Wallet";
  utrRef: string;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: "topup" | "payment" | "refund";
  amount: number;
  description: string;
  referenceId: string;
  createdAt: string;
}

export interface VendorPayout {
  id: string;
  vendorId: string;
  lotId: string;
  lotName: string;
  period: string;
  grossAmount: number;
  commissionAmount: number;
  refundsAmount: number;
  netAmount: number;
  paidAmount: number;
  status: "paid" | "partial" | "pending";
  referenceId: string;
  paidAt?: string;
}
