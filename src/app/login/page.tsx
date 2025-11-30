// src/app/login/page.tsx
"use client";

import { getBrowserClient } from "@/utils/supabase/browserSingleton";
import { CheckIcon } from "@heroicons/react/24/outline";
import { ArrowRightIcon } from "@heroicons/react/24/solid";
// import { createClient } from "@/utils/supabase/client";

import Link from "next/link";

export default function LoginPage() {
  const supabase = getBrowserClient();

  const loginWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/chat`,
      },
    });
    if (error) console.error("Login error:", error.message);
  };

  return (
    <div className="h-screen flex flex-col items-center justify-center gap-16 px-4 bg-[#F5F1EB]">
      {/* Heading */}
      <div>
        <div className=" font-space-grotesk font-bold flex items-baseline space-x-2 text-center justify-center">
          <p className="sm:text-8xl text-6xl bg-gradient-to-r from-lime-600 to-cyan-800 text-transparent bg-clip-text">
            Lets Chat
          </p>
          <p className="sm:text-5xl text-2xl bg-gradient-to-br from-blue-700 to-purple-700 text-transparent bg-clip-text">
            2.0
          </p>
        </div>
        <p className="text-center font-space-grotesk text-md sm:text-xl italic text-gray-500 pt-3">
          A Chat App with Realtime Msg Power
        </p>
      </div>

      {/* Chat Preview */}
      <div className="flex flex-col gap-6 w-[320px]">
        {/* Left Message */}
        <div className=" flex justify-start">
          <div className="bg-white text-gray-900 rounded-2xl shadow-sm py-2 px-4 max-w-[80%]">
            <p className="leading-snug">Hello, whats up... 👋</p>
            <div className="flex justify-end mt-1">
              <span className="text-gray-400 text-xs font-medium">
                10:20 AM
              </span>
            </div>
          </div>
        </div>

        {/* Right Message */}
        <div className=" flex justify-end">
          <div className="bg-[#d9ffd2] text-gray-900 rounded-2xl shadow py-2 px-4 max-w-[80%]">
            <p className="leading-snug">Nice and Pumped 💪</p>

            <div className="flex justify-end items-center gap-1 mt-1">
              <span className="text-gray-500 text-xs font-medium">
                10:21 AM
              </span>

              {/* Double Tick */}
              <div className="relative text-blue-500">
                <CheckIcon className="w-4 h-4 absolute -right-1 opacity-70" />
                <CheckIcon className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Left Message */}
        <div className=" flex justify-start">
          <div className="bg-white text-gray-900 rounded-2xl shadow-sm py-2 px-4 max-w-[80%]">
            <p className="leading-snug">Ready to Rock & Roll 🚀🔥</p>
            <div className="flex justify-end mt-1">
              <span className="text-gray-400 text-xs font-medium">
                10:22 AM
              </span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <button
          onClick={loginWithGoogle}
          className="
      bg-black text-white px-6 py-2 rounded-full font-medium 
      hover:bg-gray-800 transition-all cursor-pointer
      shadow-lg shadow-gray-400 
      flex items-center gap-2 transform hover:px-10 duration-300
      group hover:shadow-xl
    "
        >
          Get Started
          <ArrowRightIcon
            className="
        w-5 h-5 inline-block ml-2 transition-all duration-300
        group-hover:translate-x-2
      "
          />
        </button>
      </div>

      <Link
        href="https://usamabar.framer.website/"
        className="underline text-gray-400 hover:text-gray-700"
      >
        Design and Developed By Usama
      </Link>
    </div>
  );
}
