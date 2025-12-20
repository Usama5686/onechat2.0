// src/components/NewChatModalDialog.tsx

"use client";

import { useRouter } from "next/navigation";

// ===============================
// React imports
// ===============================
import React, { useState } from "react";

// ===============================
// New chat modal dialog component
// Allows user to create a new chat by entering an email
// ===============================
function NewChatModalDialog({ onChatCreated }: { onChatCreated?: () => void }) {
  const router = useRouter();
  // Loading state for create chat action
  const [loading, setLoading] = useState(false);

  // ===============================
  // Handle create chat button click
  // ===============================
  const handleCreateChat = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    // Get email input element directly from DOM
    const emailInput = document.getElementById(
      "chat-email-input"
    ) as HTMLInputElement | null;

    // Read and trim email value
    const email = emailInput?.value?.trim();

    // Validate email input
    if (!email) {
      alert("Please enter an email");
      return;
    }

    setLoading(true);

    try {
      // Send request to backend API to create a new chat
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetEmail: email }),
      });

      const data = await res.json();

      if (res.ok) {
        // Chat created successfully
        console.log("✅ Chat created:", data.chat);
        onChatCreated?.(); // 🔥 notify sidebar
        router.push(`/chat/${data.chat.chat_id}`);

        (
          document.getElementById("new_chat_modal") as HTMLDialogElement
        )?.close();
      } else {
        // API returned an error
        alert(data.error || "Error creating chat");
      }
    } catch (err) {
      // Network or unexpected error
      console.error("Error:", err);
      alert("Something went wrong");
    } finally {
      // Reset loading state
      setLoading(false);
    }
  };

  return (
    // Modal dialog container
    <dialog id="new_chat_modal" className="modal">
      <div className="modal-box w-xs">
        {/* Dialog form */}
        <form method="dialog" className="flex flex-col items-center gap-4">
          {/* Modal header */}
          <div>
            <h3 className="font-bold text-2xl text-gray-600">
              Create New Chat
            </h3>
            <p className="font-medium italic text-xs text-center text-gray-400">
              Enter Email Address
            </p>
          </div>

          {/* Email input */}
          <input
            id="chat-email-input"
            type="email"
            placeholder="email@gmail.com"
            className="border border-gray-300 rounded-sm px-2 py-1 w-full my-4 focus:outline-none"
          />

          {/* Action buttons */}
          <div className="flex justify-center gap-3 w-full">
            {/* Close dialog button */}
            <button className="btn btn-outline btn-neutral rounded-md shadow-sm">
              Close
            </button>

            {/* Create chat button */}
            <button
              type="button"
              className="rounded-md btn btn-neutral"
              onClick={handleCreateChat}
              disabled={loading}
            >
              {loading ? "Creating..." : "Create Chat"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

export default NewChatModalDialog;
