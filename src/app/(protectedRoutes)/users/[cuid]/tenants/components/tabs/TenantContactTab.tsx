"use client";

import React from "react";
import { ContactTab } from "@components/UserDetail";

interface TenantContactTabProps {
  tenant: any;
}

export const TenantContactTab: React.FC<TenantContactTabProps> = ({
  tenant,
}) => (
  <ContactTab
    userType="tenant"
    contactInfo={{
      primary: {
        name: tenant.profile?.fullName,
        phone: tenant.profile?.phoneNumber,
        email: tenant.profile?.email,
      },
      emergency: tenant.tenantInfo?.emergencyContact
        ? {
            name: tenant.tenantInfo.emergencyContact.name,
            phone: tenant.tenantInfo.emergencyContact.phone,
            relationship: tenant.tenantInfo.emergencyContact.relationship,
          }
        : undefined,
      manager: {
        name: "Property Management",
        phone: "",
        email: "",
        title: "Property Manager",
      },
    }}
  />
);
