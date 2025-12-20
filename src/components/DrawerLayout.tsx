// src/components/DrawerLayout.tsx

"use client";

// ===============================
// React imports
// ===============================
import { useState } from "react";

// ===============================
// Icons for sidebar toggle
// ===============================
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

// ===============================
// Drawer layout component
// Provides a collapsible sidebar with main content area
// ===============================
export default function DrawerLayout({
  sidebar,
  children,
}: {
  sidebar: React.ReactNode; // Sidebar content
  children: React.ReactNode; // Main page content
}) {
  // Sidebar open/close state
  const [open, setOpen] = useState(true);

  return (
    // Root container
    <div className="flex h-screen relative overflow-hidden">
      {/* ===============================
          SIDEBAR
          =============================== */}
      <aside
        className={`
          bg-white border-r border-gray-200 shadow-lg 
          h-screen transition-all duration-300 ease-in-out relative
          ${open ? "w-[90%] sm:w-[60%] md:w-[30%]" : "w-[0%]"}
        `}
      >
        {/* Sidebar content wrapper (fades in/out) */}
        <div
          className={`
            px-4 pt-4
            ${open ? "opacity-100" : "opacity-0"}
            transition-opacity duration-200
          `}
        >
          {sidebar}
        </div>

        {/* Sidebar toggle button */}
        <button
          onClick={() => setOpen(!open)}
          className="
            absolute top-4 -right-4 z-50 
            bg-gray-500 text-white px-0 py-2 rounded-sm shadow 
            hover:bg-gray-700 transition cursor-pointer
          "
        >
          {/* Toggle icon based on sidebar state */}
          {open ? (
            <ChevronLeftIcon className="w-5 h-5" />
          ) : (
            <ChevronRightIcon className="w-5 h-5" />
          )}
        </button>
      </aside>

      {/* ===============================
          MAIN CONTENT
          =============================== */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-gray-50">
        {children}
      </main>
    </div>
  );
}
