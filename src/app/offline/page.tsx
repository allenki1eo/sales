import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff, FilePlus } from "lucide-react";
import { OfflineRetry } from "@/components/pwa/offline-retry";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-xl">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
          <WifiOff className="h-7 w-7 text-white" />
        </div>
        <h1 className="text-xl font-semibold text-white">You&apos;re offline</h1>
        <p className="mt-2 text-sm text-indigo-200/80">
          This page needs an internet connection. Your data is safe on the server and will load again as soon as
          you&apos;re back online.
        </p>
        <div className="mt-6 space-y-3">
          <OfflineRetry />
          <Link
            href="/requests/new"
            className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-white/20 text-sm font-medium text-white transition-colors hover:bg-white/10"
          >
            <FilePlus className="h-4 w-4" />
            New sales request (works offline)
          </Link>
        </div>
        <p className="mt-4 text-xs text-indigo-300/60">
          Requests you create offline are saved on this device and sent automatically when you reconnect.
        </p>
      </div>
    </main>
  );
}
