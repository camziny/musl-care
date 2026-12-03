import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/layout/TopNav";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { NextSSRPlugin } from "@uploadthing/react/next-ssr-plugin";
import { extractRouterConfig } from "uploadthing/server";
import { ourFileRouter } from "./api/uploadthing/core";
import EnsureUserExists from "./_components/EnsureUserExists";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Ayah Care",
    template: "%s | Ayah Care",
  },
  description: "Placeholder site description",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <NextSSRPlugin routerConfig={extractRouterConfig(ourFileRouter)} />
        <body className={`font-sans ${inter.className}`}>
          <EnsureUserExists />
          <TopNav />
          <main className="min-h-[calc(100vh-4rem)] pt-16">{children}</main>
          <footer className="border-t">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:justify-between sm:px-6 lg:px-8">
              <span>© {new Date().getFullYear()} AyaCare</span>
              <div className="flex gap-6">
                <a href="/about" className="hover:text-foreground">About</a>
                <a href="/contact" className="hover:text-foreground">Contact</a>
              </div>
            </div>
          </footer>
          <div id="modal-root" />
          <Toaster position="bottom-right" />
        </body>
      </html>
    </ClerkProvider>
  );
}
