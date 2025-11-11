import React from "react";

export default function Header({
  route,
  setRoute,
  dark,
  setDark,
  menuOpen,
  setMenuOpen,
}) {
  return (
    <header className="fixed top-0 left-0 right-0 backdrop-blur bg-white/70 dark:bg-gray-900/70 border-b border-gray-200 dark:border-gray-700 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* === LEFT: Brand + Nav === */}
        <div className="flex items-center gap-3">
          {/* Logo / Home Button */}
          <button
            onClick={() => {
              setRoute("home");
              setMenuOpen(false);
            }}
            className="font-bold text-xl"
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

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            ☰
          </button>
        </div>
      </div>

      {/* === Mobile Menu === */}
      {menuOpen && (
        <div className="md:hidden flex flex-col bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 px-4 pb-3">
          <button
            onClick={() => {
              setRoute("home");
              setMenuOpen(false);
            }}
            className="py-2 text-sm text-left"
          >
            Home
          </button>
          <button
            onClick={() => {
              setRoute("transfer");
              setMenuOpen(false);
            }}
            className="py-2 text-sm text-left"
          >
            Base Transfer
          </button>
        </div>
      )}
    </header>
  );
}
