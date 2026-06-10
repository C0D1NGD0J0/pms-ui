import React from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

export interface Manager {
  name: string;
  title: string;
  avatar: string;
  contact: {
    phone: string;
    email: string;
  };
  stats: Array<{
    label: string;
    value: string;
  }>;
}

export interface PropertyManagerProps {
  manager: Manager;
  onMessage?: () => void;
  onCall?: () => void;
}

export function PropertyManager({
  manager,
  onMessage,
  onCall,
}: PropertyManagerProps) {
  const hasStats = manager.stats && manager.stats.length > 0;
  const hasActions = onMessage || onCall;

  return (
    <div className="sidebar-section">
      <h4>Property Manager</h4>
      <div className="manager-card">
        <div className="manager-info">
          <div className="manager-avatar">{manager.avatar}</div>
          <div className="manager-details">
            <h5>{manager.name}</h5>
            <p>{manager.title}</p>
            <p className="manager-contact">
              <Icon name="bx-phone" /> {manager.contact.phone}
            </p>
            <p className="manager-contact">
              <Icon name="bx-envelope" /> {manager.contact.email}
            </p>
          </div>
        </div>
        {hasStats && (
          <div className="manager-stats">
            {manager.stats.map((stat, index) => (
              <div key={index} className="stat-item">
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        )}
        {hasActions && (
          <div className="manager-actions">
            {onMessage && (
              <Button
                className="btn btn-sm btn-outline"
                label="Message"
                icon={<Icon name="bx-message" />}
                onClick={onMessage}
              />
            )}
            {onCall && (
              <Button
                className="btn btn-sm btn-outline"
                label="Call"
                icon={<Icon name="bx-phone" />}
                onClick={onCall}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
