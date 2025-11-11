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

  const [route, setRoute] = useState("home"); // 'home' | 'transfer'
  const [menuOpen, setMenuOpen] = useState(false);
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  }, [dark]);

  // fetch balance for header display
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
    // optionally refresh periodically
    const iv = setInterval(fetchBalance, 60_000); // every 60s
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 dark:text-gray-100 flex flex-col items-center pt-20 p-6">
      <Header
        route={route}
        setRoute={setRoute}
        dark={dark}
        setDark={setDark}
        balance={balance}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
      />

      <main className="w-full max-w-4xl">
        <div className="bg-white dark:bg-gray-800 shadow-lg rounded-2xl p-6">
          {route === "home" ? (
            <Home onGoToTransfer={() => setRoute("transfer")} />
          ) : (
            <Transfer initialBalance={balance} onBalanceRefresh={fetchBalance} />
          )}
        </div>
      </main>
    </div>
  );
}
