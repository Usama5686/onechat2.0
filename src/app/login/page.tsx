// src/app/login/page.tsx
"use client";

import { createClient } from "@/utils/supabase/client";
import Image from "next/image";

export default function LoginPage() {
  const supabase = createClient();

  const loginWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) console.error("Login error:", error.message);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <Image
        src="/chat.png"
        alt="WhatsApp logo"
        width={150}
        height={150}
        sizes="(max-width: 768px) 100vw, 33vw"
        className="max-w-xs h-auto"
        priority
      />
      <h1 className="text-2xl font-bold text-gray-500">One on One Chat</h1>

      <button
        onClick={loginWithGoogle}
        className="px-4 py-2  text-black rounded hover:bg-gray-50 transition flex items-center gap-2 border border-gray-200 shadow-md cursor-pointer"
      >
        <span>Sign in with Google</span>
        <div>
          <Image
            src="/google.png"
            alt="google logo"
            width={20}
            height={20}
            className="max-w-xs h-auto"
            priority
          />
        </div>
      </button>
    </div>
  );
}
