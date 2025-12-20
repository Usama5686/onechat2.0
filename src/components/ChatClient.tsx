"use client";

// ===============================
// React & utility imports
// ===============================
import { useEffect, useState, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import dayjs from "dayjs";

// ===============================
// UI & assets
// ===============================
import ChatHeader from "./ChatHeader";
import bg from "@/../public/wp-bg.jpeg";
import {
  CheckIcon,
  MicrophoneIcon,
  PaperAirplaneIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";

// ===============================
// Supabase & context
// ===============================
import { getBrowserClient } from "@/utils/supabase/browserSingleton";
import { useTyping } from "@/context/TypingContext";

// ===============================
// Component props interface
// ===============================
interface ChatClientProps {
  chatId: string;
  currentEmail: string;
  otherEmail: string;
  avatarUrl?: string | null;
}

// ===============================
// Message type
// ===============================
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

// ===============================
// Utility: safely merge messages
// - Prevents duplicates
// - Maintains correct order
// ===============================
const mergeMessages = (existing: Message[], incoming: Message[]) => {
  const map = new Map<string, Message>();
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
  // ===============================
  // Typing context
  // ===============================
  const { setTyping } = useTyping();

  // ===============================
  // Refs
  // ===============================
  const typingChannelRef = useRef<any>(null);
  const typingTimeout = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // ===============================
  // State
  // ===============================
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [isTyping, setIsTyping] = useState(false);

  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  // ===============================
  // Supabase client & helpers
  // ===============================
  const supabase = getBrowserClient();
  const normalizedCurrentEmail = currentEmail.toLowerCase();

  // ===============================
  // Scroll to bottom helper
  // ===============================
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
  // FETCH MESSAGES (pagination)
  // ===============================================
  const fetchMessages = useCallback(
    async (cursor: string | null) => {
      try {
        let query = supabase
          .from("wp_messages")
          .select("*")
          .eq("chat_id", chatId)
          .order("created_at", { ascending: false })
          .limit(20);

        // Fetch older messages if cursor exists
        if (cursor) query = query.lt("created_at", cursor);

        const { data, error } = await query;
        if (error) throw error;

        const msgs = (data || []).reverse();

        return {
          messages: msgs,
          nextCursor: msgs.length ? msgs[0].created_at : null,
          hasMore: data?.length === 20,
        };
      } catch (err: any) {
        toast.error(err.message || "Unable to load messages");
        return { messages: [], nextCursor: null, hasMore: false };
      }
    },
    [chatId, supabase]
  );

  // ===============================================
  // INITIAL LOAD
  // ===============================================
  useEffect(() => {
    let active = true;

    (async () => {
      setLoadingInitial(true);

      const { messages, nextCursor, hasMore } = await fetchMessages(null);

      if (!active) return;

      setMessages((prev) => mergeMessages(prev, messages));
      setNextCursor(nextCursor);
      setHasMore(hasMore);
      setLoadingInitial(false);

      scrollToBottom("auto");
    })();

    return () => {
      active = false;
    };
  }, [chatId, fetchMessages, scrollToBottom]);

  // ===============================================
  // MARK MESSAGES AS DELIVERED
  // ===============================================
  useEffect(() => {
    const markDelivered = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user?.email) return;

      await supabase
        .from("wp_messages")
        .update({ delivered_at: new Date().toISOString() })
        .eq("chat_id", chatId)
        .neq("sender_email", data.user.email)
        .is("delivered_at", null);
    };

    markDelivered();
  }, [chatId, supabase]);

  // ===============================================
  // LOAD OLDER MESSAGES ON SCROLL
  // ===============================================
  const loadOlder = useCallback(async () => {
    if (!nextCursor || loadingOlder || !hasMore) return;

    setLoadingOlder(true);

    const container = containerRef.current;
    const prevHeight = container?.scrollHeight ?? 0;

    const {
      messages,
      nextCursor: nc,
      hasMore: hm,
    } = await fetchMessages(nextCursor);

    setMessages((prev) => mergeMessages(prev, messages));
    setNextCursor(nc);
    setHasMore(hm);
    setLoadingOlder(false);

    // Maintain scroll position
    requestAnimationFrame(() => {
      if (container) container.scrollTop = container.scrollHeight - prevHeight;
    });
  }, [nextCursor, loadingOlder, hasMore, fetchMessages]);

  // Attach scroll listener
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      if (el.scrollTop <= 120 && hasMore && !loadingOlder) {
        loadOlder();
      }
    };

    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, [hasMore, loadingOlder, loadOlder]);

  // ===============================================
  // REALTIME MESSAGE UPDATES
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
          const msg = payload.new;

          setMessages((prev) => mergeMessages(prev, [msg]));

          const el = containerRef.current;
          const atBottom =
            el && el.scrollHeight - el.scrollTop - el.clientHeight <= 300;

          if (
            msg.sender_email.toLowerCase() === normalizedCurrentEmail ||
            atBottom
          ) {
            scrollToBottom("smooth");
          }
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
          setMessages((prev) =>
            prev.map((m) =>
              m.message_id === payload.new.message_id ? payload.new : m
            )
          );
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [chatId, normalizedCurrentEmail, scrollToBottom, supabase]);

  // ===============================================
  // MARK MESSAGES AS READ
  // ===============================================
  useEffect(() => {
    const markRead = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user?.email) return;

      await supabase
        .from("wp_messages")
        .update({ read_at: new Date().toISOString() })
        .eq("chat_id", chatId)
        .neq("sender_email", data.user.email)
        .is("read_at", null);
    };

    markRead();
    window.addEventListener("focus", markRead);
    return () => window.removeEventListener("focus", markRead);
  }, [chatId, supabase]);

  // ===============================================
  // PRESENCE (ONLINE USERS)
  // ===============================================
  useEffect(() => {
    const channel = supabase.channel(`presence-${chatId}`, {
      config: { presence: { key: normalizedCurrentEmail } },
    });

    const updatePresenceState = () => {
      const state = channel.presenceState();
      const users = Object.values(state).flat() as any[];
      setOnlineUsers(users.map((u) => u.email));
    };

    channel
      .on("presence", { event: "sync" }, updatePresenceState)
      .on("presence", { event: "join" }, updatePresenceState)
      .on("presence", { event: "leave" }, updatePresenceState);

    channel.subscribe((status: any) => {
      if (status === "SUBSCRIBED") {
        channel.track({
          email: normalizedCurrentEmail,
          typing: false,
        });
      }
    });

    return () => supabase.removeChannel(channel);
  }, [chatId, supabase, normalizedCurrentEmail]);

  // ===============================================
  // TYPING INDICATOR (BROADCAST)
  // ===============================================
  useEffect(() => {
    const channel = supabase
      .channel(`typing-${chatId}`)
      .on("broadcast", { event: "typing" }, ({ payload }: any) => {
        if (payload.email === otherEmail.toLowerCase()) {
          setIsTyping(payload.typing);
          setTyping(chatId, payload.typing);
        }
      });

    channel.subscribe((status: any) => {
      if (status === "SUBSCRIBED") {
        typingChannelRef.current = channel;
      }
    });

    return () => {
      typingChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [chatId, supabase, otherEmail, setTyping]);

  // ===============================================
  // SEND MESSAGE
  // ===============================================
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setSending(true);

    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user?.email) throw new Error("Not authenticated");

      const now = new Date().toISOString();

      await supabase.from("wp_messages").insert({
        chat_id: chatId,
        sender_id: data.user.id,
        sender_email: data.user.email,
        content: message,
      });

      await supabase
        .from("wp_chats")
        .update({
          last_message: message,
          last_message_at: now,
        })
        .eq("chat_id", chatId);

      setMessage("");
      scrollToBottom("smooth");
    } catch (err: any) {
      toast.error(err.message || "Could not send message");
    } finally {
      setSending(false);
    }
  };

  // ===============================================
  // EMIT TYPING EVENT
  // ===============================================
  const emitTyping = () => {
    const channel = typingChannelRef.current;
    if (!channel) return;

    channel.send({
      type: "broadcast",
      event: "typing",
      payload: {
        email: normalizedCurrentEmail,
        typing: true,
      },
    });

    if (typingTimeout.current) clearTimeout(typingTimeout.current);

    typingTimeout.current = setTimeout(() => {
      channel.send({
        type: "broadcast",
        event: "typing",
        payload: {
          email: normalizedCurrentEmail,
          typing: false,
        },
      });
    }, 1500);
  };

  // Check if other user is online
  const isOtherUserOnline = onlineUsers.includes(otherEmail.toLowerCase());

  // ===============================================
  // UI
  // ===============================================
  return (
    <div
      className="flex flex-col h-full bg-[#F5F1EB]"
      style={{
        backgroundImage: `url(${bg.src})`,
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
      }}
    >
      <ChatHeader
        otherEmail={otherEmail}
        avatarUrl={avatarUrl}
        isOnline={isOtherUserOnline}
        isTyping={isTyping}
      />

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 relative"
        style={{ height: "calc(100vh - 160px)" }}
      >
        <div className="flex flex-col justify-end gap-3 min-h-full">
          {loadingInitial ? (
            <div className="absolute inset-0 z-[999] flex items-center justify-center bg-white/60 backdrop-blur-[2px]">
              <span className="loading loading-spinner loading-xl text-green-700"></span>
            </div>
          ) : (
            <>
              {loadingOlder && (
                <div className="flex justify-center">
                  <p className="text-xs text-gray-400 bg-white px-2 py-1 rounded-full">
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
                    className={`flex ${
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

      {/* Message input */}
      <form onSubmit={handleSend} className="p-3 flex items-center gap-2">
        <PlusIcon className="h-6 w-6 text-gray-500" />

        <div className="flex flex-1 border border-gray-300 bg-white rounded-2xl px-3 py-2">
          <input
            type="text"
            placeholder="Type a message..."
            value={message}
            className="flex-1 outline-none text-gray-700"
            onChange={(e) => {
              setMessage(e.target.value);
              emitTyping();
            }}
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
