import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import React, { useEffect, useState } from "react";

import { AccordionContext } from "../hook";
import { useIsMobile } from "./useIsMobile";
import { PreviewDrawer } from "./PreviewDrawer";
import { AccordionSection } from "./AccordionSection";
import { AccordionContainerProps } from "../interface";

export const AccordionContainer: React.FC<AccordionContainerProps> = ({
  items,
  defaultActiveId,
  onChange,
  showSidebar = true,
  allowMultipleOpen = false,
  className = "",
  ariaLabel = "Accordion",
  // Drawer props
  showPreviewDrawer = false,
  renderPreview,
  onPreviewToggle,
  previewData,
  previewTitle = "Preview",
  previewActions,
}) => {
  const isMobile = useIsMobile();
  const effectiveSidebar = showSidebar && !isMobile;

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(
    defaultActiveId || items[0]?.id || null
  );
  const [completedIds, setCompletedIds] = useState<Set<string>>(
    new Set(items.filter((item) => item.isCompleted).map((item) => item.id))
  );

  useEffect(() => {
    if (defaultActiveId && defaultActiveId !== activeId) {
      setActiveId(defaultActiveId);
    }
  }, [defaultActiveId]);

  // Keep completedIds in sync: remove any id where item.isCompleted has become false
  useEffect(() => {
    setCompletedIds((prev) => {
      const toRemove = items.filter(
        (item) => !item.isCompleted && prev.has(item.id)
      );
      if (toRemove.length === 0) return prev;
      const next = new Set(prev);
      toRemove.forEach((item) => next.delete(item.id));
      return next;
    });
  }, [items]);

  useEffect(() => {
    if (activeId && onChange) {
      onChange(activeId);
    }
  }, [activeId, onChange]);

  const handleToggle = (id: string) => {
    if (allowMultipleOpen) {
      setActiveId(id);
    } else {
      setActiveId((prevId) => (prevId === id ? null : id));
    }
  };

  const markAsCompleted = (id: string) => {
    setCompletedIds((prev) => new Set(prev).add(id));
  };

  const handleSidebarClick = (id: string) => {
    setActiveId(id);
    const section = document.getElementById(`accordion-section-${id}`);
    section?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const completedCount = items.filter(
    (item) => item.isCompleted || completedIds.has(item.id)
  ).length;

  const activeItem = items.find((item) => item.id === activeId) || null;

  const handleDrawerToggle = () => {
    setIsDrawerOpen(!isDrawerOpen);
    if (onPreviewToggle) {
      onPreviewToggle(previewData);
    }
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
  };

  return (
    <AccordionContext.Provider
      value={{ activeId, setActiveId, completedIds, markAsCompleted }}
    >
      <div
        className={`accordion-container ${
          effectiveSidebar ? "with-sidebar" : ""
        } ${className}`}
        role="region"
        aria-label={ariaLabel}
      >
        {effectiveSidebar && (
          <div className="accordion-sidebar">
            <h4 className="accordion-sidebar-title">Progress</h4>
            <nav className="accordion-nav">
              {items
                .filter((item) => !item.isDisabled)
                .map((item) => {
                  const isCompleted =
                    item.isCompleted || completedIds.has(item.id);
                  const isActive = activeId === item.id;

                  return (
                    <Button
                      variant="plain"
                      key={item.id}
                      type="button"
                      className={`accordion-nav-item ${
                        isActive ? "active" : ""
                      } ${isCompleted ? "completed" : ""} ${
                        item.hasError ? "has-error" : ""
                      }`}
                      onClick={() => handleSidebarClick(item.id)}
                      aria-current={isActive ? "true" : undefined}
                    >
                      {item.icon && (
                        <span className="accordion-nav-icon">{item.icon}</span>
                      )}
                      <span className="accordion-nav-label">{item.label}</span>
                      {item.hasError && (
                        <span
                          className="error-indicator"
                          aria-label="This section has errors"
                        ></span>
                      )}
                      {isCompleted && !item.hasError && (
                        <Icon
                          name="bx-check-circle"
                          className="accordion-nav-check"
                        />
                      )}
                    </Button>
                  );
                })}
            </nav>

            <div className="accordion-stats">
              <div className="accordion-stat">
                <span className="accordion-stat-label">Completed</span>
                <span className="accordion-stat-value">
                  {completedCount}/{items.length}
                </span>
              </div>
            </div>

            {/* Preview Drawer Toggle Button */}
            {showPreviewDrawer && (
              <div className="accordion-preview-controls">
                <Button
                  variant="plain"
                  type="button"
                  className="accordion-preview-btn"
                  onClick={handleDrawerToggle}
                  aria-label="Toggle preview drawer"
                >
                  <Icon name="bx-show" />
                  <span>Preview</span>
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="accordion-sections">
          {effectiveSidebar ? (
            // Sidebar mode: render only the active section
            activeId ? (
              items
                .filter((item) => activeId === item.id)
                .map((item) => (
                  <div key={item.id} id={`accordion-section-${item.id}`}>
                    <AccordionSection
                      item={item}
                      isActive={true}
                      onToggle={() => handleToggle(item.id)}
                    />
                  </div>
                ))
            ) : (
              <div className="accordion-empty-state">
                <div className="accordion-empty-icon">
                  <Icon name="bx-folder-open" />
                </div>
                <h3>Select a section to begin</h3>
                <p>
                  Choose a section from the sidebar to view and edit its content
                </p>
              </div>
            )
          ) : (
            // No sidebar (or mobile): render all sections as expandable panels
            items
              .filter((item) => !item.isDisabled)
              .map((item) => (
                <div key={item.id} id={`accordion-section-${item.id}`}>
                  <AccordionSection
                    item={item}
                    isActive={activeId === item.id}
                    onToggle={() => handleToggle(item.id)}
                  />
                </div>
              ))
          )}
        </div>
      </div>

      {/* Preview Drawer */}
      {showPreviewDrawer && (
        <PreviewDrawer
          isOpen={isDrawerOpen}
          onClose={handleDrawerClose}
          title={previewTitle}
          actions={previewActions}
        >
          {renderPreview ? renderPreview(activeItem, activeId) : null}
        </PreviewDrawer>
      )}
    </AccordionContext.Provider>
  );
};
