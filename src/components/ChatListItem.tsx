// src/components/ChatListItem.tsx

"use client";

// ===============================
// Next.js & React imports
// ===============================
import Link from "next/link";
import Image from "next/image";
import React from "react";

// ===============================
// Typing context (shared typing state)
// ===============================
import { useTyping } from "@/context/TypingContext";

// ===============================
// Component props interface
// ===============================
interface ChatListItemProps {
  chat: any; // Chat object (contains chat_id, emails, avatar, last message, etc.)
  pathname: string; // Current route pathname
}

// ===============================
// Chat list item component
// Displays one chat row in chat list (mobile + desktop)
// ===============================
const ChatListItem: React.FC<ChatListItemProps> = ({ chat, pathname }) => {
  // Access global typing state
  const { typingMap } = useTyping();

  // Check if the other user is currently typing in this chat
  const isTyping = typingMap[chat.chat_id];

  // Highlight active chat based on current route
  const isActive = pathname === `/chat/${chat.chat_id}`;

  // Avatar image (use stored avatar or fallback generated avatar)
  const avatarSrc =
    chat.avatar_url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      chat.other_email
    )}&background=0D8ABC&color=fff`;

  return (
    // Entire chat item is clickable (navigates to chat page)
    <Link
      key={chat.chat_id}
      href={`/chat/${chat.chat_id}`}
      className={`block transition-all duration-200 ${
        isActive ? "bg-gray-100" : "hover:bg-gray-100 active:bg-gray-200"
      } rounded-xl`}
      onClick={() => console.log("CHAT ID:", chat.chat_id)}
    >
      {/* ===============================
          🟢 MOBILE VIEW (<640px)
          =============================== */}
      <div className="flex sm:hidden items-center gap-3 px-3 py-3">
        {/* Avatar */}
        <div className="relative w-12 h-12 rounded-full overflow-hidden border border-gray-200 flex-shrink-0">
          <Image
            src={avatarSrc}
            alt={chat.other_email} // Accessible alt text
            fill // Fill avatar container
            className="object-cover rounded-full"
          />
        </div>

        {/* Chat info */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-center">
            {/* User email */}
            <div className="font-semibold text-gray-800 text-[15px] truncate">
              {chat.other_email}
            </div>

            {/* Typing indicator or last message */}
            <div className="text-[10px] text-gray-400">
              {isTyping ? (
                <span className="text-sm text-green-600 italic">typing…</span>
              ) : (
                <span className="text-sm text-gray-500 truncate">
                  {chat.last_message}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ===============================
          💻 DESKTOP VIEW (≥640px)
          =============================== */}
      <div className="hidden sm:flex items-center gap-3 px-3 py-2">
        {/* Avatar */}
        <div className="relative w-10 h-10 rounded-full overflow-hidden border border-gray-200">
          <Image
            src={avatarSrc}
            alt={chat.other_email}
            fill
            className="rounded-full object-cover"
          />
        </div>

        {/* Chat info */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-center">
            {/* User email */}
            <div className="font-medium text-sm truncate text-gray-800">
              {chat.other_email}
            </div>
          </div>

          {/* Typing indicator or last message */}
          <div className="text-xs text-gray-500 truncate">
            {isTyping ? (
              <span className="text-green-600 italic">typing…</span>
            ) : (
              chat.last_message
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ChatListItem;
