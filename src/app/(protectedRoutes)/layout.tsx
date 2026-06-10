"use client";
import React from "react";
import { usePathname } from "next/navigation";
import { GlobalBanners } from "@components/GlobalBanners";
import { EntitlementsProvider } from "@hooks/contexts/index";
import { StaffAccessGuard } from "@components/guards/StaffAccessGuard";
import { MainContent, Sidebar, Navbar, Footer } from "@components/Layouts";
import { PortalUserRedirect, OnboardingGuard } from "@hooks/permissionHOCs";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const isOnboarding = pathname?.startsWith("/onboarding");

  if (isOnboarding) {
    return (
      <EntitlementsProvider>
        <OnboardingGuard>{children}</OnboardingGuard>
      </EntitlementsProvider>
    );
  }

  return (
    <EntitlementsProvider>
      <PortalUserRedirect>
        <OnboardingGuard>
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
          </StaffAccessGuard>
        </OnboardingGuard>
      </PortalUserRedirect>
    </EntitlementsProvider>
  );
};

export default DashboardLayout;
