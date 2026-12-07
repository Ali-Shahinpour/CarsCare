import { useEffect, useState } from "react";
import { getCurrentUser, type Session, type User } from "@/lib/api";

const AUTH_EVENT = "carscare-auth-change";
export function notifyAuthChanged() {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const next = await getCurrentUser();
        if (active) setUser(next);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    const handler = () => {
      void load();
    };
    window.addEventListener(AUTH_EVENT, handler);
    return () => {
      active = false;
      window.removeEventListener(AUTH_EVENT, handler);
    };
  }, []);
  const session: Session | null = user ? { user } : null;
  return { session, user, loading };
}
