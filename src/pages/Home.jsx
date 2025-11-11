// src/pages/Home.jsx
import React from "react";

export default function Home({ onGoToTransfer }) {
  return (
    <section className="relative overflow-hidden rounded-2xl">
      {/* === Background grid pattern (blueprint / paper style) === */}
      <div
        className="absolute inset-0 -z-10 opacity-40 dark:opacity-15 layer-lines"
        aria-hidden="true"
      ></div>

      {/* === Content === */}
      <div className="space-y-6 relative z-10">
        {/* Judul */}
        <div className="text-center">
          <h2 className="text-3xl font-bold">Welcome to Base Transfer</h2>
          <p className="mt-2 text-slate-600 dark:text-gray-300">
            Simple, secure ETH transfers on the Base Mainnet — with fee
            estimates, dark mode and transaction logs.
          </p>
        </div>

        {/* Fitur utama */}
        <div className="grid sm:grid-cols-2 gap-4 mt-6">
          <div className="home-card">
            <h3 className="font-semibold">Quick Transfer</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-gray-200">
              Enter recipient and amount in IDR, get an instant ETH conversion &
              gas estimate, then send.
            </p>
          </div>

          <div className="home-card">
            <h3 className="font-semibold">Transaction Logs</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-gray-200">
              Successful transactions are stored locally in{" "}
              <code>transactions.json</code> for review.
            </p>
          </div>

          <div className="home-card">
            <h3 className="font-semibold">Dark Mode</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-gray-200">
              Theme preference is saved and applied instantly across the app.
            </p>
          </div>

          <div className="home-card">
            <h3 className="font-semibold">Designed for Builders</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-gray-200">
              Lightweight, no-nonsense UI for quick on-chain transfers on Base.
            </p>
          </div>
        </div>

        {/* Tombol utama */}
        <div className="flex items-center justify-center gap-4 mt-8">
          <button
            onClick={onGoToTransfer}
            className="btn-primary shadow hover:shadow-lg transition-all duration-300"
          >
            Go to Base Transfer
          </button>

          <a
            href="#donate"
            className="px-6 py-3 border rounded-md text-sm text-slate-700 dark:text-gray-200 hover:bg-slate-100 dark:hover:bg-gray-700 transition-all duration-300"
          >
            Donate
          </a>
        </div>

        {/* Footer */}
        <footer
          id="donate"
          className="text-center text-sm text-slate-500 dark:text-gray-300 mt-8"
        >
          ♦️ Ethereum donation:{" "}
          <code className="donate-code">
            0x8B42A04627120f4e23c8702d2b8127A3827aDcf9
          </code>
        </footer>
      </div>
    </section>
  );
}
