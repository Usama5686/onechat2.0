// src/app/layout.tsx
import { Toaster } from "react-hot-toast";
import "./globals.css";
import localFont from "next/font/local";
import { TypingProvider } from "@/context/TypingContext";

const spaceGrotesk = localFont({
  src: [
    {
      path: "../../public/fonts/SpaceGrotesk-Light.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/SpaceGrotesk-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/SpaceGrotesk-Bold.ttf",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--space-grotesk-font",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html suppressHydrationWarning className={spaceGrotesk.variable}>
      <body suppressHydrationWarning>
        <TypingProvider>{children}</TypingProvider>
        <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
      </body>
    </html>
  );
}
