// src/components/LoginButton.tsx

"use client";

import { getBrowserClient } from "@/utils/supabase/browserSingleton";
import { ArrowRightIcon } from "@heroicons/react/24/outline";

// import { createClient } from "@/utils/supabase/client";

const supabase = getBrowserClient();
// const supabase = createClient();

export default function LoginButton() {
  const loginWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/chat`,
      },
    });
    if (error) console.error("Error signing in:", error.message);
  };

  return (
    <>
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
    </>
  );
}
