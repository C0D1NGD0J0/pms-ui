"use client";

import { Icon } from "@components/Icon";
import { Skeleton } from "@components/Skeleton";
import { Button } from "@components/FormElements";
import { PageHeader } from "@components/PageElements";
import { DocumentPreview } from "@components/DocumentPreview";

import styles from "./styles.module.scss";
import { EmailTemplatePreviewLogic } from "../hook/useEmailTemplatePreviewLogic";

export function EmailTemplatePreviewView({
  groupedTemplates,
  selectedType,
  selectedTemplate,
  setSelectedType,
  previewHtml,
  isLoading,
  isPreviewLoading,
}: EmailTemplatePreviewLogic) {
  if (isLoading) {
    return (
      <>
        <PageHeader title="Email Templates" />
        <Skeleton />
      </>
    );
  }

  const categories = Object.keys(groupedTemplates);

  return (
    <>
      <PageHeader title="Email Templates" />

      <div className={styles.container}>
        {/* Template list sidebar */}
        <div className={styles.sidebar}>
          {categories.map((category) => (
            <div key={category} className={styles.categoryGroup}>
              <div className={styles.categoryHeader}>{category}</div>
              {groupedTemplates[category].map((template) => (
                <Button
                  variant="plain"
                  key={template.templateType}
                  className={`${styles.templateItem} ${
                    selectedType === template.templateType ? styles.active : ""
                  }`}
                  onClick={() => setSelectedType(template.templateType)}
                >
                  {template.displayName}
                </Button>
              ))}
            </div>
          ))}
        </div>

        {/* Preview area */}
        <div className={styles.previewArea}>
          {!selectedType && (
            <div className={styles.emptyPreview}>
              <Icon name="bx-envelope-open" className={styles.emptyIcon} />
              <p>Select a template from the list to preview</p>
            </div>
          )}

          {selectedType && isPreviewLoading && (
            <div className={styles.loadingOverlay}>
              <Skeleton />
            </div>
          )}

          {selectedType && !isPreviewLoading && selectedTemplate && (
            <>
              <div className={styles.previewHeader}>
                <div>
                  <h3 className={styles.previewTitle}>
                    {selectedTemplate.displayName}
                  </h3>
                  <p className={styles.previewDescription}>
                    {selectedTemplate.description} — {selectedType}
                  </p>
                </div>
              </div>

              {previewHtml ? (
                <div className={styles.previewFrame}>
                  <DocumentPreview
                    type="html"
                    renderMode="iframe"
                    content={previewHtml}
                    height="700px"
                    title={selectedTemplate.displayName}
                  />
                </div>
              ) : (
                <div className={styles.emptyPreview}>
                  <p>No preview available for this template</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
