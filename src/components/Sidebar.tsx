// src/components/Sidebar.tsx
"use client";

import { logoutAction } from "@/app/action";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import NewChatModalDialog from "./NewChatModalDialog";
import toast from "react-hot-toast";
// import { createClient } from "@/utils/supabase/client";
import dayjs from "dayjs"; // ✅ for time formatting
import relativeTime from "dayjs/plugin/relativeTime";
import { usePathname } from "next/navigation";
import ChatListItem from "./ChatListItem";
import { getBrowserClient } from "@/utils/supabase/browserSingleton";
dayjs.extend(relativeTime);

function Sidebar({ user }: { user: any }) {
  const pathname = usePathname();

  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  // const supabase = createClient();
  const supabase = getBrowserClient();

  // 🧠 Fetch chats
  const fetchChats = async () => {
    try {
      const res = await fetch("/api/chat-list", { method: "GET" });
      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.message || data.error || "Failed to load chats");
      }

      setChats(data.chats || []);
    } catch (err: any) {
      console.error("Error fetching chats:", err);
      toast.error(err.message || "Unable to load chats");
    } finally {
      setLoading(false);
    }
  };

  // 🌀 Load chats initially
  useEffect(() => {
    fetchChats();
  }, []);

  // ⚡ Listen for chat updates (last_message / last_message_at)
  useEffect(() => {
    const channel = supabase
      .channel("chat-updates")
      .on("broadcast", { event: "chat_updated" }, (payload: any) => {
        console.log("🧩 Chat updated:", payload);
        fetchChats(); // refresh sidebar so latest message + order updates
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  return (
    <div>
      {/* Header */}

      <div className="flex flex-col gap-2 sm:gap-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="font-extrabold text-lg sm:text-xl">Chats</span>
          <PlusIcon
            className="h-5 w-5 sm:h-6 sm:w-6 text-gray-600 cursor-pointer hover:text-green-700 transition transform duration-200"
            onClick={() =>
              (
                document.getElementById(
                  "new_chat_modal"
                ) as HTMLDialogElement | null
              )?.showModal()
            }
          />

          <NewChatModalDialog />
        </div>

        {/* Search bar */}
        <div className="border border-gray-300 flex items-center rounded-md px-2 py-1  gap-2 text-gray-500">
          <MagnifyingGlassIcon className="h-5 w-5" />
          <input
            type="text"
            placeholder="Search chats"
            className="text-xs  w-full focus:outline-none"
          />
        </div>
      </div>

      {/* Chat list */}
      <div className="mt-6 space-y-3 overflow-y-auto h-[80vh] py-3 ">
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

      {/* Logged-in user avatar */}
      <form
        action={logoutAction}
        className="absolute bottom-0 left-0 right-0 p-4 bg-white"
      >
        <div className="flex flex-col md:flex-row  items-center gap-2 w-full ">
          <div className="relative w-10 h-10 rounded-full border-2 border-gray-200">
            <Image
              src={user.user_metadata.avatar_url}
              alt={user.email}
              fill
              className="rounded-full object-cover"
            />
          </div>
          <button
            type="submit"
            className="cursor-pointer btn bg-gray-700 text-white px-3  text-xs rounded-md"
          >
            Logout
          </button>
        </div>
      </form>
    </div>
  );
}

export default Sidebar;
