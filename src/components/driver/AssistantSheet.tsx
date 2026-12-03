"use client";

import React, { useState } from "react";
import { Send, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/primitives";
import { useParkStore } from "@/store/useParkStore";

interface AssistantSheetProps {
  open: boolean;
  onClose: () => void;
}

interface ChatMsg {
  id: string;
  sender: "user" | "bot";
  text: string;
}

const QUICK_CHIPS = [
  "What's my active booking?",
  "Find EV charging",
  "How does wallet work?",
  "Cancel & refund",
];

export function AssistantSheet({ open, onClose }: AssistantSheetProps) {
  const prefersReduced = useReducedMotion();
  const lots = useParkStore((s) => s.lots);
  const bookings = useParkStore((s) => s.bookings);
  const users = useParkStore((s) => s.users);
  const currentUserId = useParkStore((s) => s.currentUserId);

  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "m-0",
      sender: "bot",
      text: "Hi, I can help check your active booking, wallet balance, EV charging lots, or cancellation refunds.",
    },
  ]);

  const currentUser = users.find((u) => u.id === currentUserId);

  const buildReply = (query: string): string => {
    const q = query.toLowerCase();

    if (q.includes("active") || q.includes("my booking") || q.includes("status")) {
      const active = bookings.find(
        (b) => b.userId === currentUserId && b.status === "confirmed"
      );
      if (!active) {
        return "You don't have an active confirmed booking right now. Tap Explore to book a slot with instant confirmation.";
      }
      return `Your booking ${active.id} at ${active.lotName} (${active.lotArea}) is Confirmed. Slot ${active.slotLabel} for ${active.hours} hr(s), ₹${active.totalAmount} paid via ${active.paymentMethod}.`;
    }

    if (q.includes("wallet") || q.includes("balance") || q.includes("top")) {
      return `Your Wallet balance is ₹${currentUser?.walletBalance ?? 0}. You can top up via UPI QR in the Wallet tab and pay for bookings in one tap.`;
    }

    if (q.includes("ev") || q.includes("charg")) {
      const evLots = lots.filter(
        (l) => l.status === "approved" && l.amenities.includes("EV Charging")
      );
      return `We have ${evLots.length} lots with EV charging: ${evLots
        .slice(0, 3)
        .map((l) => `${l.name} (₹${l.pricePerHour}/hr)`)
        .join(", ")}.`;
    }

    if (q.includes("price") || q.includes("cheap") || q.includes("cost")) {
      const sorted = [...lots]
        .filter((l) => l.status === "approved")
        .sort((a, b) => a.pricePerHour - b.pricePerHour);
      const cheapest = sorted[0];
      return `Hourly rates start at ₹${cheapest?.pricePerHour ?? 25}/hr (${cheapest?.area}) up to ₹60/hr in CBD.`;
    }

    if (q.includes("pay") || q.includes("upi") || q.includes("qr")) {
      return "Bookings confirm instantly after payment! You can pay using your ParkMee Wallet balance or scan the vendor's UPI QR code.";
    }

    if (q.includes("cancel") || q.includes("refund")) {
      return "Cancelling 30+ mins before start is free (100% refunded to your Wallet). Cancelling within 30 mins deducts a 20% fee and refunds 80% to your Wallet instantly.";
    }

    return "Ask me about your active booking, wallet balance, EV charging lots, pricing, or refunds.";
  };

  const sendQuery = (text: string) => {
    const clean = text.trim();
    if (!clean || typing) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "user", text: clean },
    ]);
    setInput("");
    setTyping(true);

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: `b-${Date.now()}`, sender: "bot", text: buildReply(clean) },
      ]);
      setTyping(false);
    }, 450);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center lg:pointer-events-none lg:items-end lg:justify-end lg:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 lg:hidden"
          />
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0 }}
            animate={prefersReduced ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.18 }}
            role="dialog"
            aria-label="Parking Assistant"
            className="pointer-events-auto relative z-10 flex w-full max-w-md lg:w-[380px] flex-col rounded-t-2xl lg:rounded-2xl border border-subtle bg-surface p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-subtle pb-2.5">
              <span className="text-sm font-semibold text-primary">
                Parking Assistant
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close assistant"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-secondary hover:bg-elevated hover:text-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex max-h-[280px] flex-col gap-2.5 overflow-y-auto pr-1">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.sender === "user"
                      ? "self-end bg-[#E85D2A] text-white"
                      : "self-start border border-subtle bg-elevated text-primary"
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {typing && (
                <div className="self-start rounded-2xl border border-subtle bg-elevated px-3.5 py-2 text-xs text-secondary">
                  Typing…
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendQuery(chip)}
                  className="rounded-full border border-subtle bg-elevated px-3 py-1.5 text-[11px] font-medium text-secondary hover:border-strong hover:text-primary cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuery(input);
              }}
              className="mt-3 flex items-center gap-2 border-t border-subtle pt-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about bookings, wallet, EV…"
                className="h-11 flex-1 rounded-xl border border-subtle bg-elevated px-3 text-xs text-primary placeholder-muted outline-none focus:border-[#E85D2A]"
              />
              <Button type="submit" size="md" aria-label="Send message">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
