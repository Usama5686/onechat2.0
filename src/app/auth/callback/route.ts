// src/app/auth/callback/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  let next = searchParams.get("next") ?? "/chat"; // 👈 redirect to /chat after login

  if (!next.startsWith("/")) {
    next = "/";
  }

  if (code) {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(
      code
    );

    if (!exchangeError) {
      // 🧠 Get user info after session exchange
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user && user.email) {
        // 🕵️ Check if user exists in wp_users
        const { data: existingUser } = await supabase
          .from("wp_users")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!existingUser) {
          // 🪄 Insert new record for first-time login
          const { error: insertError } = await supabase
            .from("wp_users")
            .insert([
              {
                user_id: user.id,
                email: user.email,
                avatar_url:
                  user.user_metadata.avatar_url ||
                  user.user_metadata.picture ||
                  null,
              },
            ]);

          if (insertError) {
            console.error("Error inserting user:", insertError.message);
          } else {
            console.log("✅ New user added on first login:", user.email);
          }
        }
      }

      // ✅ Handle redirect
      //  ! 1
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";
      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${next}/test`);
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${next}/test2`);
      } else {
        return NextResponse.redirect(`${origin}${next}/test3`);
      }
      // ! 1
    }
  }

  return NextResponse.redirect(`${origin}/auth/auth-code-error`);
}
