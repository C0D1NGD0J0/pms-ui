"use client";

import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { vendorService } from "@services/vendors";
import { Button } from "@components/FormElements";
import { PageHeader } from "@components/PageElements/Header";
import { useSearchParams, useRouter } from "next/navigation";
import React, { useCallback, useEffect, useState, use } from "react";

interface PayoutSetupPageProps {
  params: Promise<{ uid: string }>;
}

type PageStatus = "loading" | "pending" | "error";

export default function PayoutSetupPage({ params }: PayoutSetupPageProps) {
  const { uid } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, client } = useAuth();

  const cuid = client?.cuid ?? "";
  const vuid = user?.vendorInfo?.vuid ?? uid;

  const [status, setStatus] = useState<PageStatus>("loading");
  const [message, setMessage] = useState("");

  const returnParam = searchParams.get("status");

  const syncAndRedirect = useCallback(async () => {
    if (!cuid || !vuid) return;
    try {
      const res = await vendorService.syncPayoutAccountStatus(cuid, vuid);
      if (res.data.isSetup) {
        router.replace(`/vendors/${uid}/payments?payoutConfigured=1`);
      } else {
        setStatus("pending");
        setMessage(
          "Your account is still under review. You can check back later."
        );
      }
    } catch {
      setStatus("error");
      setMessage("Could not verify your account status. Please try again.");
    }
  }, [cuid, vuid, uid, router]);

  const reInitiateAndRedirect = useCallback(async () => {
    if (!cuid || !vuid) return;
    try {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const returnUrl = `${origin}/vendors/${uid}/payout-setup?status=return`;
      const refreshUrl = `${origin}/vendors/${uid}/payout-setup?status=refresh`;

      const linkRes = await vendorService.getPayoutOnboardingLink(
        cuid,
        vuid,
        returnUrl,
        refreshUrl
      );

      if (linkRes.data?.url) {
        window.location.href = linkRes.data.url;
      } else {
        setStatus("error");
        setMessage(
          "Failed to resume onboarding. Please go back and try again."
        );
      }
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please go back and try again.");
    }
  }, [cuid, vuid, uid]);

  useEffect(() => {
    if (returnParam === "return") {
      syncAndRedirect();
    } else if (returnParam === "refresh") {
      reInitiateAndRedirect();
    } else {
      router.replace(`/vendors/${uid}/payments`);
    }
  }, [returnParam, syncAndRedirect, reInitiateAndRedirect, router, uid]);

  if (status === "loading") {
    return (
      <Loading description="Verifying your payout account..." size="regular" />
    );
  }

  const isError = status === "error";

  return (
    <div className="page">
      <PageHeader
        title={isError ? "Setup Failed" : "Account Under Review"}
        subtitle={message}
        withBreadcrumb={false}
        headerBtn={
          <Button
            className="btn btn-default"
            label="Back to Payments"
            icon={<i className="bx bx-arrow-back" />}
            onClick={() => router.push(`/vendors/${uid}/payments`)}
          />
        }
      />
    </div>
  );
}
