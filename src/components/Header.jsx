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
    <header className="fixed top-0 left-0 right-0 backdrop-blur bg-white/70 dark:bg-[#1a1b2e]/70 border-b border-gray-200 dark:border-gray-700 z-50 transition-colors">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Logo & navigation */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => { setRoute("home"); setMenuOpen(false); }}
            className="font-bold text-xl text-slate-800 dark:text-gray-100"
            aria-label="Go home"
          >
            ⚡ Base Transfer
          </button>

          <nav className="hidden md:flex gap-5 ml-6">
            <button
              onClick={() => setRoute("home")}
              className={`text-sm transition-colors ${
                route === "home"
                  ? "text-blue-600 dark:text-[#6E8CFB] font-medium"
                  : "text-slate-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-[#6E8CFB]"
              }`}
            >
              Home
            </button>
            <button
              onClick={() => setRoute("transfer")}
              className={`text-sm transition-colors ${
                route === "transfer"
                  ? "text-blue-600 dark:text-[#6E8CFB] font-medium"
                  : "text-slate-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-[#6E8CFB]"
              }`}
            >
              Base Transfer
            </button>
          </nav>
        </div>

        {/* Balance & toggle */}
        <div className="flex items-center gap-4">
          {balance && (
            <div className="hidden sm:block text-xs text-slate-600 dark:text-gray-300">
              💰 {balance.eth} ETH{" "}
              {balance.idrFormatted && (
                <span className="ml-1 text-[11px] opacity-80">({balance.idrFormatted})</span>
              )}
            </div>
          )}

          {/* Elegant toggle button */}
          <button
            onClick={() => setDark((d) => !d)}
            className="btn-toggle"
            aria-pressed={!!dark}
            aria-label="Toggle theme"
            data-state={dark ? "on" : "off"}
          >
            <span className="toggle-icon icon-sun" aria-hidden>☀️</span>
            <span className="toggle-icon icon-moon" aria-hidden>🌙</span>
            <span className="toggle-dot" aria-hidden></span>
          </button>

          {/* mobile menu button */}
          <button
            className="md:hidden p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            ☰
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden flex flex-col bg-white dark:bg-[#242654] border-t border-gray-200 dark:border-gray-700 px-4 pb-3 transition-colors">
          <button onClick={() => { setRoute("home"); setMenuOpen(false); }} className="py-2 text-sm text-left dark:hover:text-[#6E8CFB]">Home</button>
          <button onClick={() => { setRoute("transfer"); setMenuOpen(false); }} className="py-2 text-sm text-left dark:hover:text-[#6E8CFB]">Base Transfer</button>
        </div>
      )}
    </header>
  );
}
