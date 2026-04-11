"use client";

import React, { use, useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { vendorService } from "@services/vendors";
import { Loading } from "@components/Loading";

interface PayoutSetupPageProps {
  params: Promise<{ uid: string }>;
}

type PageStatus = "idle" | "loading" | "success" | "error" | "pending";

export default function PayoutSetupPage({ params }: PayoutSetupPageProps) {
  const { uid } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, client } = useAuth();

  const cuid = client?.cuid ?? "";
  const vuid = user?.vendorInfo?.vuid ?? uid;
  const payoutAccount = user?.vendorInfo?.payoutAccount;

  const [status, setStatus] = useState<PageStatus>("idle");
  const [message, setMessage] = useState("");
  const [syncResult, setSyncResult] = useState<{
    isSetup: boolean;
    payoutsEnabled: boolean;
    chargesEnabled: boolean;
  } | null>(null);

  const returnParam = searchParams.get("status");

  const syncStatus = useCallback(async () => {
    if (!cuid || !vuid) return;
    setStatus("loading");
    try {
      const res = await vendorService.syncPayoutAccountStatus(cuid, vuid);
      setSyncResult(res.data);
      setStatus(res.data.isSetup ? "success" : "pending");
      setMessage(
        res.data.isSetup
          ? "Your payout account is verified and ready."
          : "Your account is still under review. You can complete the remaining steps."
      );
    } catch {
      setStatus("error");
      setMessage("Could not sync your account status. Please try again.");
    }
  }, [cuid, vuid]);

  // Handle return from provider KYC flow
  useEffect(() => {
    if (returnParam === "return") {
      syncStatus();
    } else if (returnParam === "refresh") {
      initiateAndRedirect();
    }
  }, [returnParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const initiateAndRedirect = async () => {
    if (!cuid || !vuid) return;
    setStatus("loading");
    try {
      await vendorService.initiatePayoutOnboarding(cuid, vuid);

      const origin = typeof window !== "undefined" ? window.location.origin : "";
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
        setMessage("Failed to generate onboarding link. Please try again.");
      }
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please try again.");
    }
  };

  if (status === "loading") {
    return <Loading description="Connecting to payout provider..." size="regular" />;
  }

  const isAlreadySetup = payoutAccount?.isSetup || syncResult?.isSetup;

  return (
    <div className="page payout-setup-page">
      <div className="payout-setup-page__container">
        <div className="payout-setup-page__header">
          <h1 className="payout-setup-page__title">Payout Account Setup</h1>
          <p className="payout-setup-page__subtitle">
            Set up your payout account to receive payments for completed jobs.
          </p>
        </div>

        {(status === "success" || isAlreadySetup) && (
          <div className="alert alert-success" role="alert">
            <i className="bx bx-check-circle" />
            <span>
              {message || "Your payout account is verified and ready to receive payments."}
            </span>
          </div>
        )}

        {status === "pending" && (
          <div className="alert alert-warning" role="alert">
            <i className="bx bx-time" />
            <span>{message}</span>
          </div>
        )}

        {status === "error" && (
          <div className="alert alert-danger" role="alert">
            <i className="bx bx-error" />
            <span>{message}</span>
          </div>
        )}

        {!isAlreadySetup && status !== "success" && (
          <div className="payout-setup-page__card panel">
            <div className="panel-content">
              <p>
                To receive payouts, you need to complete identity verification with our payment
                provider. This process typically takes a few minutes.
              </p>
              <ul className="payout-setup-page__checklist">
                <li>
                  <i className="bx bx-check" /> Business or personal information
                </li>
                <li>
                  <i className="bx bx-check" /> Bank account details
                </li>
                <li>
                  <i className="bx bx-check" /> Identity verification
                </li>
              </ul>
              <button
                className="btn btn-primary"
                onClick={initiateAndRedirect}
                disabled={status === "loading"}
              >
                {status === "loading" ? "Connecting..." : "Complete Payout Setup"}
              </button>
            </div>
          </div>
        )}

        {(isAlreadySetup || status === "success") && (
          <button
            className="btn btn-secondary"
            onClick={() => router.push(`/vendors/${uid}/dashboard`)}
          >
            Go to Dashboard
          </button>
        )}
      </div>
    </div>
  );
}
