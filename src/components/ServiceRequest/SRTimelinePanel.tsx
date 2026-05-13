import { Timeline } from "@components/Timeline";
import type { TimelineItem } from "@components/Timeline";

interface SRTimelinePanelProps {
  items: TimelineItem[];
}

export function SRTimelinePanel({ items }: SRTimelinePanelProps) {
  return (
    <div className="sidebar-panel">
      <h4 className="sidebar-panel__header">
        <i className="bx bx-time-five" /> Timeline
      </h4>
      <Timeline items={items} ariaLabel="Request status history" />
    </div>
  );
}
