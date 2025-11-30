// src/components/LoginButton.tsx

"use client";

import { getBrowserClient } from "@/utils/supabase/browserSingleton";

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
      <button
        onClick={loginWithGoogle}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
      >
        Sign in with Google
      </button>
    </>
  );
}
