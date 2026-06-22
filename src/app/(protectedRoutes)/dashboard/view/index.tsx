import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Skeleton } from "@components/Skeleton";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { AnalyticCard, CardGrid, Card } from "@components/Cards";
import { HorizontalBarChart, DonutChart } from "@components/Charts";
import { PanelContent, PanelHeader, Panel } from "@components/Panel";
import { IUserSubscription, ICurrentUser } from "@interfaces/auth.interface";

interface ChartDataPoint {
  name: string;
  value: number;
}

interface DashboardCard {
  id: string;
  label: string;
  value: string | number;
  icon: React.ReactNode;
  subText?: string;
  href: string;
  color?:
    | "default"
    | "primary"
    | "success"
    | "warning"
    | "danger"
    | "revenue"
    | "info";
}

export interface DashboardViewProps {
  user: ICurrentUser | null | undefined;
  greeting: string;
  formattedDate: string;
  isLoading: boolean;
  isError: boolean;
  isSuperAdmin: boolean;
  subscription: IUserSubscription | null;
  paymentProcessor: ICurrentUser["paymentProcessor"] | null;
  paymentFlow: {
    requiresPayment: boolean;
    reason: string | null;
    gracePeriodEndsAt: string | null;
    daysUntilDowngrade: number | null;
  } | null;
  keyMetricCards: DashboardCard[];
  leaseHealthCards: DashboardCard[];
  priorityData: ChartDataPoint[];
  categoryData: ChartDataPoint[];
}

function ViewAllLink({ href }: { href: string }) {
  const tc = useTranslations("common.actions");
  return (
    <Link href={href} className="dashboard-card__view-all">
      {tc("viewAll")} <Icon name="bx-right-arrow-alt" />
    </Link>
  );
}

