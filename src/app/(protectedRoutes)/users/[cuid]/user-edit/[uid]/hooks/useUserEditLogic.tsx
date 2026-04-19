"use client";
import { useSearchParams } from "next/navigation";

export function useUserEditLogic(cuid: string, uid: string) {
  const searchParams = useSearchParams();
  const userType = searchParams.get("type") as "employee" | "vendor" | null;

  return {
    cuid,
    uid,
    userType,
  };
}
