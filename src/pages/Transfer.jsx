import React, { useEffect, useState } from "react";

/**
 * src/pages/Transfer.jsx
 * - Modal "Insufficient Balance" kini otomatis mengikuti warna utama (var(--btn-primary))
 * - Tombol "Top up" dihapus
 * - Tampilan modal lebih elegan dan harmonis di light/dark mode
 */

function formatIDR(num) {
  try {
    return "Rp" + Number(num).toLocaleString("id-ID");
  } catch {
    return num;
  }
}

const ETH_ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

export default function Transfer({ initialBalance, onBalanceRefresh }) {
  const [to, setTo] = useState("");
  const [idr, setIdr] = useState("");
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [txHash, setTxHash] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [balance, setBalance] = useState(initialBalance ?? null);

  // Validation states
  const [toError, setToError] = useState(null);
  const [idrError, setIdrError] = useState(null);
  const [toTouched, setToTouched] = useState(false);
  const [idrTouched, setIdrTouched] = useState(false);
  const [focusField, setFocusField] = useState(null);

  // Insufficient balance modal
  const [insufficientModalOpen, setInsufficientModalOpen] = useState(false);
  const [insufficientData, setInsufficientData] = useState({
    requiredEth: 0,
    balanceEth: 0,
  });

  useEffect(() => setBalance(initialBalance ?? null), [initialBalance]);

  async function fetchBalance() {
    try {
      const res = await fetch("/api/balance");
      if (!res.ok) return;
      const j = await res.json();
      setBalance({ eth: j.eth, idr: j.idr, idrFormatted: j.idrFormatted });
      if (typeof onBalanceRefresh === "function") onBalanceRefresh();
    } catch {}
  }

  useEffect(() => {
    fetchBalance();
  }, []);

  // === Validation ===
  function validateAddress(value) {
    if (!value) return "Recipient address is required.";
    if (!ETH_ADDRESS_RE.test(value.trim()))
      return "Invalid address. Use 0x... (40 hex chars).";
    return null;
  }

  function validateIdr(value) {
    if (!value) return "Amount (IDR) is required.";
    if (!/^\d+$/.test(value)) return "Amount must contain only numbers.";
    const n = Number(value);
    if (n <= 0) return "Amount must be greater than 0.";
    return null;
  }

  function handleIdrChange(e) {
    const cleaned = e.target.value.replace(/\D/g, "");
    setIdr(cleaned);
  }

  useEffect(() => setToError(validateAddress(to)), [to]);
  useEffect(() => setIdrError(validateIdr(idr)), [idr]);

  // === Auto-estimate ===
  useEffect(() => {
    const vTo = validateAddress(to);
    const vIdr = validateIdr(idr);
    setToError(vTo);
    setIdrError(vIdr);

    if (vTo || vIdr) {
      setPreview(null);
      setError(null);
      return;
    }

    const idrNum = Number(idr);
    if (isNaN(idrNum) || idrNum <= 0) {
      setPreview(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setError(null);
      setLoading(true);
      setPreview(null);
      try {
        const res = await fetch("/api/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ to: to.trim(), idr: idrNum }),
        });
        const j = await res.json();
        if (!res.ok) {
          if (!cancelled) setError(j?.error || "Estimate failed");
        } else {
          if (!cancelled) setPreview(j);
        }
      } catch (e) {
        if (!cancelled) setError(e.message || String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 600);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [to, idr]);

  // Get total ETH from preview safely
  function getPreviewTotalEth() {
    if (!preview) return NaN;
    const raw =
      preview.totalEth ??
      preview.valueEth ??
      preview.ethAmount ??
      preview.amountEth ??
      preview.total ??
      null;
    const n = raw != null ? Number(String(raw)) : NaN;
    return Number.isFinite(n) ? n : NaN;
  }

  // === Send transaction ===
  async function handleSend() {
    const vTo = validateAddress(to);
    const vIdr = validateIdr(idr);
    setToError(vTo);
    setIdrError(vIdr);
    if (vTo || vIdr) return;

    const requiredEth = getPreviewTotalEth();
    const balanceEth = balance?.eth ? Number(String(balance.eth)) : NaN;

    if (isNaN(requiredEth)) {
      setError("Cannot determine required ETH from estimate.");
      return;
    }

    if (isNaN(balanceEth)) {
      setError("Balance unavailable — cannot verify funds.");
      return;
    }

    if (requiredEth > balanceEth) {
      setInsufficientData({ requiredEth, balanceEth });
      setInsufficientModalOpen(true);
      return;
    }

    setConfirmOpen(false);
    setError(null);
    setTxHash(null);
    setLoading(true);
    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: to.trim(), idr: Number(idr) }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Send failed");
      setTxHash(j.txHash);
      setSentSuccess(true);

      let c = 10;
      setCountdown(c);
      const iv = setInterval(() => {
        c -= 1;
        setCountdown(c);
        if (c <= 0) {
          clearInterval(iv);
          setCountdown(null);
          fetchBalance();
        }
      }, 1000);
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setTo("");
    setIdr("");
    setPreview(null);
    setTxHash(null);
    setError(null);
    setConfirmOpen(false);
    setCountdown(null);
    setLoading(false);
    setSentSuccess(false);
    setToTouched(false);
    setIdrTouched(false);
    setInsufficientModalOpen(false);
    fetchBalance();
  }

  // === Total IDR display ===
  let totalInIDR = null;
  try {
    const totalEth = parseFloat(
      preview?.totalEth ?? preview?.valueEth ?? preview?.ethAmount ?? "NaN"
    );
    const ethPriceIDR = parseFloat(
      preview?.ethPriceIDR ?? preview?.idrPerEth ?? preview?.priceIdr ?? "NaN"
    );
    if (!isNaN(totalEth) && !isNaN(ethPriceIDR))
      totalInIDR = totalEth * ethPriceIDR;
  } catch {}

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold">Base Transfer — UI</h1>
        {balance && (
          <div className="text-sm text-slate-600 dark:text-gray-300">
            💰 <span className="font-medium">{balance.eth} ETH</span>{" "}
            {balance.idrFormatted && (
              <span className="text-xs">({balance.idrFormatted})</span>
            )}
          </div>
        )}
      </div>

      {/* Form: Recipient */}
      <label className="block mb-3">
        <div className="text-sm mb-1">Recipient Address</div>
        <input
          value={to}
          onChange={(e) => setTo(e.target.value)}
          onFocus={() => setFocusField("to")}
          onBlur={() => {
            setFocusField(null);
            setToTouched(true);
          }}
          placeholder="0x..."
          className="w-full rounded-lg border px-3 py-2 bg-white dark:bg-gray-800 text-sm transition-shadow duration-150"
          style={{
            borderWidth: "1px",
            borderColor:
              focusField === "to"
                ? "var(--btn-primary)"
                : toError && toTouched
                ? "rgba(240,72,72,0.9)"
                : "rgba(15,23,42,0.08)",
            boxShadow:
              focusField === "to"
                ? "0 6px 20px rgba(73,147,250,0.08)"
                : "none",
          }}
        />
        {toError && toTouched && (
          <div className="validation-pill">⚠️ {toError}</div>
        )}
      </label>

      {/* Form: Amount */}
      <label className="block mb-4">
        <div className="text-sm mb-1">Amount (IDR)</div>
        <input
          value={idr}
          onChange={handleIdrChange}
          onFocus={() => setFocusField("idr")}
          onBlur={() => {
            setFocusField(null);
            setIdrTouched(true);
          }}
          placeholder="150000"
          inputMode="numeric"
          pattern="[0-9]*"
          className="w-full rounded-lg border px-3 py-2 bg-white dark:bg-gray-800 text-sm transition-shadow duration-150"
          style={{
            borderWidth: "1px",
            borderColor:
              focusField === "idr"
                ? "var(--btn-primary)"
                : idrError && idrTouched
                ? "rgba(240,72,72,0.9)"
                : "rgba(15,23,42,0.08)",
            boxShadow:
              focusField === "idr"
                ? "0 6px 20px rgba(73,147,250,0.08)"
                : "none",
          }}
        />
        {idrError && idrTouched && (
          <div className="validation-pill">⚠️ {idrError}</div>
        )}
      </label>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 items-center">
        {!sentSuccess ? (
          <button
            onClick={() => setConfirmOpen(true)}
            disabled={loading || !preview || !!toError || !!idrError}
            className="btn-primary px-4 py-2 rounded-md text-sm"
          >
            Send
          </button>
        ) : (
          <button
            onClick={handleReset}
            className="px-4 py-2 rounded-md text-sm"
            style={{ backgroundColor: "var(--btn-primary)", color: "#fff" }}
          >
            Reset
          </button>
        )}
      </div>

      {loading && (
        <div className="mt-4 h-1 bg-slate-200 animate-pulse rounded-full"></div>
      )}

      {/* Transaction Summary */}
      {preview && (
        <div
          className="mt-4 p-4 rounded-xl text-sm border bg-white dark:bg-gray-800 transition-all duration-300"
          style={{
            borderColor: "rgba(15,23,42,0.06)",
            boxShadow:
              "0 8px 24px rgba(15,23,42,0.08), 0 12px 36px rgba(73,147,250,0.06)",
          }}
        >
          <div className="font-medium mb-2 flex items-center gap-2">
            <span>📋</span>
            <span>Transaction Summary</span>
          </div>
          <div className="leading-6 text-sm space-y-1">
            <div><strong>To:</strong> {preview.to}</div>
            <div><strong>ETH:</strong> {preview.ethAmount ?? "(unavailable)"}</div>
            <div><strong>Gas Fee (ETH):</strong> {preview.gasFeeEth}</div>
            <div>
              <strong>Gas Fee (IDR):</strong>{" "}
              {preview.gasFeeIDR
                ? formatIDR(preview.gasFeeIDR)
                : "(kurs tidak tersedia)"}
            </div>
            <div><strong>Total (ETH):</strong> {preview.totalEth}</div>
            <div>
              <strong>Total (IDR):</strong>{" "}
              {totalInIDR ? (
                <span className="font-semibold" style={{ color: "var(--btn-primary)" }}>
                  {formatIDR(Math.round(totalInIDR))}
                </span>
              ) : (
                <span className="text-slate-600 dark:text-gray-300">
                  (kurs tidak tersedia)
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Transaction sent success */}
      {txHash && (
        <div className="mt-4 success-box" role="status">
          <span style={{ fontSize: 20 }}>✅</span>
          <div>
            <div className="font-medium success-title">Transaction Sent</div>
            <a
              href={`https://basescan.org/tx/${txHash}`}
              className="success-link"
              target="_blank"
              rel="noreferrer"
            >
              View on Basescan
            </a>
          </div>
        </div>
      )}

      {countdown && (
        <div className="mt-3 text-sm countdown-text">
          ⏳ Syncing balance in {countdown}s...
        </div>
      )}

      {/* Confirm Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-80 text-center shadow-2xl">
            <div className="text-lg font-semibold mb-3">Confirm Transaction</div>
            <p className="text-sm mb-4">
              Are you sure you want to send <strong>{idr}</strong> IDR?
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => {
                  setConfirmOpen(false);
                  handleSend();
                }}
                className="btn-primary text-white px-4 py-2 rounded"
              >
                Yes
              </button>
              <button
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 rounded border"
                style={{ borderColor: "rgba(15,23,42,0.06)" }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Insufficient balance modal */}
      {insufficientModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-60">
          <div
            className="rounded-xl p-6 w-96 text-center shadow-2xl border"
            style={{
              backgroundColor: "var(--btn-primary)",
              borderColor: "rgba(255,255,255,0.15)",
              color: "#fff",
            }}
          >
            <div className="text-lg font-semibold mb-2">Insufficient Balance</div>
            <p className="text-sm mb-4 opacity-90">
              Your wallet balance is insufficient to cover this transaction.
            </p>

            <div className="text-sm mb-4">
              <div>
                Required:{" "}
                <strong>
                  {Number(insufficientData.requiredEth).toLocaleString(
                    undefined,
                    { maximumFractionDigits: 8 }
                  )}{" "}
                  ETH
                </strong>
              </div>
              <div>
                Balance:{" "}
                <strong>
                  {Number(insufficientData.balanceEth).toLocaleString(
                    undefined,
                    { maximumFractionDigits: 8 }
                  )}{" "}
                  ETH
                </strong>
              </div>
            </div>

            <div className="flex justify-center gap-3">
              <button
                onClick={() => setInsufficientModalOpen(false)}
                className="px-4 py-2 rounded border border-white/40 hover:bg-white/15 transition"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setInsufficientModalOpen(false);
                  handleReset();
                }}
                className="px-4 py-2 rounded bg-white/20 hover:bg-white/30 transition"
              >
                Reset Form
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
