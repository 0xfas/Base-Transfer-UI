// src/App.jsx
import React, { useEffect, useState } from "react";
import Header from "./components/Header";
import Home from "./pages/Home";
import Transfer from "./pages/Transfer";

export default function App() {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "dark") return true;
      if (saved === "light") return false;
    } catch {}
    return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const [route, setRoute] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  }, [dark]);

  async function fetchBalance() {
    try {
      const res = await fetch("/api/balance");
      if (!res.ok) return;
      const j = await res.json();
      setBalance({ eth: j.eth, idr: j.idr, idrFormatted: j.idrFormatted });
    } catch {}
  }

  useEffect(() => {
    fetchBalance();
    const iv = setInterval(fetchBalance, 60_000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="min-h-screen relative bg-transparent flex flex-col items-center pt-20 p-6">
      {/* background layers (CSS in src/css/global.css) */}
      <div className="global-bg-layer layer--z-20 layer-global-bg" aria-hidden="true" />
      <div className="global-bg-layer layer--z-19 layer-lines" aria-hidden="true" />
      <div className="global-bg-layer layer--z-18 layer-spotlights" aria-hidden="true" />
      <div className="global-bg-layer layer--z-17 layer-vignette" aria-hidden="true" />

      <Header
        route={route}
        setRoute={setRoute}
        dark={dark}
        setDark={setDark}
        balance={balance}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
      />

      <main className="w-full max-w-6xl">
        <div className="home-panel mx-4 md:mx-6 lg:mx-8">
          <div className="p-6">
            {route === "home" ? (
              <Home onGoToTransfer={() => setRoute("transfer")} />
            ) : (
              <Transfer initialBalance={balance} onBalanceRefresh={fetchBalance} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
