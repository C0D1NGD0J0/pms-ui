"use client";

import { EmailTemplatePreviewView } from "./view";
import { useEmailTemplatePreviewLogic } from "./hook/useEmailTemplatePreviewLogic";

export default function EmailTemplatePreviewPage() {
  const logic = useEmailTemplatePreviewLogic();
  return <EmailTemplatePreviewView {...logic} />;
}
