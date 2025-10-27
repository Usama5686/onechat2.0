// src/components/Sidebar.tsx
"use client";

import { logoutAction } from "@/app/action";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import NewChatModalDialog from "./NewChatModalDialog";
import Link from "next/link";
import toast from "react-hot-toast";
import { createClient } from "@/utils/supabase/client";
import dayjs from "dayjs"; // ✅ for time formatting
import relativeTime from "dayjs/plugin/relativeTime";
import { usePathname } from "next/navigation";
import ChatListItem from "./ChatListItem";
dayjs.extend(relativeTime);

function Sidebar({ user }: { user: any }) {
  const pathname = usePathname();

  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});
  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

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

  // ⚡ Subscribe to realtime chat changes
  // 💬 Listen for new messages to refresh last message in sidebar
  useEffect(() => {
    const channel = supabase
      .channel("wp_messages_realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "wp_messages" },
        (payload) => {
          console.log("💬 New message inserted:", payload);
          fetchChats(); // refresh sidebar chats so last_message updates
        }
      )
      .subscribe((status) => console.log("🔌 Messages channel:", status));

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  // 👇 Typing status listener (lightweight broadcast)
  useEffect(() => {
    const channel = supabase.channel("global-typing");

    channel.on("broadcast", { event: "typing" }, (payload) => {
      const { chat_id, sender, isTyping } = payload.payload;

      // skip if current user is sender
      if (sender === user.email) return;

      setTypingUsers((prev) => ({
        ...prev,
        [chat_id]: isTyping,
      }));

      // auto-remove typing after 5 seconds to avoid stuck state
      if (isTyping) {
        setTimeout(() => {
          setTypingUsers((prev) => ({
            ...prev,
            [chat_id]: false,
          }));
        }, 2000);
      }
    });

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, user.email]);

  // 🕒 Helper: format timestamp (same-day = time, else = date)
  // const formatTimestamp = (ts: string | null) => {
  //   if (!ts) return "";
  //   const date = dayjs(ts);
  //   const now = dayjs();

  //   if (date.isSame(now, "day")) {
  //     return date.format("h:mm A"); // same day → show time
  //   } else if (date.isSame(now.subtract(1, "day"), "day")) {
  //     return "Yesterday";
  //   } else if (now.diff(date, "day") < 7) {
  //     return date.format("ddd"); // show weekday
  //   } else {
  //     return date.format("MMM D"); // e.g., Oct 25
  //   }
  // };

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
            <ChatListItem
              key={chat.chat_id}
              chat={chat}
              pathname={pathname}
              typingUsers={typingUsers}
            />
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