export function DashboardView({
  user,
  greeting,
  formattedDate,
  isLoading,
  isError,
  isSuperAdmin,
  subscription,
  paymentProcessor,
  paymentFlow,
  keyMetricCards,
  leaseHealthCards,
  priorityData,
  categoryData,
}: DashboardViewProps) {
  const t = useTranslations("dashboard");
  const tc = useTranslations("common.actions");

  return (
    <div className="page admin-dashboard">
      <PageHeader
        title={`${greeting}, ${user?.displayName?.split(" ")[0] || "there"}!`}
        subtitle={formattedDate}
        headerBtn={
          user?.client?.cuid ? (
            <Link
              className="btn btn-primary"
              href={`/properties/${user.client.cuid}/new`}
            >
              <Icon name="bx-plus-circle" />
              {tc("addProperty")}
            </Link>
          ) : null
        }
      />

      {isError && (
        <EmptyState
          type="error"
          title={t("couldNotLoad")}
          description={t("couldNotLoadDescription")}
        />
      )}

      <section className="dashboard-section">
        <Skeleton
          type="card"
          active={isLoading}
          loading={isLoading}
          paragraph={{ rows: 1 }}
        >
          <CardGrid className="dashboard-insights">
            {keyMetricCards.map((card) => (
              <Card
                key={card.id}
                label={card.label}
                value={card.value}
                icon={card.icon}
                subText={card.subText}
                color={card.color}
                description={<ViewAllLink href={card.href} />}
              />
            ))}
          </CardGrid>
        </Skeleton>
      </section>

      <section className="dashboard-section">
        <Skeleton
          type="card"
          active={isLoading}
          loading={isLoading}
          paragraph={{ rows: 1 }}
        >
          <CardGrid className="dashboard-insights dashboard-insights--3col">
            {leaseHealthCards.map((card) => (
              <Card
                key={card.id}
                label={card.label}
                value={card.value}
                icon={card.icon}
                subText={card.subText}
                color={card.color}
                description={<ViewAllLink href={card.href} />}
              />
            ))}
          </CardGrid>
        </Skeleton>
      </section>

      {isSuperAdmin && (
        <section className="dashboard-section">
          <CardGrid className="dashboard-insights dashboard-insights--3col">
            <Card
              label={t("cards.subscriptionPlan")}
              value={
                subscription
                  ? subscription.plan.name.charAt(0).toUpperCase() +
                    subscription.plan.name.slice(1)
                  : "—"
              }
              icon={<Icon name="bx-badge-check" />}
              subText={
                subscription
                  ? `${subscription.plan.status} · ${subscription.plan.billingInterval}`
                  : t("sub.noActivePlan")
              }
              color={
                subscription?.plan.status === "active"
                  ? "success"
                  : subscription?.plan.status === "past_due"
                    ? "danger"
                    : "warning"
              }
              description={
                user?.client?.cuid ? (
                  <Link
                    href={`/client/${user.client.cuid}/account_settings`}
                    className="dashboard-card__view-all"
                  >
                    {tc("manage")} <Icon name="bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
            <Card
              label={t("cards.payoutAccount")}
              value={
                paymentProcessor
                  ? paymentProcessor.chargesEnabled
                    ? "Active"
                    : t("sub.pendingSetup")
                  : t("sub.notConnected")
              }
              icon={<Icon name="bx-transfer" />}
              subText={
                paymentProcessor?.isSetup
                  ? paymentProcessor.payoutsEnabled
                    ? t("sub.payoutsEnabled")
                    : t("sub.payoutsNotEnabled")
                  : t("sub.stripeNotConfigured")
              }
              color={
                paymentProcessor?.chargesEnabled
                  ? "success"
                  : paymentProcessor?.isSetup
                    ? "warning"
                    : "default"
              }
              description={
                user?.client?.cuid ? (
                  <Link
                    href={`/payments/${user.client.cuid}`}
                    className="dashboard-card__view-all"
                  >
                    {t("viewPayouts")} <Icon name="bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
            <Card
              label={t("cards.billingStatus")}
              value={
                paymentFlow?.requiresPayment
                  ? t("sub.actionRequired")
                  : t("sub.upToDate")
              }
              icon={<Icon name="bx-credit-card" />}
              subText={
                paymentFlow?.daysUntilDowngrade != null
                  ? t("sub.daysUntilDowngrade", {
                      count: paymentFlow!.daysUntilDowngrade,
                    })
                  : paymentFlow?.requiresPayment
                    ? (paymentFlow!.reason ?? t("sub.paymentNeeded"))
                    : t("sub.noIssues")
              }
              color={paymentFlow?.requiresPayment ? "danger" : "success"}
              description={
                user?.client?.cuid ? (
                  <Link
                    href={`/client/${user.client.cuid}/account_settings`}
                    className="dashboard-card__view-all"
                  >
                    {t("billing")} <Icon name="bx-right-arrow-alt" />
                  </Link>
                ) : null
              }
            />
          </CardGrid>
        </section>
      )}

      <div className="dashboard-section dashboard-section--dual">
        <Panel className="dashboard-panel">
          <PanelHeader
            header={{ title: t("sections.maintenancePriority") }}
          />
          <PanelContent>
            <Skeleton type="default" active={isLoading} loading={isLoading}>
              {priorityData.length > 0 ? (
                <AnalyticCard
                  data={priorityData}
                  nameKey="name"
                  valueKey="value"
                  showLegend
                >
                  <DonutChart data={priorityData} className="priority-chart" />
                </AnalyticCard>
              ) : (
                !isLoading && (
                  <EmptyState
                    type="info"
                    title={t("sections.noData")}
                    description={t("sections.noMaintenanceYet")}
                  />
                )
              )}
            </Skeleton>
          </PanelContent>
        </Panel>

        <Panel className="dashboard-panel">
          <PanelHeader
            header={{ title: t("sections.maintenanceCategory") }}
          />
          <PanelContent>
            <Skeleton type="default" active={isLoading} loading={isLoading}>
              {categoryData.length > 0 ? (
                <AnalyticCard data={categoryData}>
                  <HorizontalBarChart
                    data={categoryData}
                    className="horizontal-bar-chart"
                  />
                </AnalyticCard>
              ) : (
                !isLoading && (
                  <EmptyState
                    type="info"
                    title={t("sections.noData")}
                    description={t("sections.noMaintenanceYet")}
                  />
                )
              )}
            </Skeleton>
          </PanelContent>
        </Panel>
      </div>
    </div>
  );
}
