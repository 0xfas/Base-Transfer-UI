import React, { useEffect, useState, useRef } from "react";

export default function Header({
  route,
  setRoute,
  dark,
  setDark,
  menuOpen,
  setMenuOpen,
}) {
  const [balance, setBalance] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(false);

  const mountedRef = useRef(true);

  async function fetchBalance() {
    const base = (import.meta.env.VITE_SERVER_API || "").replace(/\/$/, "");
    const url = base ? `${base}/api/balance` : `/api/balance`;
    try {
      setBalanceLoading(true);
      const resp = await fetch(url, { cache: "no-store" });
      if (!mountedRef.current) return;
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const json = await resp.json();
  // show full precision as returned by the server (formatEther -> decimal string)
  const ethStr = json?.eth ? String(json.eth) : null;
  const idr = json?.idrFormatted ?? (json?.idr ? `Rp${Number(json.idr).toLocaleString("id-ID")}` : null);
      if (mountedRef.current) setBalance({ eth: ethStr, idr });
    } catch (err) {
      if (mountedRef.current) setBalance(null);
    } finally {
      if (mountedRef.current) setBalanceLoading(false);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    fetchBalance();
    const iv = setInterval(fetchBalance, 60_000);
    const onRefresh = () => fetchBalance();
    window.addEventListener("balance:refresh", onRefresh);
    return () => {
      mountedRef.current = false;
      clearInterval(iv);
      window.removeEventListener("balance:refresh", onRefresh);
    };
  }, []);
  return (
    <>
      <header className="fixed top-0 left-0 right-0 backdrop-blur bg-white/70 dark:bg
#gray-900/70 border-b border-gray-200 dark:border-gray-700 z-50">                        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between
">                                                                                         {/* === LEFT: Brand + Nav === */}
        <div className="flex items-center gap-3">
          {/* Logo / Home Button */}
          <button
            onClick={() => {
              setRoute("home");
              setMenuOpen(false);
            }}
            className="font-bold text-xl title-primary"
            aria-label="Go home"
          >
            ⚡ Base Transfer
          </button>

          {/* Navigation Links */}
          <nav className="hidden md:flex gap-5 ml-6">
            <button
              onClick={() => setRoute("home")}
              className={`text-sm ${
                route === "home"
                  ? "text-blue-600 dark:text-blue-300 font-medium"
                  : "text-slate-700 dark:text-gray-300"
              }`}
            >
              Home
            </button>
            <button
              onClick={() => setRoute("transfer")}
              className={`text-sm ${
                route === "transfer"
                  ? "text-blue-600 dark:text-blue-300 font-medium"
                  : "text-slate-700 dark:text-gray-300"
              }`}
            >
              Base Transfer
            </button>
            
          </nav>
        </div>

        {/* === RIGHT: Toggle Theme + Mobile Menu === */}
        <div className="flex items-center gap-4">
          {/* Desktop balance placed next to toggle */}
          <div className="hidden md:flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <div className="text-xs text-slate-400">Saldo</div>
            <div className="balance-pill">
              {balanceLoading ? (
                <span className="text-xs">Memuat...</span>
              ) : balance ? (
                <span className="text-xs font-medium">{balance.eth} ETH{balance.idr ? ` • ${balance.idr}` : ""}</span>
              ) : (
                <span className="text-xs">—</span>
              )}
            </div>
          </div>
          {/* Toggle Dark / Light Mode */}
          <button
            onClick={() => setDark((d) => !d)}
            className="btn-toggle"
            data-state={dark ? "on" : "off"}
            aria-label="Toggle theme"
          >
            <span className="toggle-icon icon-sun">☀️</span>
            <span className="toggle-icon icon-moon">🌙</span>
            <span className="toggle-dot"></span>
          </button>

          {/* removed mobile hamburger: navigation handled by bottom nav on mobile */}
        </div>
      </div>

      {/* Mobile menu removed: navigation is available via the fixed bottom nav */}

      </header>

      {/* Mobile bottom navigation (fixed) - replaces top mobile menu for quick access */}
      <div className="mobile-bottom-nav md:hidden">
        <div className="max-w-6xl mx-auto px-4 flex justify-around items-center h-14">
          <button
            onClick={() => { setRoute("home"); setMenuOpen(false); }}
            className={`nav-btn flex flex-col items-center justify-center gap-0.5 ${route === "home" ? "active" : ""}`}
            aria-label="Home"
          >
            <span style={{ fontSize: 18 }}>🏠</span>
            <span className="text-[11px]">Home</span>
          </button>

          <button
            onClick={() => { setRoute("transfer"); setMenuOpen(false); }}
            className={`nav-btn flex flex-col items-center justify-center gap-0.5 ${route === "transfer" ? "active" : ""}`}
            aria-label="Transfer"
          >
            <span style={{ fontSize: 18 }}>⚡</span>
            <span className="text-[11px]">Transfer</span>
          </button>
        </div>
      </div>
    </>
  );
}
