"use client";
import storage from "@utils/storage";
import { useTranslations } from "next-intl";
import { useEffect, Suspense } from "react";
import { Loading } from "@components/Loading";
import { EventTypes } from "@services/events";
import { Skeleton } from "@components/Skeleton";
import { Button } from "@components/FormElements";
import { useEntitlements } from "@hooks/contexts";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useIdleDetector, usePublish } from "@hooks/index";
import { useLoadingManager } from "@hooks/useLoadingManager";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useSearchParams, usePathname, useRouter } from "next/navigation";

function AuthTemplateContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { push } = useRouter();
  const publish = usePublish();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations();
  const { setProcessingInvite, setIdleSession, loadingMessageKey, isLoading } =
    useLoadingManager();
  const isIdle: boolean = useIdleDetector(10);
  const {
    isLoggedIn,
    refreshUser,
    user,
    isLoading: isAuthLoading,
  } = useCurrentUser();
  const { isSuperAdmin, isTenantPortalUser, isVendor } =
    useUnifiedPermissions();
  const { paymentFlow, entitlementsLoading } = useEntitlements();

  useEffect(() => {
    const fromInvite = searchParams.get("fromInvite");
    const accountCuid = searchParams.get("accountCuid");
    const accountName = searchParams.get("accountName");

    if (fromInvite === "true" && accountCuid && accountName) {
      const setupAuthFromInvite = async () => {
        try {
          setProcessingInvite(true);
          const selectedAccount = {
            cuid: accountCuid,
            displayName: accountName,
          };

          publish(EventTypes.GET_CURRENT_USER, selectedAccount);
          router.replace(`/dashboard/${accountCuid}`);
        } catch (error) {
          void error;
          setProcessingInvite(false);
          router.push("/login?error=invite-setup-failed");
        }
      };

      setupAuthFromInvite();
    }
  }, [searchParams, publish, router, setProcessingInvite]);

  useEffect(() => {
    if (isLoading && user && !isAuthLoading) {
      setProcessingInvite(false);
    }
  }, [isLoading, user, isAuthLoading, setProcessingInvite]);

  useEffect(() => {
    // Wait for a settled user state — stale cache can show INACTIVE while a
    // background refetch is in-flight, which would cause a spurious redirect.
    if (isAuthLoading) return;

    const dismissed = storage.get<boolean>("onboarding_dismissed");
    const flow = paymentFlow;
    const isPastDueGracePeriod = flow?.reason === "past_due";

    // User just returned from Stripe and webhook hasn't arrived yet — don't loop them
    // back to onboarding while the subscription status is still being updated.
    const paymentProcessing =
      storage.get<boolean>("payment_processing") === true;

    // Clear the flag once the subscription is active again
    if (paymentProcessing && user?.subscription?.plan?.status === "active") {
      storage.remove("payment_processing");
      return;
    }

    const subscriptionIsActive = user?.subscription?.plan?.status === "active";

    if (
      flow?.requiresPayment &&
      !isPastDueGracePeriod &&
      !subscriptionIsActive &&
      pathname !== "/subscription/onboarding" &&
      !dismissed &&
      isSuperAdmin &&
      !paymentProcessing
    ) {
      router.push("/subscription/onboarding");
    }
  }, [user, isAuthLoading, pathname, router, isSuperAdmin]);

  const isOnTenantPortal = pathname.startsWith("/tenants/");
  const isOnVendorPortal = pathname.startsWith("/vendors/");
  // Shared routes accessible to all authenticated users regardless of role
  const isSharedRoute =
    pathname.startsWith("/notifications") ||
    pathname.startsWith("/profile/") ||
    pathname.startsWith("/onboarding/");
  const needsPortalRedirect =
    !!user &&
    !isSharedRoute &&
    ((isTenantPortalUser && !isOnTenantPortal) ||
      (isVendor && !isOnVendorPortal));

  // Redirect tenants and vendors to their own portal on login
  useEffect(() => {
    if (!user || isSharedRoute) return;

    if (isTenantPortalUser && !isOnTenantPortal) {
      const tenantCuid = user.client?.cuid;
      if (tenantCuid)
        router.replace(`/tenants/${tenantCuid}/${user.uid}/dashboard`);
      return;
    }

    if (isVendor && !isOnVendorPortal) {
      const vendorPortalId = user.vendorInfo?.vuid ?? user.uid;
      const vendorCuid = user.client?.cuid;
      if (vendorCuid)
        router.replace(`/vendors/${vendorCuid}/${vendorPortalId}/dashboard`);
    }
  }, [
    user,
    isTenantPortalUser,
    isVendor,
    isOnTenantPortal,
    isOnVendorPortal,
    isSharedRoute,
    router,
  ]);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout | null = null;

    if (!isLoggedIn) {
      if (isIdle) {
        setIdleSession(true);
      }
      timeoutId = setTimeout(() => {
        const currentPath =
          typeof window !== "undefined"
            ? window.location.pathname + window.location.search
            : "";
        const returnParam =
          currentPath && currentPath !== "/"
            ? `?returnUrl=${encodeURIComponent(currentPath)}`
            : "";
        push(`/login${returnParam}`);
      }, 5000);
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [isIdle, isLoggedIn, setIdleSession, push]);

  if (isLoggedIn && isIdle) {
    return (
      <Loading
        size="fullscreen"
        description="User inactivity detected"
        customBtn={
          <Button
            label="resume session"
            className="btn-rounded btn-sm btn-primary"
            onClick={() => refreshUser()}
          />
        }
      />
    );
  }

  if (!isLoggedIn || isLoading || entitlementsLoading || needsPortalRedirect) {
    return (
      <Loading
        size="fullscreen"
        description={loadingMessageKey ? t(loadingMessageKey) : ""}
      />
    );
  }

  return <div className="page-transition">{children}</div>;
}

export default function AuthTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<Skeleton active paragraph={{ rows: 8 }} />}>
      <AuthTemplateContent>{children}</AuthTemplateContent>
    </Suspense>
  );
}
