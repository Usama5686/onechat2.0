// src/components/NewChatModalDialog.tsx

"use client";

import React, { useState } from "react";

function NewChatModalDialog() {
  const [loading, setLoading] = useState(false);

  const handleCreateChat = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const emailInput = document.getElementById(
      "chat-email-input"
    ) as HTMLInputElement | null;

    const email = emailInput?.value?.trim();
    if (!email) {
      alert("Please enter an email");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetEmail: email }),
      });

      const data = await res.json();
      if (res.ok) {
        console.log("✅ Chat created:", data.chat);
        // Optional: Redirect or update your chat list
        (
          document.getElementById("new_chat_modal") as HTMLDialogElement
        )?.close();
      } else {
        alert(data.error || "Error creating chat");
      }
    } catch (err) {
      console.error("Error:", err);
      alert("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog id="new_chat_modal" className="modal">
      <div className="modal-box w-xs">
        <form method="dialog" className="flex flex-col items-center gap-4">
          <div>
            <h3 className="font-bold text-2xl  text-gray-600">
              Create New Chat
            </h3>
            <p className="font-medium italic text-xs text-center  text-gray-400">
              Enter Email Address
            </p>
          </div>

          <input
            id="chat-email-input"
            type="email"
            placeholder="email@gmail.com"
            className="border border-gray-300 rounded-sm px-2 py-1 w-full my-4 focus:outline-none"
          />
          <div className="flex justify-center  gap-3 w-full">
            <button className=" btn btn-outline btn-neutral rounded-md shadow-sm">
              Close
            </button>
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
