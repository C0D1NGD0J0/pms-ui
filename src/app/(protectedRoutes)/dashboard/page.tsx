"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";

/**
 * Redirect shim: /dashboard → /dashboard/[cuid]
 * Allows all existing <Link href="/dashboard"> references to keep working while
 * the cuid-scoped route is now the authoritative destination.
 */
export default function DashboardRedirect() {
  const router = useRouter();
  const { client } = useAuth();

  useEffect(() => {
    if (client?.cuid) {
      router.replace(`/dashboard/${client.cuid}`);
    }
  }, [client?.cuid, router]);

  return null;
}
