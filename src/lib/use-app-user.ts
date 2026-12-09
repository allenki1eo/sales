"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSession } from "next-auth/react";
import { clearCachedData } from "@/lib/offline-store";
import { signOut } from "next-auth/react";

const KEY = "eas-last-user";

export interface AppUser {
  id: string;
  name: string;
  role: string;
}

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );
}

/**
 * The signed-in user. When the device is offline the session endpoint can't be
 * reached, so fall back to the last user seen on this device. This only keeps
 * the app shell usable; every API call still needs a real session.
 */
export function useAppUser(): {
  user: AppUser | null;
  status: "loading" | "authenticated" | "unauthenticated";
  offline: boolean;
} {
  const { data, status, update } = useSession();
  const online = useOnline();
  // undefined = localStorage not read yet (avoids redirecting to /login before the cached user is known)
  const [cached, setCached] = useState<AppUser | null | undefined>(undefined);

  useEffect(() => {
    if (data?.user) {
      const u: AppUser = { id: data.user.id, name: data.user.name ?? "", role: data.user.role };
      try {
        localStorage.setItem(KEY, JSON.stringify(u));
      } catch {
        /* storage full or blocked */
      }
      setCached(u);
    } else {
      try {
        const raw = localStorage.getItem(KEY);
        setCached(raw ? (JSON.parse(raw) as AppUser) : null);
      } catch {
        setCached(null);
      }
    }
  }, [data]);

  // Back online after being offline: re-check the session so the shell stops
  // using the cached user. Only on the offline -> online transition (calling
  // update() on every render would loop).
  const wasOnline = useRef(online);
  const updateRef = useRef(update);
  updateRef.current = update;
  useEffect(() => {
    if (online && !wasOnline.current) void updateRef.current();
    wasOnline.current = online;
  }, [online]);

  // The session endpoint failing is not the same as being signed out. When the
  // session is missing, ask the server directly: an answer means "signed out";
  // no answer (no signal, or signal but no route to the server) means "offline",
  // so keep using the cached user instead of bouncing to the login page.
  const [probe, setProbe] = useState<"idle" | "pending" | "unreachable" | "signed-out">("idle");
  const needsProbe = status === "unauthenticated" && !data && cached !== undefined;
  useEffect(() => {
    if (!needsProbe) {
      setProbe("idle");
      return;
    }
    if (!cached) {
      setProbe("signed-out");
      return;
    }
    let cancelled = false;
    setProbe("pending");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    fetch("/api/auth/session", { cache: "no-store", signal: ctrl.signal })
      .then(async (r) => {
        if (cancelled) return;
        if (!r.ok) return setProbe("unreachable");
        const body = await r.json().catch(() => null);
        if (body && body.user) {
          // Signed in after all (the first check failed transiently): refresh the session state.
          setProbe("pending");
          void updateRef.current();
        }
        else {
          try {
            localStorage.removeItem(KEY);
          } catch {
            /* ignore */
          }
          setProbe("signed-out");
        }
      })
      .catch(() => !cancelled && setProbe("unreachable"))
      .finally(() => clearTimeout(timer));
    return () => {
      cancelled = true;
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [needsProbe, cached]);

  if (data?.user) {
    return { user: { id: data.user.id, name: data.user.name ?? "", role: data.user.role }, status: "authenticated", offline: !online };
  }
  if (status === "loading" || cached === undefined) return { user: null, status: "loading", offline: !online };
  if (needsProbe && (probe === "pending" || probe === "idle")) return { user: null, status: "loading", offline: !online };
  if (needsProbe && probe === "unreachable" && cached) return { user: cached, status: "authenticated", offline: true };
  return { user: null, status: "unauthenticated", offline: !online };
}

/** Sign out and wipe cached business data from this device. */
export function useSignOut() {
  return useCallback(async () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    await clearCachedData();
    await signOut({ callbackUrl: "/login" });
  }, []);
}
