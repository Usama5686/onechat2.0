// src/components/ChatHeader.tsx

// ===============================
// Next.js image component
// ===============================
import Image from "next/image";

// ===============================
// Icons used in the chat header
// ===============================
import {
  EllipsisHorizontalCircleIcon,
  MagnifyingGlassIcon,
  PhoneIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/outline";

// ===============================
// Chat header component
// Displays avatar, email, online/typing status, and action icons
// ===============================
function ChatHeader({
  otherEmail,
  avatarUrl,
  isOnline,
  isTyping,
}: {
  otherEmail: string; // Email of the other chat participant
  avatarUrl?: string | null; // Optional avatar image URL
  isOnline: boolean; // Online status of the other user
  isTyping: boolean; // Typing indicator state
}) {
  return (
    // Header container
    <div className="border-gray-400 shadow-base-300 p-4 font-semibold text-gray-700 bg-[#ffffff] flex justify-between items-center">
      {/* Left section: Avatar + user info */}
      <div className="flex gap-2 items-center">
        {/* Avatar */}
        {avatarUrl && (
          <div className="relative w-10 h-10 rounded-full border-2 border-gray-200">
            <Image
              // Use provided avatar or fallback to generated avatar
              src={
                avatarUrl ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                  otherEmail
                )}&background=0D8ABC&color=fff`
              }
              alt={otherEmail} // Accessible alt text
              fill // Fill parent container
              className="rounded-full object-cover"
            />
          </div>
        )}

        {/* User email and status */}
        <div className="flex flex-col">
          <span className="font-semibold text-sm md:text-base">
            {otherEmail}
          </span>

          {/* Status text: typing → online → offline */}
          {isTyping ? (
            <span className="text-xs text-gray-500">typing…</span>
          ) : isOnline ? (
            <span className="text-xs text-green-600">online</span>
          ) : (
            <span className="text-xs text-gray-400">offline</span>
          )}
        </div>
      </div>

      {/* Right section: Action icons (hidden on small screens) */}
      <div className="text-gray-500 md:flex gap-4 hidden">
        <VideoCameraIcon className="h-5 w-5" /> {/* Video call */}
        <PhoneIcon className="h-5 w-5" /> {/* Voice call */}
        <MagnifyingGlassIcon className="h-5 w-5" /> {/* Search */}
        <EllipsisHorizontalCircleIcon className="h-5 w-5" />{" "}
        {/* More options */}
      </div>
    </div>
  );
}

export default ChatHeader;
