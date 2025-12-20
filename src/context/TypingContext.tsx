"use client";

import { createContext, useContext, useState } from "react";

type TypingMap = Record<string, boolean>;

const TypingContext = createContext<{
  typingMap: TypingMap;
  setTyping: (chatId: string, typing: boolean) => void;
}>({
  typingMap: {},
  setTyping: () => {},
});

export function TypingProvider({ children }: { children: React.ReactNode }) {
  const [typingMap, setTypingMap] = useState<TypingMap>({});

  const setTyping = (chatId: string, typing: boolean) => {
    setTypingMap((prev) => ({
      ...prev,
      [chatId]: typing,
    }));
  };

  return (
    <TypingContext.Provider value={{ typingMap, setTyping }}>
      {children}
    </TypingContext.Provider>
  );
}

export const useTyping = () => useContext(TypingContext);
