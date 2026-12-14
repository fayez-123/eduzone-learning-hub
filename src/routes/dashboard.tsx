import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

/**
 * Student accounts are gone: visitors book without an account, and the only
 * sign-in left is the academy admin. This keeps the old /dashboard address from
 * dead-ending and sends people where they belong.
 */
export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [{ title: "EduZone Academy" }, { name: "robots", content: "noindex" }],
  }),
  component: DashboardRedirect,
});

function DashboardRedirect() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (user && isAdmin) void navigate({ to: "/admin", search: { s: "overview" }, replace: true });
    else void navigate({ to: "/", replace: true });
  }, [loading, user, isAdmin, navigate]);

  return null;
}
