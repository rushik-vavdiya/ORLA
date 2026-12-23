import { useGet } from "../api/api.js";

/** Mirrors the server's permission matrix so the UI hides what the API would refuse. The API still enforces everything. */
export function useAuth() {
  const q = useGet("/auth/me", undefined, { tag: "Me" });
  const user = q.data?.data ?? null;
  const role = user?.role;
  return {
    user, loading: q.isLoading, error: q.error, refetch: q.refetch,
    isAdmin: role === "owner" || role === "admin",
    isOwner: role === "owner",
    canWrite: !!role && role !== "viewer",
    canSend: ["owner", "admin", "manager"].includes(role),
    canDelete: ["owner", "admin", "manager"].includes(role),
    canExport: ["owner", "admin", "manager"].includes(role),
    isTeam: role === "owner" || role === "admin" || role === "manager",
  };
}
