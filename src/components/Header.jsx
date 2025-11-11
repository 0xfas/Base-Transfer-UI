// src/components/Header.jsx
import React from "react";

export default function Header({
  route,
  setRoute,
  dark,
  setDark,
  balance,
  menuOpen,
  setMenuOpen,
}) {
  return (
    <header className="fixed top-0 left-0 right-0 backdrop-blur bg-white/70 dark:bg-gray-900/70 border-b border-gray-200 dark:border-gray-700 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => { setRoute("home"); setMenuOpen(false); }}
            className="font-bold text-xl"
            aria-label="Go home"
          >
            ⚡ Base Transfer
          </button>

          <nav className="hidden md:flex gap-5 ml-6">
            <button
              onClick={() => setRoute("home")}
              className={`text-sm ${route === "home" ? "text-blue-600 dark:text-blue-300 font-medium" : "text-slate-700 dark:text-gray-300"}`}
            >
              Home
            </button>
            <button
              onClick={() => setRoute("transfer")}
              className={`text-sm ${route === "transfer" ? "text-blue-600 dark:text-blue-300 font-medium" : "text-slate-700 dark:text-gray-300"}`}
            >
              Base Transfer
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {balance && (
            <div className="hidden sm:block text-xs text-slate-600 dark:text-gray-300">
              💰 {balance.eth} ETH {balance.idrFormatted && <span className="ml-1 text-[11px] opacity-80">({balance.idrFormatted})</span>}
            </div>
          )}

          <button
            onClick={() => setDark((d) => !d)}
            className="text-sm bg-slate-200 dark:bg-gray-700 px-3 py-1 rounded-md"
            aria-label="Toggle theme"
          >
            {dark ? "☀️ Light" : "🌙 Dark"}
          </button>

          <button
            className="md:hidden p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            ☰
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden flex flex-col bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 px-4 pb-3">
          <button onClick={() => { setRoute("home"); setMenuOpen(false); }} className="py-2 text-sm text-left">Home</button>
          <button onClick={() => { setRoute("transfer"); setMenuOpen(false); }} className="py-2 text-sm text-left">Base Transfer</button>
        </div>
      )}
    </header>
  );
}
