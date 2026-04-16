"use client";

import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { Button } from "@components/FormElements";
import { vendorService } from "@services/vendors";
import { useMutation } from "@tanstack/react-query";
import React, { useEffect, useState, use } from "react";
import { PageHeader } from "@components/PageElements/Header";
import { useSearchParams, useRouter } from "next/navigation";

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

  const syncMutation = useMutation({
    mutationFn: () => vendorService.syncPayoutAccountStatus(cuid, vuid),
    onSuccess: (res) => {
      if (res.data.isSetup) {
        router.replace(`/vendors/${uid}/payments?payoutConfigured=1`);
      } else {
        setStatus("pending");
        setMessage("Your account is still under review. You can check back later.");
      }
    },
    onError: () => {
      setStatus("error");
      setMessage("Could not verify your account status. Please try again.");
    },
  });

  const refreshMutation = useMutation({
    mutationFn: async () => {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const returnUrl = `${origin}/vendors/${uid}/payout-setup?status=return`;
      const refreshUrl = `${origin}/vendors/${uid}/payout-setup?status=refresh`;
      return vendorService.getPayoutOnboardingLink(cuid, vuid, returnUrl, refreshUrl);
    },
    onSuccess: (linkRes) => {
      if (linkRes.data?.url) {
        window.location.href = linkRes.data.url;
      } else {
        setStatus("error");
        setMessage("Failed to resume onboarding. Please go back and try again.");
      }
    },
    onError: () => {
      setStatus("error");
      setMessage("Something went wrong. Please go back and try again.");
    },
  });

  useEffect(() => {
    if (returnParam === "return") {
      syncMutation.mutate();
    } else if (returnParam === "refresh") {
      refreshMutation.mutate();
    } else {
      router.replace(`/vendors/${uid}/payments`);
    }
   
  }, [returnParam, uid]);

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
