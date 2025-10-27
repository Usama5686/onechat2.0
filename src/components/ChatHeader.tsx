// src/components/ChatHeader.tsx

import { useEffect, useState } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import Image from "next/image";
import {
  EllipsisHorizontalCircleIcon,
  MagnifyingGlassIcon,
  PhoneIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/outline";
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);

function ChatHeader({
  otherEmail,
  avatarUrl,
  isTyping = false,
  onlineUsers = [],
  lastSeen = null,
}: {
  otherEmail: string;
  avatarUrl?: string | null;
  isTyping?: boolean;
  onlineUsers?: string[];
  lastSeen?: string | null;
}) {
  const isOnline = onlineUsers.includes(otherEmail);

  // 👇 Add this line
  const [tick, setTick] = useState(0);

  // 🔁 Force re-render every 60 seconds to refresh dayjs().fromNow()
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="border-gray-400 shadow-base-300 p-4 font-semibold text-gray-700 bg-[#ffffff] flex justify-between items-center">
      <div className="flex gap-2 items-center">
        {avatarUrl && (
          <div className="relative w-10 h-10 rounded-full border-2 border-gray-200">
            <Image
              src={
                avatarUrl ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                  otherEmail
                )}&background=0D8ABC&color=fff`
              }
              alt={otherEmail}
              fill
              className="rounded-full object-cover"
            />
          </div>
        )}
        <div className="flex flex-col">
          <span className="font-semibold text-sm md:text-base">
            {otherEmail}
          </span>

          {isTyping ? (
            <span className="text-xs text-gray-400 italic">typing...</span>
          ) : isOnline ? (
            <span className="text-xs text-gray-500 font-light">online</span>
          ) : lastSeen ? (
            <span className="text-xs text-gray-400">
              last seen {dayjs.utc(lastSeen).tz(dayjs.tz.guess()).fromNow()}
            </span>
          ) : null}
        </div>
      </div>

      <div className="text-gray-500 md:flex gap-4 hidden">
        <VideoCameraIcon className="h-5 w-5" />
        <PhoneIcon className="h-5 w-5" />
        <MagnifyingGlassIcon className="h-5 w-5" />
        <EllipsisHorizontalCircleIcon className="h-5 w-5" />
      </div>
    </div>
  );
}

export default ChatHeader;
