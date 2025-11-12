import React, { useEffect, useState } from "react";

/* Transfer page:
   - validation: ETH address + IDR only digits
   - auto-estimate (debounced) when both fields valid
   - confirm modal, insufficient modal, reset behavior
   - uses CSS classes from global.css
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

  // validation/touched
  const [toTouched, setToTouched] = useState(false);
  const [idrTouched, setIdrTouched] = useState(false);
  const [toError, setToError] = useState(null);
  const [idrError, setIdrError] = useState(null);

  // insufficient modal
  const [insufficientModalOpen, setInsufficientModalOpen] = useState(false);
  const [insufficientData, setInsufficientData] = useState({ requiredEth: 0, balanceEth: 0 });

  useEffect(() => setBalance(initialBalance ?? null), [initialBalance]);

  async function fetchBalance() {
    try {
      const res = await fetch("/api/balance");
      if (!res.ok) return;
      const j = await res.json();
      setBalance({ eth: j.eth, idr: j.idr, idrFormatted: j.idrFormatted });
      if (typeof onBalanceRefresh === "function") onBalanceRefresh();
      try {
        // notify other parts (header) to refresh immediately
        window.dispatchEvent(new CustomEvent("balance:refresh"));
      } catch (e) {
        // ignore
      }
    } catch {}
  }

  useEffect(() => {
    fetchBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // validators
  function validateAddress(value) {
    if (!value) return "Recipient address is required.";
    if (!ETH_ADDRESS_RE.test(value.trim())) return "Invalid address. Use 0x... (40 hex chars).";
    return null;
  }

  function validateIdr(value) {
    if (!value) return "Amount (IDR) is required.";
    if (!/^\d+$/.test(value)) return "Amount must contain only numbers.";
    const n = Number(value);
    if (n <= 0) return "Amount must be greater than 0.";
    return null;
  }

  // input handlers
  function handleToChange(e) {
    setTo(e.target.value);
  }

  function handleIdrChange(e) {
    // strip non-digits
    const cleaned = e.target.value.replace(/\D/g, "");
    setIdr(cleaned);
  }

  useEffect(() => setToError(validateAddress(to)), [to]);
  useEffect(() => setIdrError(validateIdr(idr)), [idr]);

  // auto-estimate (debounced)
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

  // helper to derive total ETH from preview
  function getPreviewTotalEth() {
    if (!preview) return NaN;
    const raw = preview.totalEth ?? preview.valueEth ?? preview.ethAmount ?? preview.amountEth ?? preview.total ?? null;
    const n = raw != null ? Number(String(raw)) : NaN;
    return Number.isFinite(n) ? n : NaN;
  }

  // compute totalInIDR (if possible)
  let totalInIDR = null;
  try {
    const totalEthRaw = preview?.totalEth ?? preview?.valueEth ?? preview?.ethAmount ?? null;
    const totalEth = totalEthRaw != null ? parseFloat(String(totalEthRaw)) : NaN;
    const priceCandidates = [preview?.idrPerEth, preview?.ethPriceIDR, preview?.priceIdr, preview?.rateIdr];
    const price = priceCandidates.find((p) => p !== undefined && p !== null);
    const ethPriceIDR = price != null ? Number(String(price)) : NaN;
    if (!isNaN(totalEth) && !isNaN(ethPriceIDR)) totalInIDR = totalEth * ethPriceIDR;
  } catch {}

  // send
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

      // countdown & refresh balance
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

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold">Base Transfer — UI</h1>
        {/* header balance intentionally not shown per request */}
      </div>

      {/* Mobile: show balance above Recipient Address for quick glance */}
      <div className="mb-3 md:hidden">
        <div className="text-xs text-slate-400">Saldo</div>
        <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
          {balance == null ? (
            <span className="text-xs">Memuat...</span>
          ) : (
            <span>
              {String(balance.eth)} ETH{balance.idrFormatted ? ` • ${balance.idrFormatted}` : balance.idr ? ` • Rp${Number(balance.idr).toLocaleString("id-ID")}` : ""}
            </span>
          )}
        </div>
      </div>

      {/* Recipient */}
      <label className="block mb-3">
        <div className="text-sm mb-1">Recipient Address</div>
        <input
          value={to}
          onChange={handleToChange}
          onBlur={() => setToTouched(true)}
          placeholder="0x..."
          className="input-base"
          aria-invalid={!!toError}
        />
        {toError && toTouched && <div className="validation-pill">⚠️ {toError}</div>}
      </label>

      {/* Amount */}
      <label className="block mb-4">
        <div className="text-sm mb-1">Amount (IDR)</div>
        <input
          value={idr}
          onChange={handleIdrChange}
          onBlur={() => setIdrTouched(true)}
          placeholder="150000"
          inputMode="numeric"
          pattern="[0-9]*"
          className="input-base"
          aria-invalid={!!idrError}
        />
        {idrError && idrTouched && <div className="validation-pill">⚠️ {idrError}</div>}
      </label>

      {/* Actions */}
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
          <button onClick={handleReset} className="btn-primary px-4 py-2 rounded-md text-sm">
            Reset
          </button>
        )}
      </div>

      {loading && <div className="mt-4 h-1 bg-slate-200 animate-pulse rounded-full" />}

      {error && (
        <div className="mt-3 p-3 rounded-md text-sm" role="alert" style={{ border: "1px solid rgba(240,72,72,0.25)", backgroundColor: "rgba(255,245,245,0.9)", color: "rgb(153,27,27)" }}>
          ❌ {error}
        </div>
      )}

      {/* Transaction Summary */}
      {preview && (
        <div className="mt-4 tx-summary">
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
              {preview.gasFeeIDR ? formatIDR(preview.gasFeeIDR) : "(kurs tidak tersedia)"}
            </div>
            <div><strong>Total (ETH):</strong> {preview.totalEth}</div>
            <div>
              <strong>Total (IDR):</strong>{" "}
              {totalInIDR ? (
                <span className="font-semibold">
                  {formatIDR(Math.round(totalInIDR))}
                </span>
              ) : (
                <span className="text-slate-600 dark:text-gray-300">(kurs tidak tersedia)</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Success box */}
      {txHash && (
        <div className="mt-4 success-box" role="status">
          <span style={{ fontSize: 20 }}>✅</span>
          <div>
            <div className="font-medium success-title">Transaction Sent</div>
            <a href={`https://basescan.org/tx/${txHash}`} className="success-link" target="_blank" rel="noreferrer">View on Basescan</a>
          </div>
        </div>
      )}

      {countdown && <div className="mt-3 text-sm countdown-text">⏳ Syncing balance in {countdown}s...</div>}

      {/* Confirm modal */}
      {confirmOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="text-lg font-semibold mb-3">Confirm Transaction</div>
            <p className="text-sm mb-4">Are you sure you want to send <strong>{idr}</strong> IDR?</p>
            <div className="modal-actions">
              <button onClick={() => { setConfirmOpen(false); handleSend(); }} className="btn-primary">Yes</button>
              <button onClick={() => setConfirmOpen(false)} className="btn-neutral">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Insufficient balance modal (same visual) */}
      {insufficientModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="text-lg font-semibold mb-3">Insufficient Balance</div>
            <p className="text-sm mb-4 text-slate-700 dark:text-gray-200">Your wallet balance is insufficient to cover this transaction.</p>

            <div className="text-sm mb-4">
              <div>Required: <strong>{Number(insufficientData.requiredEth).toFixed(6)} ETH</strong></div>
              <div>Balance: <strong>{Number(insufficientData.balanceEth).toFixed(6)} ETH</strong></div>
            </div>

            <div className="modal-actions">
              <button onClick={() => setInsufficientModalOpen(false)} className="btn-neutral">Close</button>
              <button onClick={() => { setInsufficientModalOpen(false); handleReset(); }} className="btn-primary">Reset Form</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
