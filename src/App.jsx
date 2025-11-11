// src/App.jsx
// Enhanced UI for Base Transfer (React + Tailwind v4.1.17)
// - Dark mode via data-theme attribute
// - After successful send: change "Kirim" -> "Reset", clicking Reset clears form and returns to initial state

import React, { useEffect, useState } from "react";

function formatIDR(num) {
  try {
    return "Rp" + Number(num).toLocaleString("id-ID");
  } catch {
    return num;
  }
}

export default function App() {
  // Theme (uses data-theme attribute on <html>)
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "dark") return true;
      if (saved === "light") return false;
    } catch {}
    return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  // Form / preview / state
  const [to, setTo] = useState("");
  const [idr, setIdr] = useState("");
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [txHash, setTxHash] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [countdown, setCountdown] = useState(null);

  // New: indicates a successful send completed
  const [sentSuccess, setSentSuccess] = useState(false);

  // Balance state (fetched from server)
  const [balance, setBalance] = useState(null);

  // Apply/remove data-theme attribute on <html> and persist choice
  useEffect(() => {
    const root = document.documentElement;
    try {
      if (dark) root.setAttribute("data-theme", "dark");
      else root.removeAttribute("data-theme");
    } catch (e) {}
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  }, [dark]);

  // Fetch balance (optional endpoint /api/balance)
  async function fetchBalance() {
    try {
      const res = await fetch("/api/balance");
      if (!res.ok) {
        setBalance(null);
        return;
      }
      const j = await res.json();
      const idrFormatted = j.idr ? formatIDR(j.idr) : null;
      setBalance({ eth: j.eth, idr: j.idr, idrFormatted });
    } catch (e) {
      setBalance(null);
    }
  }

  useEffect(() => {
    fetchBalance();
  }, []);

  // Estimate handler
  async function handleEstimate() {
    setError(null);
    setPreview(null);
    setTxHash(null);
    setSentSuccess(false);
    if (!to || !idr) {
      setError("Masukkan alamat tujuan dan jumlah IDR.");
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
      if (!res.ok) throw new Error(j.error || "Estimate gagal");
      setPreview(j);
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  // Send handler (after user confirmed)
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
      if (!res.ok) throw new Error(j.error || "Kirim gagal");
      setTxHash(j.txHash);

      // mark success so UI switches button to Reset
      setSentSuccess(true);

      // start 10s countdown then refresh balance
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

  // Reset handler: clear form and preview and return to initial state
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
    // optionally refresh balance
    fetchBalance();
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 dark:text-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-white dark:bg-gray-800 shadow-lg rounded-2xl p-6 relative">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-semibold">Base Transfer — UI</h1>
          <div className="flex items-center gap-3">
            {balance ? (
              <div className="text-sm text-slate-600 dark:text-gray-300">
                💰 Saldo: <span className="font-medium">{balance.eth} ETH</span>{" "}
                {balance.idrFormatted ? <span className="text-xs">({balance.idrFormatted})</span> : null}
              </div>
            ) : (
              <div className="text-sm text-slate-500">💰 Saldo: —</div>
            )}
            <button
              onClick={() => setDark((d) => !d)}
              aria-pressed={dark}
              aria-label="Toggle dark mode"
              className="text-sm bg-slate-200 dark:bg-gray-700 rounded px-3 py-1"
            >
              {dark ? "☀️ Light" : "🌙 Dark"}
            </button>
          </div>
        </div>

        <label className="block mb-3">
          <div className="text-sm mb-1">Alamat Tujuan</div>
          <input
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full rounded border px-3 py-2 bg-transparent dark:bg-gray-700"
            placeholder="0x..."
          />
        </label>

        <label className="block mb-4">
          <div className="text-sm mb-1">Jumlah (IDR)</div>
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

          {/* Conditional: show Reset button when sentSuccess is true */}
          {!sentSuccess ? (
            <button
              onClick={() => setConfirmOpen(true)}
              disabled={loading || !preview}
              className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
            >
              Kirim
            </button>
          ) : (
            <button
              onClick={handleReset}
              className="px-4 py-2 rounded bg-gray-500 text-white"
            >
              Reset
            </button>
          )}
        </div>

        {loading && <div className="mt-4 h-1 bg-emerald-500 animate-pulse rounded-full"></div>}

        {error && <div className="mt-3 text-red-600 text-sm">❌ {error}</div>}

        {preview && (
          <div className="mt-4 p-4 border rounded bg-slate-50 dark:bg-gray-700 text-sm">
            <div className="font-medium mb-2">📋 Ringkasan Transaksi</div>
            <div className="leading-6">
              <div>
                <strong>Ke:</strong> {preview.to}
              </div>
              <div>
                <strong>ETH:</strong> {preview.ethAmount ?? "(kurs tidak tersedia)"}
              </div>
              <div>
                <strong>Gas Fee (ETH):</strong> {preview.gasFeeEth}
              </div>
              <div>
                <strong>Gas Fee (IDR):</strong> {preview.gasFeeIDR ? formatIDR(preview.gasFeeIDR) : "(kurs tidak tersedia)"}
              </div>
              <div>
                <strong>Total (ETH):</strong> {preview.totalEth}
              </div>
            </div>
          </div>
        )}

        {txHash && (
          <div className="mt-4 p-3 rounded bg-green-100 dark:bg-green-700 border border-green-300 text-sm">
            ✅ Transaksi dikirim —{" "}
            <a
              href={`https://basescan.org/tx/${txHash}`}
              className="text-blue-600 underline"
              target="_blank"
              rel="noreferrer"
            >
              Lihat di Basescan
            </a>
          </div>
        )}

        {countdown && <div className="mt-3 text-sm text-slate-500">⏳ Menunggu sinkronisasi saldo: {countdown}s</div>}

        {/* Confirmation modal */}
        {confirmOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-80 text-center">
              <div className="text-lg font-semibold mb-3">Konfirmasi Transaksi</div>
              <p className="text-sm mb-4">
                Apakah kamu yakin ingin mengirim <strong>{idr}</strong> IDR ke alamat tujuan?
              </p>
              <div className="flex justify-center gap-3">
                <button onClick={handleSend} className="bg-blue-600 text-white px-4 py-2 rounded">
                  Ya
                </button>
                <button onClick={() => setConfirmOpen(false)} className="bg-slate-300 dark:bg-gray-700 px-4 py-2 rounded">
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
