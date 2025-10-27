// src/app/chat/error.tsx
"use client";

export default function ChatError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center">
      <h2 className="text-xl font-semibold text-red-600 mb-2">
        Something went wrong 😕
      </h2>
      <p className="text-gray-500 text-sm">{error.message}</p>
      <button
        onClick={reset}
        className="mt-4 bg-blue-500 text-white px-4 py-2 rounded-lg"
      >
        Try again
      </button>
    </div>
  );
}
