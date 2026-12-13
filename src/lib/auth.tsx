import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthCtx = { user: User | null; isAdmin: boolean; loading: boolean };
const Ctx = createContext<AuthCtx>({ user: null, isAdmin: false, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async (u: User | null) => {
      setUser(u);
      if (u) {
        const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", u.id);
        // A failed read is not proof of anything: never sign anyone out on it,
        // so a hiccup can never lock the admin out of her own panel.
        if (error) {
          setLoading(false);
          return;
        }
        const admin = !!data?.some((r) => r.role === "admin");
        setIsAdmin(admin);
        // Visitors have no accounts: any session that is not the admin's is a
        // leftover, so drop it here instead of letting it linger on the site.
        if (!admin) {
          await supabase.auth.signOut();
          setUser(null);
        }
      } else setIsAdmin(false);
      setLoading(false);
    };
    supabase.auth.getUser().then(({ data }) => load(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        setTimeout(() => load(session?.user ?? null), 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return <Ctx.Provider value={{ user, isAdmin, loading }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
