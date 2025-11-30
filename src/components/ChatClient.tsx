"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import dayjs from "dayjs";
import ChatHeader from "./ChatHeader";
import bg from "@/../public/wp-bg.jpeg";
import {
  CheckIcon,
  MicrophoneIcon,
  PaperAirplaneIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { getBrowserClient } from "@/utils/supabase/browserSingleton";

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

// ⭐ Safe merging for pagination + realtime (dedupe + sort by time)
const mergeMessages = (existing: Message[], incoming: Message[]) => {
  const map = new Map<string, Message>();
  // incoming should overwrite existing when IDs collide
  [...existing, ...incoming].forEach((m) => map.set(m.message_id, m));
  return [...map.values()].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
};

export default function ChatClient({
  chatId,
  currentEmail,
  otherEmail,
  avatarUrl,
}: ChatClientProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const supabase = getBrowserClient();
  const normalizedCurrentEmail = currentEmail.toLowerCase();

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "auto") => {
    const el = containerRef.current;
    if (!el) return;
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        el.scrollTo({ top: el.scrollHeight, behavior })
      )
    );
  }, []);

  // ===============================================
  // 🔥 FETCH MESSAGES (cursor-based, robust)
  // ===============================================
  const fetchMessages = useCallback(
    async (cursor: string | null) => {
      try {
        const safeCursor = cursor ? encodeURIComponent(cursor) : null;

        const url = safeCursor
          ? `/api/messages/get?chat_id=${chatId}&before=${safeCursor}`
          : `/api/messages/get?chat_id=${chatId}`;

        const res = await fetch(url);
        const data = await res.json();

        if (!res.ok || data.error) throw new Error(data.error || "Failed");

        // be defensive: if server doesn't set hasMore, infer from length
        const serverHasMore =
          typeof data.hasMore === "boolean"
            ? data.hasMore
            : (data.messages || []).length >= (data.limit || 20);

        return {
          messages: data.messages || [],
          nextCursor: data.nextCursor || null,
          hasMore: serverHasMore,
        };
      } catch (err: any) {
        toast.error(err.message || "Unable to load messages");
        return { messages: [], nextCursor: null, hasMore: false };
      }
    },
    [chatId]
  );

  // ===============================================
  // 🔥 INITIAL LOAD — merge to avoid races with realtime
  // ===============================================
  useEffect(() => {
    let active = true;

    (async () => {
      setLoadingInitial(true);

      const {
        messages: fetched,
        nextCursor: nc,
        hasMore: hm,
      } = await fetchMessages(null);
      if (!active) return;

      // Merge instead of replacing to avoid duplicates when realtime inserts arrive
      setMessages((prev) => mergeMessages(prev, fetched));
      setNextCursor(nc);
      setHasMore(hm);
      setLoadingInitial(false);

      scrollToBottom("auto");

      // mark delivered (fire-and-forget)
      fetch("/api/messages/mark-delivered", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId }),
      });
    })();

    return () => {
      active = false;
    };
  }, [chatId, fetchMessages, scrollToBottom]);

  // ===============================================
  // 🔥 LOAD OLDER (infinite scroll)
  // ===============================================
  const loadOlder = useCallback(async () => {
    if (!nextCursor || loadingOlder || !hasMore) return;

    setLoadingOlder(true);
    const container = containerRef.current;
    const prevHeight = container?.scrollHeight ?? 0;

    const {
      messages: older,
      nextCursor: newCursor,
      hasMore: more,
    } = await fetchMessages(nextCursor);

    setMessages((prev) => mergeMessages(prev, older));
    setNextCursor(newCursor);
    setHasMore(more);
    setLoadingOlder(false);

    requestAnimationFrame(() => {
      if (container) container.scrollTop = container.scrollHeight - prevHeight;
    });
  }, [nextCursor, loadingOlder, hasMore, fetchMessages]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      if (el.scrollTop <= 120 && hasMore && !loadingOlder) loadOlder();
    };

    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, [hasMore, loadingOlder, loadOlder]);

  // ===============================================
  // 🔥 REALTIME INSERT + UPDATE (typed payload)
  // ===============================================
  useEffect(() => {
    const channel = supabase
      .channel(`chat-${chatId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "wp_messages",
          filter: `chat_id=eq.${chatId}`,
        },
        (payload: { new: Message }) => {
          const newMsg = payload.new;
          setMessages((prev) => mergeMessages(prev, [newMsg]));

          const el = containerRef.current;
          const atBottom =
            el && el.scrollHeight - el.scrollTop - el.clientHeight <= 300;
          const isMine =
            newMsg.sender_email.toLowerCase() === normalizedCurrentEmail;

          if (isMine || atBottom) scrollToBottom("smooth");
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "wp_messages",
          filter: `chat_id=eq.${chatId}`,
        },
        (payload: { new: Message }) => {
          const updated = payload.new;
          setMessages((prev) =>
            prev.map((m) => (m.message_id === updated.message_id ? updated : m))
          );
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [chatId, supabase, normalizedCurrentEmail, scrollToBottom]);

  // ===============================================
  // 🔥 MARK READ on focus (fire-and-forget)
  // ===============================================
  useEffect(() => {
    const markRead = () =>
      fetch("/api/messages/mark-read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId }),
      });

    markRead();
    window.addEventListener("focus", markRead);
    return () => window.removeEventListener("focus", markRead);
  }, [chatId]);

  // ===============================================
  // 🔥 SEND MESSAGE
  // ===============================================
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setSending(true);
    try {
      const res = await fetch("/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, content: message }),
      });

      const data = await res.json();
      if (!res.ok || data.error)
        throw new Error(data.error || "Failed to send");

      setMessage("");
      scrollToBottom("smooth");
    } catch (err: any) {
      toast.error(err.message || "Could not send message");
    } finally {
      setSending(false);
    }
  };

  // ===============================================
  // 🔥 UI
  // ===============================================
  return (
    <div
      className={`flex flex-col h-full bg-[#F5F1EB] `}
      style={{
        backgroundImage: `url(${bg.src})`,
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
      }}
    >
      <ChatHeader otherEmail={otherEmail} avatarUrl={avatarUrl} />

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 relative"
        style={{ height: "calc(100vh - 160px)" }}
      >
        <div className="flex flex-col justify-end gap-3 min-h-full">
          {loadingInitial ? (
            <div className="absolute inset-0 z-[999] flex items-center justify-center bg-white/60 backdrop-blur-[2px] will-change-transform">
              <span className="loading loading-spinner loading-xl text-green-700"></span>
            </div>
          ) : (
            <>
              {loadingOlder && (
                <div className="flex justify-center">
                  <p className="text-center text-xs text-gray-400 bg-white w-fit px-2 py-1 mx-auto rounded-full">
                    Loading...
                  </p>
                </div>
              )}

              {messages.map((msg) => {
                const isSender =
                  msg.sender_email.toLowerCase() === normalizedCurrentEmail;

                return (
                  <div
                    key={msg.message_id}
                    className={`w-full flex ${
                      isSender ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-lg p-2 rounded-xl border shadow-xs ${
                        isSender
                          ? "bg-[#D9FDD3] border-gray-200"
                          : "bg-white border-gray-200"
                      }`}
                    >
                      <div>{msg.content}</div>

                      <p className="text-[10px] text-gray-400 text-right mt-1 flex justify-end items-center gap-1">
                        {dayjs(msg.created_at).format("h:mm A")}

                        {isSender && (
                          <span className="flex items-center gap-[2px]">
                            {msg.read_at ? (
                              <>
                                <CheckIcon className="h-3 w-3 text-blue-500" />
                                <CheckIcon className="h-3 w-3 text-blue-500 relative -left-2" />
                              </>
                            ) : msg.delivered_at ? (
                              <>
                                <CheckIcon className="h-3 w-3 text-gray-500" />
                                <CheckIcon className="h-3 w-3 text-gray-500" />
                              </>
                            ) : (
                              <CheckIcon className="h-3 w-3 text-gray-400" />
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

      {/* input */}
      <form onSubmit={handleSend} className="p-3 flex items-center gap-2">
        <PlusIcon className="h-6 w-6 text-gray-500" />

        <div className="flex flex-1 border border-gray-300 bg-white rounded-2xl px-3 py-2">
          <input
            type="text"
            placeholder="Type a message..."
            value={message}
            className="flex-1 outline-none text-gray-700"
            onChange={(e) => setMessage(e.target.value)}
          />
          <button type="submit" disabled={sending}>
            <PaperAirplaneIcon className="h-5 w-5 text-green-700" />
          </button>
        </div>

        <MicrophoneIcon className="h-6 w-6 text-gray-500" />
      </form>
    </div>
  );
}
