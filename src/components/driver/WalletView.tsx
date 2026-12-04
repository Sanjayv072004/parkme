"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  Wallet,
} from "lucide-react";
import { Badge, BottomSheet, Button, Card } from "@/components/ui/primitives";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import RubberSegment from "@/components/ui/RubberSegment";
import SpecularButton from "@/components/ui/SpecularButton";
import type { WalletTransaction } from "@/types/parking";

interface WalletViewProps {
  balance: number;
  transactions: WalletTransaction[];
  addMoneyOpen: boolean;
  onOpenAddMoney: () => void;
  onCloseAddMoney: () => void;
  onTopUpSuccess: (amount: number, referenceId: string) => void;
}

const PRESETS = [100, 200, 500, 1000];

export function WalletView({
  balance,
  transactions,
  addMoneyOpen,
  onOpenAddMoney,
  onCloseAddMoney,
  onTopUpSuccess,
}: WalletViewProps) {
  const [filter, setFilter] = useState<"all" | "topup" | "payment" | "refund">(
    "all"
  );
  const [amountInput, setAmountInput] = useState("500");
  const [step, setStep] = useState<"amount" | "qr" | "verifying" | "done">(
    "amount"
  );

  const filteredTxns = useMemo(() => {
    if (filter === "all") return transactions;
    return transactions.filter((t) => t.type === filter);
  }, [transactions, filter]);

  const parsedAmount = Math.max(10, Number(amountInput) || 0);

  const handleCloseModal = () => {
    setStep("amount");
    onCloseAddMoney();
  };

  const handleConfirmQr = () => {
    setStep("verifying");
    setTimeout(() => {
      const ref = `UPI${Date.now().toString().slice(-10)}`;
      onTopUpSuccess(parsedAmount, ref);
      setStep("done");
    }, 900);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Balance Card */}
        <Card className="p-5 lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-medium text-secondary">
                ParkMee Wallet Balance
              </div>
              <div className="mt-1 text-3xl font-bold text-primary tabular-nums">
                ₹{balance.toLocaleString("en-IN")}
              </div>
              <p className="mt-1 text-xs text-secondary">
                Instant 1-tap payments & automatic cancellation refunds.
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E85D2A]/14 text-[#E85D2A]">
              <Wallet className="h-5 w-5" />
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
            intensity={0.9}
            idleIntensity={0.35}
            onClick={() => {
              setStep("amount");
              onOpenAddMoney();
            }}
            className="w-full font-semibold"
          >
            <Plus className="h-4 w-4" />
            Add money
          </SpecularButton>
        </Card>

        {/* Transaction History */}
        <Card className="p-5 lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-primary">
              Transaction History
            </h2>
            <RubberSegment
              items={[
                { value: "all", label: "All" },
                { value: "topup", label: "Top-ups" },
                { value: "payment", label: "Payments" },
                { value: "refund", label: "Refunds" },
              ]}
              value={filter}
              onChange={(val) =>
                setFilter(val as "all" | "topup" | "payment" | "refund")
              }
              trackColor="var(--bg-elevated)"
              thumbColor="#E85D2A"
              textColor="var(--text-primary)"
              activeTextColor="#ffffff"
              size="sm"
              radius={10}
              equalSlots={false}
              aria-label="Filter wallet transactions"
            />
          </div>

          {filteredTxns.length === 0 ? (
            <p className="py-8 text-center text-xs text-secondary">
              No transactions in this category yet.
            </p>
          ) : (
            <div className="divide-y divide-subtle">
              {filteredTxns.map((tx) => {
                const isCredit = tx.type === "topup" || tx.type === "refund";
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          tx.type === "refund"
                            ? "bg-[#22C55E]/12 text-[#22C55E]"
                            : tx.type === "topup"
                              ? "bg-[#E85D2A]/12 text-[#E85D2A]"
                              : "bg-elevated text-secondary"
                        }`}
                      >
                        {tx.type === "refund" ? (
                          <RotateCcw className="h-4 w-4" />
                        ) : isCredit ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <div>
                        <div className="font-medium text-primary">
                          {tx.description}
                        </div>
                        <div className="text-[11px] text-secondary">
                          {new Date(tx.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          • <span className="font-mono">{tx.referenceId}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-sm font-bold tabular-nums ${
                          isCredit ? "text-[#22C55E]" : "text-primary"
                        }`}
                      >
                        {isCredit ? "+" : "-"}₹{tx.amount}
                      </div>
                      <Badge tone={isCredit ? "green" : "neutral"}>
                        {tx.type}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Add Money Sheet/Modal */}
      <BottomSheet
        open={addMoneyOpen}
        onClose={handleCloseModal}
        title="Add Money to Wallet"
      >
        {step === "amount" && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2">
              {PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmountInput(String(amt))}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold tabular-nums cursor-pointer ${
                    Number(amountInput) === amt
                      ? "border-[#E85D2A] bg-[#E85D2A]/14 text-primary"
                      : "border-subtle bg-elevated text-secondary"
                  }`}
                >
                  ₹{amt}
                </button>
              ))}
            </div>
            <div>
              <label className="mb-1 block text-xs text-secondary">
                Custom Amount (₹)
              </label>
              <input
                type="number"
                min={10}
                max={20000}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="h-12 w-full rounded-xl border border-subtle bg-elevated px-3.5 text-base font-bold text-primary outline-none focus:border-[#E85D2A] tabular-nums"
              />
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
              idleIntensity={0.4}
              className="w-full font-semibold"
              disabled={parsedAmount < 10}
              onClick={() => setStep("qr")}
            >
              Proceed to QR Pay • ₹{parsedAmount}
            </SpecularButton>
          </div>
        )}

        {step === "qr" && (
          <div className="space-y-4">
            <div className="flex flex-col items-center rounded-2xl border border-subtle bg-elevated p-5">
              <QrCodeSvg
                value={`upi://pay?pa=parkmee.wallet@icici&pn=ParkMee%20Wallet&am=${parsedAmount}&cu=INR`}
                size={172}
              />
              <div className="mt-3 text-base font-bold text-primary tabular-nums">
                ₹{parsedAmount}
              </div>
              <div className="text-xs text-secondary">
                Scan with any UPI app to credit Wallet
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setStep("amount")}
              >
                Back
              </Button>
              <SpecularButton
                size="sm"
                radius={12}
                tint="#E85D2A"
                tintOpacity={0.9}
                textColor="#ffffff"
                lineColor="#ffffff"
                baseColor="#E85D2A"
                intensity={0.95}
                idleIntensity={0.4}
                className="flex-1 font-semibold"
                onClick={handleConfirmQr}
              >
                I&apos;ve paid
              </SpecularButton>
            </div>
          </div>
        )}

        {step === "verifying" && (
          <div className="flex flex-col items-center py-10 text-center">
            <Loader2 className="h-10 w-10 animate-spin text-[#E85D2A]" />
            <p className="mt-3 text-sm font-semibold text-primary">
              Crediting ₹{parsedAmount} to Wallet…
            </p>
          </div>
        )}

        {step === "done" && (
          <div className="flex flex-col items-center py-6 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#22C55E]/15 text-[#22C55E]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div className="text-lg font-bold text-primary tabular-nums">
              ₹{parsedAmount} Added!
            </div>
            <p className="text-xs text-secondary">
              Your updated Wallet balance is ₹{balance.toLocaleString("en-IN")}.
            </p>
            <Button className="w-full" onClick={handleCloseModal}>
              Done
            </Button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
