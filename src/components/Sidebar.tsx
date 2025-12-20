"use client";

// ===============================
// Actions & utilities
// ===============================
import { logoutAction } from "@/app/action";

// ===============================
// Next.js & React imports
// ===============================
import Image from "next/image";
import React, { useEffect, useState, useCallback, useRef } from "react";

// ===============================
// Icons
// ===============================
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";

// ===============================
// Local components
// ===============================
import NewChatModalDialog from "./NewChatModalDialog";
import ChatListItem from "./ChatListItem";

// ===============================
// Notifications & date utilities
// ===============================
import toast from "react-hot-toast";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

// ===============================
// Navigation & Supabase
// ===============================
import { usePathname } from "next/navigation";
import { getBrowserClient } from "@/utils/supabase/browserSingleton";

// Enable relative time formatting (e.g. "2 minutes ago")
dayjs.extend(relativeTime);

// ===============================
// Sidebar component
// Displays chat list, search, new chat, and logout
// ===============================
function Sidebar({ user }: { user: any }) {
  // Current route pathname
  const pathname = usePathname();

  // Supabase browser client
  const supabase = getBrowserClient();

  // ===============================
  // State
  // ===============================
  const [chats, setChats] = useState<any[]>([]); // User's chat list
  const [loading, setLoading] = useState(true); // Initial loading state

  // Track first load to avoid unnecessary loading spinners
  const hasLoadedOnce = useRef(false);

  // ================================
  // 🔥 CLIENT-SIDE CHAT FETCH
  // Fetch chats using Supabase RPC
  // ================================
  const fetchChats = useCallback(async () => {
    try {
      // Show loader only on first fetch
      if (!hasLoadedOnce.current) {
        setLoading(true);
      }

      // Get authenticated user
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      // Call database function to fetch chats + avatars
      const { data, error } = await supabase.rpc(
        "get_user_chats_with_avatars",
        { user_email: authUser.email }
      );

      if (error) throw error;

      // Update chat list
      setChats(data || []);
      hasLoadedOnce.current = true;
    } catch (err: any) {
      toast.error(err.message || "Unable to load chats");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  // ================================
  // 🔥 INITIAL LOAD
  // ================================
  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  // ================================
  // 🔥 REALTIME CHAT UPDATES
  // Refresh sidebar when new messages arrive
  // ================================
  useEffect(() => {
    const channel = supabase
      .channel("sidebar-messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "wp_messages",
        },
        () => {
          fetchChats();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, fetchChats]);

  return (
    <div>
      {/* ===============================
          Header
          =============================== */}
      <div className="flex flex-col gap-2 sm:gap-3">
        <div className="flex items-center justify-between">
          <span className="font-extrabold text-lg sm:text-xl">Chats</span>

          {/* New chat button */}
          <PlusIcon
            className="h-5 w-5 sm:h-6 sm:w-6 text-gray-600 cursor-pointer hover:text-green-600 transition transform duration-200 bg-green-100 rounded-md animate-pulse"
            onClick={() =>
              (
                document.getElementById(
                  "new_chat_modal"
                ) as HTMLDialogElement | null
              )?.showModal()
            }
          />

          {/* New chat modal */}
          <NewChatModalDialog onChatCreated={fetchChats} />
        </div>

        {/* Search input (UI only) */}
        <div className="border border-gray-300 flex items-center rounded-md px-2 py-1 gap-2 text-gray-500">
          <MagnifyingGlassIcon className="h-5 w-5" />
          <input
            type="text"
            placeholder="Search chats"
            className="text-xs w-full focus:outline-none"
          />
        </div>
      </div>

      {/* ===============================
          Chat list
          =============================== */}
      <div className="mt-6 space-y-3 overflow-y-auto h-[80vh] py-3">
        {loading ? (
          <p className="text-gray-500 text-sm">Loading chats...</p>
        ) : chats.length === 0 ? (
          <p className="text-gray-500 text-sm">No chats yet</p>
        ) : (
          chats.map((chat) => (
            <ChatListItem key={chat.chat_id} chat={chat} pathname={pathname} />
          ))
        )}
      </div>

      {/* ===============================
          Logged-in user + logout
          =============================== */}
      <form
        action={logoutAction}
        className="absolute bottom-0 left-0 right-0 p-4 bg-white"
      >
        <div className="flex flex-col md:flex-row items-center gap-2 w-full">
          {/* User avatar */}
          <div className="relative w-10 h-10 rounded-full border-2 border-gray-200">
            <Image
              src={user.user_metadata.avatar_url}
              alt={user.email}
              fill
              className="rounded-full object-cover"
            />
          </div>

          {/* Logout button */}
          <button
            type="submit"
            className="cursor-pointer btn bg-gray-700 text-white px-3 text-xs rounded-md"
          >
            Logout
          </button>
        </div>
      </form>
    </div>
  );
}

export default Sidebar;
