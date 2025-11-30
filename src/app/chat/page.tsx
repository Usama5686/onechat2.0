// src/app/chat/page.tsx

import Image from "next/image";

export default function EmptyChatPage() {
  return (
    <div className="flex items-center justify-center h-full text-gray-400 bg-gray-100">
      <div className="flex flex-col items-center gap-4">
        <Image
          src="/chat-black.png"
          alt="chat-logo"
          width={100}
          height={100}
          className="max-w-xs h-auto"
          priority
        />
        <p className="text-xl">Select a chat to start messaging</p>
      </div>
    </div>
  );
}
