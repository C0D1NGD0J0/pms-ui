import { Icon } from "@components/Icon";
import { Timeline } from "@components/Timeline";
import type { TimelineItem } from "@components/Timeline";

interface SRTimelinePanelProps {
  items: TimelineItem[];
}

export function SRTimelinePanel({ items }: SRTimelinePanelProps) {
  return (
    <div className="sidebar-panel">
      <h4 className="sidebar-panel__header">
        <Icon name="bx-time-five" /> Timeline
      </h4>
      <Timeline items={items} ariaLabel="Request status history" />
    </div>
  );
}
