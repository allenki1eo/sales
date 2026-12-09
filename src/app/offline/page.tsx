import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff, FilePlus } from "lucide-react";
import { OfflineRetry } from "@/components/pwa/offline-retry";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#140e0b] p-6">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3a2519] to-[#140e0b] ring-1 ring-inset ring-white/10">
          <WifiOff className="h-7 w-7 text-[#e7ab45]" />
        </div>
        <h1 className="text-xl font-semibold text-[#f5ebe0]">You&apos;re offline</h1>
        <p className="mt-2 text-sm text-[#f5ebe0]/70">
          This page needs an internet connection. Your data is safe on the server and will load again as soon as
          you&apos;re back online.
        </p>
        <div className="mt-6 space-y-3">
          <OfflineRetry />
          <Link
            href="/requests/new"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/20 text-sm font-medium text-[#f5ebe0] transition-colors hover:bg-white/10"
          >
            <FilePlus className="h-4 w-4" />
            New sales request (works offline)
          </Link>
        </div>
        <p className="mt-4 text-xs text-[#f5ebe0]/55">
          Requests you create offline are saved on this device and sent automatically when you reconnect.
        </p>
      </div>
    </main>
  );
}
