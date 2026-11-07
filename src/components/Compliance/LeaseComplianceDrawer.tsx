import React from "react";
import { usePropertyCompliance } from "@app/(protectedRoutes)/properties/[cuid]/hooks/queries";

import { ComplianceDrawer } from "./ComplianceDrawer";
import { ComplianceDrawerTrigger } from "./ComplianceDrawerTrigger";

interface LeaseComplianceDrawerProps {
  cuid: string;
  /** Selected/edited property pid; the trigger hides until one is known. */
  pid?: string | null;
}

/**
 * Self-contained compliance trigger + drawer for the lease create/edit forms.
 * Shows jurisdiction reference info (guideline %, notice rules, government
 * forms) for the selected property — no rent-increase math, which only applies
 * at renewal. Renders nothing until a supported-jurisdiction property is chosen.
 * The drawer is position:fixed, so this can live inside the page header.
 */
export const LeaseComplianceDrawer: React.FC<LeaseComplianceDrawerProps> = ({
  cuid,
  pid,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const { data: compliance } = usePropertyCompliance(cuid, pid);

  if (!compliance?.isSupported) return null;

  return (
    <>
      <ComplianceDrawerTrigger onClick={() => setIsOpen(true)} />
      <ComplianceDrawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        data={{
          jurisdictionName: compliance.jurisdiction?.name,
          legislation: compliance.jurisdiction?.legislation,
          guidelineYear: compliance.rentGuideline?.year,
          guidelinePercentage: compliance.rentGuideline?.guidelinePercentage,
          noticePeriodDays: compliance.rentIncreaseRules?.noticePeriodDays,
          noticeForm: compliance.rentIncreaseRules?.noticeForm,
          exemptionNote: compliance.rentIncreaseRules?.exemptionNote,
          forms: compliance.forms,
        }}
      />
    </>
  );
};
