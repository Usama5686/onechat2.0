// src/components/ChatListItem.tsx

"use client";

import Link from "next/link";
import Image from "next/image";
import React from "react";

interface ChatListItemProps {
  chat: any;
  pathname: string;
  typingUsers: Record<string, boolean>;
}

const ChatListItem: React.FC<ChatListItemProps> = ({
  chat,
  pathname,
  typingUsers,
}) => {
  const isActive = pathname === `/chat/${chat.chat_id}`;
  const avatarSrc =
    chat.avatar_url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      chat.otherEmail
    )}&background=0D8ABC&color=fff`;

  // const lastMessage = typingUsers[chat.chat_id]
  //   ? "typing..."
  //   : chat.last_message || "No messages yet";

  const lastMessage = typingUsers[chat.chat_id] && "typing...";

  return (
    <Link
      key={chat.chat_id}
      href={`/chat/${chat.chat_id}`}
      className={`block transition-all duration-200 ${
        isActive ? "bg-gray-100" : "hover:bg-gray-100 active:bg-gray-200"
      } rounded-xl`}
    >
      {/* 🟢 MOBILE VIEW (<640px) */}
      <div className="flex sm:hidden items-center gap-3 px-3 py-3">
        {/* Avatar */}
        <div className="relative w-12 h-12 rounded-full overflow-hidden border border-gray-200 flex-shrink-0">
          <Image
            src={avatarSrc}
            alt={chat.otherEmail}
            fill
            className="object-cover rounded-full"
          />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-center">
            <div className="font-semibold text-gray-800 text-[15px] truncate">
              {chat.otherEmail}
            </div>
            <div className="text-[10px] text-gray-400">
              {/* you can add formatTimestamp here */}
            </div>
          </div>

          <div
            className={`truncate text-xs ${
              typingUsers[chat.chat_id]
                ? "text-green-600 italic"
                : "text-gray-500"
            }`}
          >
            {lastMessage}
          </div>
        </div>
      </div>

      {/* 💻 DESKTOP VIEW (≥640px) */}
      <div className="hidden sm:flex items-center gap-3 px-3 py-2">
        <div className="relative w-10 h-10 rounded-full overflow-hidden border border-gray-200">
          <Image
            src={avatarSrc}
            alt={chat.otherEmail}
            fill
            className="rounded-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-center">
            <div className="font-medium text-sm truncate text-gray-800">
              {chat.otherEmail}
            </div>
          </div>
          <div
            className={`text-xs text-gray-500 truncate italic ${
              typingUsers[chat.chat_id] ? "text-green-600" : ""
            }`}
          >
            {lastMessage}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ChatListItem;
