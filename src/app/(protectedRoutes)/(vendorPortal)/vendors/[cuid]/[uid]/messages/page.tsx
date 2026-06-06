"use client";

import { Icon } from "@components/Icon";
import { PageHeader } from "@components/PageElements";
import { withVendorAccess } from "@hooks/permissionHOCs";

function VendorMessagesPage() {
  return (
    <div className="page vendor-portal-messages">
      <PageHeader
        title="Messages"
        subtitle="In-app messaging — coming soon"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: 320,
            gap: 16,
            color: "var(--color-text-muted)",
          }}
        >
          <Icon
            name="bx-message-square-dots"
            style={{ fontSize: 48, opacity: 0.4 }}
          />
          <p style={{ fontSize: 16, margin: 0 }}>
            Messaging is not available yet.
          </p>
          <p style={{ fontSize: 13, margin: 0, opacity: 0.7 }}>
            This feature is under development and will be available soon.
          </p>
        </div>
      </div>
    </div>
  );
}

export default withVendorAccess(VendorMessagesPage);
