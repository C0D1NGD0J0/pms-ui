"use client";
import React from "react";
import { usePathname } from "next/navigation";
import { useShellMode } from "@hooks/useShellMode";
import { GlobalBanners } from "@components/GlobalBanners";
import { EntitlementsProvider } from "@hooks/contexts/index";
import { SessionExpiredModal } from "@components/SessionExpiredModal";
import { ProfileCompletionCard } from "@components/ProfileCompletion";
import { StaffAccessGuard } from "@components/guards/StaffAccessGuard";
import { PortalUserRedirect, OnboardingGuard } from "@hooks/permissionHOCs";
import { SuspendedAccountGuard } from "@components/guards/SuspendedAccountGuard";
import {
  AppShellTopBar,
  BottomTabNav,
  MainContent,
  Sidebar,
  Footer,
  Navbar,
} from "@components/Layouts";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const { isAppShell } = useShellMode();
  const isOnboarding = pathname?.startsWith("/onboarding");

  if (isOnboarding) {
    return (
      <EntitlementsProvider>
        <OnboardingGuard>{children}</OnboardingGuard>
        <SessionExpiredModal />
      </EntitlementsProvider>
    );
  }

  if (isAppShell) {
    return (
      <EntitlementsProvider>
        <PortalUserRedirect>
          <OnboardingGuard>
            <SuspendedAccountGuard>
              <div className="app-shell">
                <GlobalBanners />
                <AppShellTopBar />
                <div className="app-shell__content">
                  <MainContent>{children}</MainContent>
                </div>
                <BottomTabNav />
              </div>
              <ProfileCompletionCard />
              <SessionExpiredModal />
            </SuspendedAccountGuard>
          </OnboardingGuard>
        </PortalUserRedirect>
      </EntitlementsProvider>
    );
  }

  return (
    <EntitlementsProvider>
      <PortalUserRedirect>
        <OnboardingGuard>
          <SuspendedAccountGuard>
            <StaffAccessGuard>
              <div className="grid-container">
                <div className="global-banner-container">
                  <GlobalBanners />
                </div>
                <Navbar />
                <main className="main">
                  <Sidebar />
                  <MainContent>{children}</MainContent>
                </main>
                <Footer />
              </div>
              <ProfileCompletionCard />
              <SessionExpiredModal />
            </StaffAccessGuard>
          </SuspendedAccountGuard>
        </OnboardingGuard>
      </PortalUserRedirect>
    </EntitlementsProvider>
  );
};

export default DashboardLayout;
