"use client";

import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

export default function DrawerLayout({
  sidebar,
  children,
}: {
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);

  return (
    <div className="flex h-screen relative">
      {/* SIDEBAR */}
      <aside
        className={`
          bg-white border-r border-gray-200 shadow-lg 
          h-screen transition-all duration-300 ease-in-out relative
          ${open ? "w-[90%] sm:w-[60%] md:w-[30%]" : "w-[0%]"}
        `}
      >
        {/* Actual content inside sidebar */}
        <div
          className={`
            px-4 pt-4
            ${
              open ? "opacity-100" : "opacity-0"
            } transition-opacity duration-200`}
        >
          {sidebar}
        </div>

        {/* Toggle button */}
        <button
          onClick={() => setOpen(!open)}
          className="
            absolute top-4 -right-3 z-50 
            bg-gray-500 text-white px-0 py-2 rounded-sm shadow 
            hover:bg-gray-700 transition cursor-pointer
          "
        >
          {open ? (
            <ChevronLeftIcon className="w-5 h-5" />
          ) : (
            <ChevronRightIcon className="w-5 h-5" />
          )}
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-gray-50">
        {children}
      </main>
    </div>
  );
}
