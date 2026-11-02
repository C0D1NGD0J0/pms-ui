import React from "react";
import { useComplianceByState } from "@app/(protectedRoutes)/properties/[cuid]/hooks/queries";

import { ComplianceDrawer } from "./ComplianceDrawer";
import { ComplianceDrawerTrigger } from "./ComplianceDrawerTrigger";

interface PropertyComplianceDrawerProps {
  cuid: string;
  /** The province from the form's `address.state` field (free text). */
  state?: string | null;
}

/**
 * Self-contained compliance trigger + drawer for the property create/edit form.
 * Reacts to the province field as the user fills it in (state-based lookup — no
 * saved property needed). Shows jurisdiction reference info only (guideline %,
 * notice rules, government forms); renders nothing until the typed/selected
 * province is a supported jurisdiction. The drawer is position:fixed, so this
 * can live inside the page header.
 */
export const PropertyComplianceDrawer: React.FC<
  PropertyComplianceDrawerProps
> = ({ cuid, state }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const { data: compliance } = useComplianceByState(cuid, state);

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
