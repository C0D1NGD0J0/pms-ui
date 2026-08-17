import React from "react";
import { Icon } from "@components/Icon";

interface ContactInfo {
  primary: {
    name: string;
    phone: string;
    email: string;
  };
  office?: {
    address: string;
    city: string;
    hours: string;
  };
  emergency?: {
    name: string;
    phone: string;
    relationship: string;
  };
  manager?: {
    name: string;
    phone: string;
    email: string;
    title: string;
  };
}

interface ContactTabProps {
  userType: "employee" | "vendor" | "tenant";
  contactInfo: ContactInfo;
}

export const ContactTab: React.FC<ContactTabProps> = ({
  userType,
  contactInfo,
}) => {
  const getManagerTitle = () => {
    return userType === "employee" ? "Direct Manager" : "Account Manager";
  };

  return (
    <div className="employee-contact">
      <h3 className="detail-section-title">Contact Information</h3>

      <div className="contact-grid">
        <div className="contact-card">
          <h4>Primary Contact</h4>
          <div className="contact-item">
            <Icon name="bx-user" />
            <span>{contactInfo.primary.name}</span>
          </div>
          <div className="contact-item">
            <Icon name="bx-phone" />
            <span>{contactInfo.primary.phone}</span>
          </div>
          <div className="contact-item">
            <Icon name="bx-envelope" />
            <span>{contactInfo.primary.email}</span>
          </div>
        </div>

        {contactInfo.office && (
          <>
            <h4>Office Information</h4>
            <div className="contact-item">
              <Icon name="bx-map" />
              <span>{contactInfo.office.address}</span>
            </div>
            <div className="contact-item">
              <Icon name="bx-city" />
              <span>{contactInfo.office.city}</span>
            </div>
            <div className="contact-item">
              <Icon name="bx-time-five" />
              <span>{contactInfo.office.hours}</span>
            </div>
          </>
        )}

        {contactInfo.emergency && (
          <div className="contact-card">
            <h4>Emergency Contact</h4>
            <div className="contact-item">
              <Icon name="bx-user" />
              <span>{contactInfo.emergency.name}</span>
            </div>
            <div className="contact-item">
              <Icon name="bx-phone" />
              <span>{contactInfo.emergency.phone}</span>
            </div>
            <div className="contact-item">
              <Icon name="bx-info-circle" />
              <span>Relationship: {contactInfo.emergency.relationship}</span>
            </div>
          </div>
        )}

        {contactInfo?.manager?.email && (
          <div className="contact-card">
            <h4>{getManagerTitle()}</h4>
            <div className="contact-item">
              <Icon name="bx-user-check" />
              <span>{contactInfo.manager.name}</span>
            </div>
            <div className="contact-item">
              <Icon name="bx-phone" />
              <span>{contactInfo.manager.phone}</span>
            </div>
            <div className="contact-item">
              <Icon name="bx-envelope" />
              <span>{contactInfo.manager.email}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
