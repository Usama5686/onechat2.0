// src/components/ChatHeader.tsx

import Image from "next/image";
import {
  EllipsisHorizontalCircleIcon,
  MagnifyingGlassIcon,
  PhoneIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/outline";

function ChatHeader({
  otherEmail,
  avatarUrl,
}: {
  otherEmail: string;
  avatarUrl?: string | null;
}) {
  return (
    <div className="border-gray-400 shadow-base-300 p-4 font-semibold text-gray-700 bg-[#ffffff] flex justify-between items-center">
      <div className="flex gap-2 items-center">
        {/* Avatar */}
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

        {/* Email */}
        <div className="flex flex-col">
          <span className="font-semibold text-sm md:text-base">
            {otherEmail}
          </span>
          {/* No typing, online, or last-seen */}
        </div>
      </div>

      {/* Action Icons */}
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
