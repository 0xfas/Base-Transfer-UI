// src/pages/Transfer.jsx
import React, { useEffect, useState } from "react";

function formatIDR(num) {
  try {
    return "Rp" + Number(num).toLocaleString("id-ID");
  } catch {
    return num;
  }
}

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

  // Keep displayed balance up-to-date in this page (optional)
  const [balance, setBalance] = useState(initialBalance ?? null);

  useEffect(() => {
    setBalance(initialBalance ?? null);
  }, [initialBalance]);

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
    // optional: refresh local balance on mount
    fetchBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleEstimate() {
    setError(null);
    setPreview(null);
    setTxHash(null);
    setSentSuccess(false);
    if (!to || !idr) {
      setError("Please enter recipient and amount (IDR).");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, idr }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Estimate failed");
      setPreview(j);
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleSend() {
    setConfirmOpen(false);
    setError(null);
    setTxHash(null);
    setLoading(true);
    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, idr }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Send failed");
      setTxHash(j.txHash);
      setSentSuccess(true);

      // countdown and refresh balance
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
    fetchBalance();
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold">Base Transfer — UI</h1>
      </div>

      <label className="block mb-3">
        <div className="text-sm mb-1">Recipient Address</div>
        <input
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="w-full rounded border px-3 py-2 bg-transparent dark:bg-gray-700"
          placeholder="0x..."
        />
      </label>

      <label className="block mb-4">
        <div className="text-sm mb-1">Amount (IDR)</div>
        <input
          value={idr}
          onChange={(e) => setIdr(e.target.value)}
          className="w-full rounded border px-3 py-2 bg-transparent dark:bg-gray-700"
          placeholder="150000"
        />
      </label>

      <div className="flex gap-3">
        <button
          onClick={handleEstimate}
          disabled={loading}
          className="px-4 py-2 rounded bg-emerald-500 text-white disabled:opacity-50"
        >
          Estimate
        </button>

        {!sentSuccess ? (
          <button
            onClick={() => setConfirmOpen(true)}
            disabled={loading || !preview}
            className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
          >
            Send
          </button>
        ) : (
          <button onClick={handleReset} className="px-4 py-2 rounded bg-gray-500 text-white">
            Reset
          </button>
        )}
      </div>

      {loading && <div className="mt-4 h-1 bg-emerald-500 animate-pulse rounded-full"></div>}
      {error && <div className="mt-3 text-red-600 text-sm">❌ {error}</div>}

      {preview && (
        <div className="mt-4 p-4 border rounded bg-slate-50 dark:bg-gray-700 text-sm">
          <div className="font-medium mb-2">📋 Transaction Summary</div>
          <div className="leading-6">
            <div><strong>To:</strong> {preview.to}</div>
            <div><strong>ETH:</strong> {preview.ethAmount ?? "(unavailable)"}</div>
            <div><strong>Gas Fee (ETH):</strong> {preview.gasFeeEth}</div>
            <div><strong>Gas Fee (IDR):</strong> {preview.gasFeeIDR ? formatIDR(preview.gasFeeIDR) : "(unavailable)"}</div>
            <div><strong>Total (ETH):</strong> {preview.totalEth}</div>
          </div>
        </div>
      )}

      {txHash && (
        <div className="mt-4 p-3 rounded bg-green-100 dark:bg-green-700 border border-green-300 text-sm">
          ✅ Transaction Sent —{" "}
          <a
            href={`https://basescan.org/tx/${txHash}`}
            className="underline text-blue-700 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-400 transition-colors"
            target="_blank"
            rel="noreferrer"
          >
            View on Basescan
          </a>
        </div>
      )}

      {countdown && <div className="mt-3 text-sm text-slate-500">⏳ Syncing balance in {countdown}s...</div>}

      {confirmOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-80 text-center">
            <div className="text-lg font-semibold mb-3">Confirm Transaction</div>
            <p className="text-sm mb-4">
              Are you sure you want to send <strong>{idr}</strong> IDR to this address?
            </p>
            <div className="flex justify-center gap-3">
              <button onClick={handleSend} className="bg-blue-600 text-white px-4 py-2 rounded">
                Yes
              </button>
              <button onClick={() => setConfirmOpen(false)} className="bg-slate-300 dark:bg-gray-700 px-4 py-2 rounded">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
