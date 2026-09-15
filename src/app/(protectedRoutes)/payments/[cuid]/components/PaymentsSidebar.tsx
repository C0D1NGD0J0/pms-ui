import {
  SettingsSidebarTab,
  SettingsSidebar,
} from "@components/Layouts/SettingsSidebar";

interface PaymentsSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  tabs: SettingsSidebarTab[];
}

export function PaymentsSidebar({
  activeTab,
  onTabChange,
  tabs,
}: PaymentsSidebarProps) {
  return (
    <SettingsSidebar
      title="Payments"
      subtitle="Manage & Track"
      activeTab={activeTab}
      onTabChange={onTabChange}
      tabs={tabs}
    />
  );
}
