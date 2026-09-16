import {
  SettingsSidebarTab,
  SettingsSidebar,
} from "@components/Layouts/SettingsSidebar";

interface AccountSettingsSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  tabs: SettingsSidebarTab[];
}

export function AccountSettingsSidebar({
  activeTab,
  onTabChange,
  tabs,
}: AccountSettingsSidebarProps) {
  return (
    <SettingsSidebar
      title="Settings"
      subtitle="Account & Billing"
      activeTab={activeTab}
      onTabChange={onTabChange}
      tabs={tabs}
    />
  );
}
