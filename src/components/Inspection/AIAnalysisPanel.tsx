"use client";

import React from "react";
import { Badge } from "@components/Badge/Badge";
import { formatDate } from "@utils/dateFormatter";
import { IInspectionAIAnalysis } from "@interfaces/inspection.interface";

interface AIAnalysisPanelProps {
  aiAnalysis: IInspectionAIAnalysis;
}

const SEVERITY_VARIANT: Record<string, "secondary" | "warning" | "danger"> = {
  low: "secondary",
  medium: "warning",
  high: "danger",
};

const FLAG_TYPE_LABELS: Record<string, string> = {
  damage_detected: "Damage Detected",
  dispute_risk: "Dispute Risk",
  missing_documentation: "Missing Documentation",
  photo_mismatch: "Photo Mismatch",
  rating_inconsistency: "Rating Inconsistency",
};

export function AIAnalysisPanel({ aiAnalysis }: AIAnalysisPanelProps) {
  const flagCount = aiAnalysis.riskFlags.length;

  return (
    <div className="inspection-ai-card__body">
      <p className="inspection-ai-card__summary">{aiAnalysis.overallSummary}</p>

      {flagCount > 0 && (
        <div className="inspection-ai-card__flags">
          <span className="inspection-ai-card__row-label">Risk Flags</span>
          {aiAnalysis.riskFlags.map((flag) => (
            <div
              key={`${flag.type}-${flag.roomName}`}
              className="inspection-ai-card__flag-item"
            >
              <div className="inspection-ai-card__flag-header">
                <Badge
                  variant={SEVERITY_VARIANT[flag.severity] || "secondary"}
                  text={flag.severity.toUpperCase()}
                />
                <span className="inspection-ai-card__flag-type">
                  {FLAG_TYPE_LABELS[flag.type] || flag.type}
                </span>
                <span className="inspection-ai-card__flag-room">
                  {flag.roomName}
                </span>
              </div>
              <p className="inspection-ai-card__flag-desc">
                {flag.description}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="inspection-ai-card__meta">
        <span className="inspection-ai-card__meta-item">
          Analyzed:{" "}
          {formatDate(aiAnalysis.analyzedAt, {
            displayFormat: "shortMonth",
          })}
        </span>
      </div>
    </div>
  );
}
