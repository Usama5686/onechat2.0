"use client";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import React, { useState } from "react";

const Layout = () => {
  const [isExpanded, setIsExpanded] = useState(true);

  const toggleSidebar = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside
        className={`bg-gray-800 text-white transition-all duration-300 ease-in-out relative ${
          isExpanded ? "w-[30%]" : "w-[0%] "
        }`}
      >
        <div className="p-4 flex flex-col items-center">
          <button
            onClick={toggleSidebar}
            className="mt-auto px-1 py-4 bg-gray-600 text-white rounded-r-sm shadow-lg focus:outline-none absolute top-0 -right-7"
          >
            {isExpanded ? (
              <ChevronLeftIcon className="inline-block w-5 h-5 ml-2" />
            ) : (
              <ChevronRightIcon className="inline-block w-5 h-5 ml-2 relative " />
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 transition-all duration-300 ease-in-out p-8 overflow-y-auto">
        <h1 className="text-4xl font-bold mb-4">Main Content</h1>
        <p>
          This is the main content area of the application. It will
          automatically resize as the sidebar expands and shrinks.
        </p>
        {/* Placeholder for lots of content to show scrolling works */}
        <div className="mt-10 h-[200vh] bg-gray-200 p-4 rounded-md">
          <p>Scrollable content here...</p>
        </div>
      </main>
    </div>
  );
};

export default Layout;
