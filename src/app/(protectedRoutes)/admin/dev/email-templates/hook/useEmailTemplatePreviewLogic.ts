"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  IAdminTemplateListItem,
  emailTemplateService,
} from "@services/email_template";

const QUERY_KEYS = {
  list: ["admin", "email-templates"] as const,
  preview: (type: string) => ["admin", "email-templates", type] as const,
};

export function useEmailTemplatePreviewLogic() {
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const {
    data: templates = [],
    isLoading,
    isError,
  } = useQuery<IAdminTemplateListItem[]>({
    queryKey: QUERY_KEYS.list,
    queryFn: async () => {
      const result = await emailTemplateService.getAdminTemplateList();
      console.log("[email-templates] list response:", result);
      return result ?? [];
    },
  });

  const {
    data: previewData,
    isLoading: isPreviewLoading,
    isError: isPreviewError,
  } = useQuery({
    queryKey: QUERY_KEYS.preview(selectedType || ""),
    queryFn: () => emailTemplateService.getAdminTemplatePreview(selectedType!),
    enabled: !!selectedType,
  });

  const groupedTemplates = useMemo(() => {
    const groups: Record<string, IAdminTemplateListItem[]> = {};
    for (const template of templates) {
      const category = template.category || "Other";
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(template);
    }
    return groups;
  }, [templates]);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.templateType === selectedType) || null,
    [templates, selectedType]
  );

  return {
    templates,
    groupedTemplates,
    selectedType,
    selectedTemplate,
    setSelectedType,
    previewHtml: previewData?.renderedHtml || null,
    isLoading,
    isError,
    isPreviewLoading,
    isPreviewError,
  };
}

export type EmailTemplatePreviewLogic = ReturnType<
  typeof useEmailTemplatePreviewLogic
>;
