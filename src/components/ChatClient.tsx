// src/components/ChatClient.tsx

"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import { createClient } from "@/utils/supabase/client";
import dayjs from "dayjs";
import ChatHeader from "./ChatHeader";
import {
  CheckIcon,
  MicrophoneIcon,
  PaperAirplaneIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";

interface ChatClientProps {
  chatId: string;
  currentEmail: string;
  otherEmail: string;
  avatarUrl?: string | null;
}

type Message = {
  message_id: string;
  chat_id: string;
  sender_id?: string | null;
  sender_email: string;
  content: string;
  created_at: string;
  delivered_at?: string | null;
  read_at?: string | null;
};

export default function ChatClient({
  chatId,
  currentEmail,
  otherEmail,
  avatarUrl,
}: ChatClientProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [page, setPage] = useState<number>(1);
  const [loadingInitial, setLoadingInitial] = useState<boolean>(true);
  const [loadingOlder, setLoadingOlder] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeout = useRef<NodeJS.Timeout | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [lastSeen, setLastSeen] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);

  const supabase = createClient();
  const PAGE_LIMIT = 20;

  // normalize currentEmail once
  const normalizedCurrentEmail = (currentEmail || "").toLowerCase();

  // Robust scroll to bottom helper
  const scrollToBottom = useCallback((behavior: ScrollBehavior = "auto") => {
    const container = containerRef.current;
    if (!container) return;
    // Wait for DOM to paint/layout. Two rAF ticks are reliable.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // Use scrollTo to precisely position to bottom
        try {
          container.scrollTo({ top: container.scrollHeight, behavior });
        } catch {
          // fallback
          container.scrollTop = container.scrollHeight;
        }
      });
    });
  }, []);

  const fetchMessagesPage = useCallback(
    async (p: number) => {
      try {
        const res = await fetch(
          `/api/messages/get?chat_id=${encodeURIComponent(
            chatId
          )}&page=${p}&limit=${PAGE_LIMIT}`,
          { method: "GET" }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to load messages");
        return {
          messages: (data.messages || []) as Message[],
          hasMore: Boolean(data.hasMore),
        };
      } catch (err: any) {
        console.error("Fetch messages error:", err);
        toast.error(err.message || "Unable to load messages");
        return { messages: [], hasMore: false };
      }
    },
    [chatId]
  );

  // ✅ Mark messages as read (✔✔ blue) when window gains focus
  useEffect(() => {
    const handleFocus = async () => {
      try {
        await fetch("/api/messages/mark-read", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId }),
        });
      } catch (err) {
        console.error("Failed to mark messages as read:", err);
      }
    };

    // Mark immediately on mount (user is already focused in chat)
    handleFocus();

    // Mark again when user refocuses
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [chatId]);

  // initial load: load latest chunk (page 1)
  useEffect(() => {
    let mounted = true;
    async function loadInitial() {
      setLoadingInitial(true);
      const { messages: fetched, hasMore: more } = await fetchMessagesPage(1);
      if (!mounted) return;
      setMessages(fetched);

      // ✅ Mark messages as delivered when chat is opened
      await fetch("/api/messages/mark-delivered", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId }),
      });

      setHasMore(more);
      setPage(1);
      setLoadingInitial(false);
      // robustly scroll to bottom after layout

      scrollToBottom("auto");
    }
    loadInitial();
    return () => {
      mounted = false;
    };
  }, [chatId, fetchMessagesPage, scrollToBottom]);

  // load older messages (page+1) and prepend while preserving scroll position
  const loadOlder = useCallback(
    async (nextPage: number) => {
      if (loadingOlder || !hasMore) return;
      setLoadingOlder(true);

      const container = containerRef.current;
      // measure scroll position to restore later
      const previousScrollHeight = container?.scrollHeight ?? 0;
      const previousScrollTop = container?.scrollTop ?? 0;

      const { messages: olderMsgs, hasMore: more } = await fetchMessagesPage(
        nextPage
      );

      if (olderMsgs.length > 0) {
        // prepend older messages
        setMessages((prev) => {
          // avoid duplicates
          const ids = new Set(prev.map((m) => m.message_id));
          const filtered = olderMsgs.filter((m) => !ids.has(m.message_id));
          return [...filtered, ...prev];
        });

        // Wait for DOM to update and then adjust scroll to keep view stable
        setTimeout(() => {
          if (!container) return;
          const newScrollHeight = container.scrollHeight;
          const scrollDiff = newScrollHeight - previousScrollHeight;
          // restore to approx same visual position
          container.scrollTop = previousScrollTop + scrollDiff;
        }, 0);
      }

      setHasMore(more);
      setPage(nextPage);
      setLoadingOlder(false);
    },
    [fetchMessagesPage, hasMore, loadingOlder]
  );

  // scroll handler: when near top (<= 120px), load older if available
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const scrollTop = container.scrollTop;
        if (scrollTop <= 120 && hasMore && !loadingOlder && !loadingInitial) {
          loadOlder(page + 1);
        }
        ticking = false;
      });
    };

    container.addEventListener("scroll", onScroll);
    return () => container.removeEventListener("scroll", onScroll);
  }, [hasMore, loadingOlder, loadOlder, page, loadingInitial]);

  // realtime subscription for new messages (inserts)
  useEffect(() => {
    const channel = supabase
      .channel(`chat-${chatId}`)
      // 🔹 Handle new messages
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "wp_messages",
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.message_id === newMsg.message_id))
              return prev;
            return [...prev, newMsg];
          });

          const container = containerRef.current;
          const isFromMe =
            (newMsg.sender_email || "").toLowerCase() ===
            normalizedCurrentEmail;
          const nearBottom = container
            ? container.scrollHeight -
                container.scrollTop -
                container.clientHeight <=
              300
            : false;

          if (isFromMe || nearBottom) scrollToBottom("smooth");
        }
      )

      // 🔹 Handle updated messages (read/delivered)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "wp_messages",
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          const updatedMsg = payload.new as Message;
          setMessages((prev) =>
            prev.map((m) =>
              m.message_id === updatedMsg.message_id ? updatedMsg : m
            )
          );
        }
      )
      .subscribe((status) => {
        console.log("💬 Chat channel status:", status);
        if (status === "SUBSCRIBED") {
          console.log("✅ Connected to realtime messages channel:", chatId);
        } else if (status === "CLOSED") {
          console.warn("⚠️ Chat channel closed:", chatId);
        } else if (status === "CHANNEL_ERROR") {
          console.error("❌ Chat channel error:", chatId);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatId, supabase, normalizedCurrentEmail, scrollToBottom]);

  // 👇 Typing indicator listener
  useEffect(() => {
    const channel = supabase.channel(`typing-${chatId}`);

    channel.on("broadcast", { event: "typing" }, (payload) => {
      const { sender, isTyping } = payload.payload;
      if (sender !== currentEmail) {
        setIsTyping(isTyping);
      }
    });

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatId, currentEmail, supabase]);

  // ✅ Presence (online users tracking)
  useEffect(() => {
    const channel = supabase.channel("online-users", {
      config: {
        presence: { key: currentEmail },
      },
    });

    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const users = Object.keys(state);
      setOnlineUsers(users);
    });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, currentEmail]);

  // ✅ Realtime listener for other user's last seen
  useEffect(() => {
    const channel = supabase
      .channel(`lastseen-${otherEmail}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "wp_users",
          filter: `email=eq.${otherEmail}`,
        },
        (payload) => {
          const updated = payload.new?.last_active_at;
          if (updated) {
            setLastSeen(updated);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, otherEmail]);

  // initial fetch of last seen (runs once)
  useEffect(() => {
    async function loadInitialLastSeen() {
      try {
        const res = await fetch(
          `/api/user-lastseen?email=${encodeURIComponent(otherEmail)}`
        );
        const data = await res.json();
        if (res.ok && data.last_seen) {
          setLastSeen(data.last_seen);
        }
      } catch (err) {
        console.error("Failed to load initial last seen:", err);
      }
    }
    loadInitialLastSeen();
  }, [otherEmail]);

  // ⚡ Update last_active_at instantly when tab closes, hidden, or offline
  useEffect(() => {
    const updateActive = async () => {
      try {
        await fetch("/api/user-update-active", { method: "POST" });
      } catch (err) {
        console.error("Failed to update active:", err);
      }
    };

    // When user hides tab or closes window
    const handleVisibilityChange = () => {
      if (document.hidden) updateActive(); // ✅ fix: only when hidden
    };

    const handleBeforeUnload = () => {
      updateActive();
    };

    const handleOffline = () => {
      updateActive();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("offline", handleOffline);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // send message
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    try {
      setSending(true);
      const res = await fetch("/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, content: message }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || data.message || "Failed to send message");
      }
      // clear input immediately
      setMessage("");
      // optimistic scroll: user expects to see their message at bottom
      // realtime will append it shortly; this helps UX
      scrollToBottom("smooth");
      toast.success("Message sent");
    } catch (err: any) {
      console.error("❌ Failed to send message:", err);
      toast.error(err.message || "Could not send message");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#F5F1EB]">
      <ChatHeader
        otherEmail={otherEmail}
        isTyping={isTyping}
        onlineUsers={onlineUsers}
        lastSeen={lastSeen}
        avatarUrl={avatarUrl}
      />

      {/* Messages container */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4"
        style={{ height: "calc(100vh - 160px)" }}
      >
        {/* INNER BOTTOM-ALIGNED CONTAINER */}
        <div className="flex flex-col justify-end gap-3 min-h-full">
          {loadingInitial ? (
            <div className="flex justify-center">
              <p className="text-center text-lg text-gray-400 bg-[#ffffff] w-fit mx-auto px-2 py-1 rounded-full mb-2 shadow-xs">
                Loading...
              </p>
            </div>
          ) : (
            <>
              {loadingOlder && (
                <div className="flex justify-center">
                  <p className="text-center text-xs text-gray-400 bg-[#ffffff] w-fit mx-auto px-2 py-1 rounded-full mb-2 shadow-xs">
                    Loading...
                  </p>
                </div>
              )}

              {messages.map((msg) => {
                const isSender =
                  (msg.sender_email || "").toLowerCase() ===
                  normalizedCurrentEmail;

                return (
                  <div
                    key={msg.message_id}
                    className={`w-full flex ${
                      isSender ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-lg break-all flex flex-col p-2 rounded-xl border border-gray-200 shadow-xs
                      ${
                        isSender
                          ? "bg-[#D9FDD3] text-gray-800"
                          : "bg-[#FFFFFF] text-gray-800"
                      }`}
                    >
                      <div className="text-gray-700 text-base">
                        {msg.content}
                      </div>
                      <p className="text-[10px] mt-1 text-right text-gray-400 flex justify-end">
                        {dayjs(msg.created_at).format("h:mm A")}
                        {isSender && (
                          <span>
                            {msg.read_at ? (
                              <span className="">
                                <CheckIcon className="inline-block h-3 w-3 mb-0.5 text-blue-500 relative -right-2" />
                                <CheckIcon className="inline-block h-3 w-3 mb-0.5 text-blue-500" />
                              </span>
                            ) : msg.delivered_at ? (
                              <span className="">
                                <CheckIcon className="inline-block h-3 w-3 mb-0.5 text-gray-500 relative -right-2" />
                                <CheckIcon className="inline-block h-3 w-3 mb-0.5 text-gray-500" />
                              </span>
                            ) : (
                              <span className="block">
                                <CheckIcon className="inline-block h-3 w-3 ml-1 mb-0.5 text-gray-400" />
                              </span>
                            )}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
      {/* Input */}
      <form onSubmit={handleSend} className=" p-3 flex items-center gap-2">
        <PlusIcon className="h-6 w-6 text-gray-500 cursor-pointer hover:text-gray-700" />
        <div className="flex flex-1 border border-gray-300 shadow-xs rounded-2xl px-3 py-2 ">
          <input
            type="text"
            placeholder="Type a message..."
            value={message}
            className="focus:outline-none flex-1 w-full pr-4 text-gray-600 "
            onChange={(e) => {
              setMessage(e.target.value);

              // 🚀 broadcast globally (for Sidebar)
              supabase.channel("global-typing").send({
                type: "broadcast",
                event: "typing",
                payload: {
                  chat_id: chatId,
                  sender: currentEmail,
                  isTyping: true,
                },
              });

              // 🚀 also broadcast per-chat (for ChatHeader)
              supabase.channel(`typing-${chatId}`).send({
                type: "broadcast",
                event: "typing",
                payload: { sender: currentEmail, isTyping: true },
              });

              // ⏳ after 2s → stop typing in both
              if (typingTimeout.current) clearTimeout(typingTimeout.current);
              typingTimeout.current = setTimeout(() => {
                supabase.channel("global-typing").send({
                  type: "broadcast",
                  event: "typing",
                  payload: {
                    chat_id: chatId,
                    sender: currentEmail,
                    isTyping: false,
                  },
                });
                supabase.channel(`typing-${chatId}`).send({
                  type: "broadcast",
                  event: "typing",
                  payload: { sender: currentEmail, isTyping: false },
                });
              }, 2000);
            }}
          />
          <button type="submit" disabled={sending}>
            {/* {sending ? "..." : "Send"} */}
            <PaperAirplaneIcon className="w-5 h-5 text-[#106900] cursor-pointer hover:text-[#0d5500] transtion transform duration-300" />
          </button>
        </div>
        <MicrophoneIcon className="h-6 w-6 text-gray-500 cursor-pointer hover:text-gray-700" />
      </form>
    </div>
  );
}
