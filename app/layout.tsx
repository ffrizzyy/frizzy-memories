import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { Bricolage_Grotesque } from "next/font/google";
import CursorTrail from "@/components/ui/cursor-trail";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FFrizzy's Mindfreeze",
  description: "A private collection of memories.",
  robots: { index: false, follow: false },
};

// Pre-paint correction of <html lang> from the lang cookie. Root element
// attributes cannot sit behind Suspense, and reading the cookie in the layout
// would block every segment under cacheComponents.
const langScript = `(function(){try{var m=document.cookie.match(/(?:^|; )lang=(en|id)(?:;|$)/);if(m)document.documentElement.lang=m[1]}catch(e){}})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={bricolage.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: langScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        {children}
        <Suspense fallback={null}>
          <CursorTrail />
        </Suspense>
      </body>
    </html>
  );
}
