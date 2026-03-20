"use client";
import storage from "@utils/storage";
import { useEffect, Suspense } from "react";
import { Loading } from "@components/Loading";
import { EventTypes } from "@services/events";
import { Skeleton } from "@components/Skeleton";
import { useAuthActions } from "@store/auth.store";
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
  const { setClient } = useAuthActions();
  const { setProcessingInvite, setIdleSession, loadingMessage, isLoading } =
    useLoadingManager();
  const isIdle: boolean = useIdleDetector(10);
  const {
    isLoggedIn,
    refreshUser,
    user,
    isLoading: isAuthLoading,
  } = useCurrentUser();
  const { isSuperAdmin, isTenant, isVendor } = useUnifiedPermissions();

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
          router.replace("/dashboard");
        } catch (error) {
          void error;
          setProcessingInvite(false);
          router.push("/login?error=invite-setup-failed");
        }
      };

      setupAuthFromInvite();
    }
  }, [searchParams, setClient, publish, router, setProcessingInvite]);

  useEffect(() => {
    if (isLoading && user && !isAuthLoading) {
      setProcessingInvite(false);
    }
  }, [isLoading, user, isAuthLoading, setProcessingInvite]);

  useEffect(() => {
    const dismissed = storage.get<boolean>("onboarding_dismissed");

    if (
      user?.subscription?.paymentFlow?.requiresPayment &&
      pathname !== "/subscription/onboarding" &&
      !dismissed &&
      isSuperAdmin
    ) {
      router.push("/subscription/onboarding");
    }
  }, [user, pathname, router, isSuperAdmin]);

  const isOnTenantPortal = pathname.startsWith("/tenants/");
  const isOnVendorPortal = pathname.startsWith("/vendors/");
  const needsPortalRedirect =
    !!user &&
    ((isTenant && !isOnTenantPortal) || (isVendor && !isOnVendorPortal));

  // Redirect tenants and vendors to their own portal on login
  useEffect(() => {
    if (!user) return;

    if (isTenant && !isOnTenantPortal) {
      router.replace(`/tenants/${user.uid}/dashboard`);
      return;
    }

    if (isVendor && !isOnVendorPortal) {
      router.replace(`/vendors/${user.uid}/dashboard`);
    }
  }, [user, isTenant, isVendor, isOnTenantPortal, isOnVendorPortal, router]);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout | null = null;

    if (isIdle && !isLoggedIn) {
      setIdleSession(true);
      timeoutId = setTimeout(() => {
        return push("/login");
      }, 5000);
    }

    if (!isLoggedIn) {
      timeoutId = setTimeout(() => {
        return push("/login");
      }, 5000);
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [isIdle, isLoggedIn, setIdleSession]);

  if (isLoggedIn && isIdle) {
    return (
      <Loading
        size="fullscreen"
        description="User inactivity detected"
        customBtn={
          <button
            className="btn btn-rounded btn-sm btn-primary"
            onClick={() => refreshUser()}
          >
            resume session
          </button>
        }
      />
    );
  }

  if (!isLoggedIn || isLoading || needsPortalRedirect) {
    return <Loading size="fullscreen" description={loadingMessage} />;
  }

  return <>{children}</>;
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
