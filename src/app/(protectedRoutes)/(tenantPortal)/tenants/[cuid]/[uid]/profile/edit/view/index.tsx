import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { AccordionContainer } from "@components/Accordion";
import type { AccordionItem } from "@components/Accordion/interface";

interface TenantProfileEditViewProps {
  isDataLoading: boolean;
  isSubmitting: boolean;
  handleUpdate: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  accordionItems: AccordionItem[];
  handleBack: () => void;
}

export function TenantProfileEditView({
  isDataLoading,
  isSubmitting,
  handleUpdate,
  activeTab,
  setActiveTab,
  accordionItems,
  handleBack,
}: TenantProfileEditViewProps) {
  if (isDataLoading) {
    return <Loading description="Loading your profile..." size="regular" />;
  }

  return (
    <div className="page profile-edit">
      <PageHeader
        title="Edit Profile"
        subtitle="Update your personal information and contact details"
        withBreadcrumb={false}
        headerBtn={
          <div className="header-actions">
            <Button
              label="Cancel"
              className="btn btn-outline"
              onClick={handleBack}
              icon={<Icon name="bx-x" />}
              disabled={isSubmitting}
            />
            <Button
              label={isSubmitting ? "Saving..." : "Save Changes"}
              onClick={handleUpdate}
              className="btn btn-primary"
              icon={<Icon name="bx-save" />}
              disabled={isSubmitting}
            />
          </div>
        }
      />

      <div className="resource-form">
        <Form
          id="tenant-profile-form"
          onSubmit={(e) => {
            e?.preventDefault();
            handleUpdate();
          }}
          disabled={isSubmitting}
        >
          <AccordionContainer
            items={accordionItems}
            defaultActiveId={activeTab}
            onChange={setActiveTab}
            showSidebar={true}
            ariaLabel="Edit tenant profile"
          />
          <div className="form-actions">
            <Button
              label="Cancel"
              className="btn btn-outline"
              onClick={handleBack}
              icon={<Icon name="bx-x" />}
            />
            <Button
              type="submit"
              className="btn btn-primary"
              label={isSubmitting ? "Saving..." : "Save Changes"}
              disabled={isSubmitting}
              icon={<Icon name="bx-save" />}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
