"use client";

import Link from "next/link";
import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@components/Badge";
import { Skeleton } from "@components/Skeleton";
import { ListItem } from "@components/ListItem";
import { EmptyState } from "@components/EmptyState";
import React, { ChangeEvent, useEffect } from "react";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { FacilityOverrideFields } from "@components/Facility";
import { centsToDollarAmount, dollarsToCents } from "@utils/currencyMapper";
import type {
  FacilityUnitOwner,
  FacilityItem,
} from "@interfaces/facility.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  useUpdateOwnerBilling,
  usePropertyFacility,
  useUnitOwner,
} from "@hooks/useFacility";
import { FacilityTab as WalletTab } from "@app/(protectedRoutes)/leases/[cuid]/components/FacilityTab";
import {
  ToggleListItem,
  FormField,
  FormLabel,
  TextArea,
  Button,
  Select,
} from "@components/FormElements";
import {
  OwnerBillingFormValues,
  OWNER_PAYMENT_METHODS,
  ownerBillingSchema,
} from "@validations/facility.validations";

// Opens the invite form as an Owner invite for this person, not a blank form
const ownerInviteHref = (
  cuid: string,
  owner: { name?: string | null; email?: string | null }
) => {
  const [firstName, ...rest] = (owner.name ?? "").trim().split(/\s+/);
  const params = new URLSearchParams({ role: "owner" });
  if (owner.email) params.set("email", owner.email);
  if (firstName) params.set("firstName", firstName);
  if (rest.length) params.set("lastName", rest.join(" "));
  return `/users/${cuid}/add-users?${params.toString()}`;
};

interface UnitOwnerTabProps {
  // Managers and above change billing and adjust or settle the wallet
  canManage: boolean;
  puid: string;
  cuid: string;
  pid: string;
}

const toFormValues = (
  facility: FacilityUnitOwner["facility"] | undefined,
  items: FacilityItem[]
): OwnerBillingFormValues => {
  const overrides = new Map(
    (facility?.overrides ?? []).map((override) => [
      override.itemKey,
      override.amountInCents,
    ])
  );
  return {
    enabled: facility?.enabled ?? false,
    acceptedPaymentMethod:
      (facility?.acceptedPaymentMethod as OwnerBillingFormValues["acceptedPaymentMethod"]) ??
      "bank-transfer",
    paymentInstructions: facility?.paymentInstructions ?? "",
    overrides: items.map((item) => {
      const amountInCents = overrides.get(item.key);
      return {
        itemKey: item.key,
        name: item.name,
        amount:
          amountInCents === undefined
            ? null
            : centsToDollarAmount(amountInCents),
      };
    }),
  };
};

// An empty box keeps the property's amount
const toAmount = (value: string) => (value === "" ? null : Number(value));

/** Staff view of a unit's outside owner: who they are, how they're billed, and their wallet. */
export function UnitOwnerTab({
  canManage,
  cuid,
  pid,
  puid,
}: UnitOwnerTabProps) {
  const t = useTranslations("facility");
  const { data, isLoading } = useUnitOwner(cuid, puid);
  // Item amounts are only needed for the billing form, which shows once the owner is linked
  const { data: propertyFacility } = usePropertyFacility(
    cuid,
    pid,
    !!data?.owner?.linked
  );
  const items = propertyFacility?.settings?.items ?? [];
  const { mutate: saveBilling, isPending } = useUpdateOwnerBilling(cuid, puid);

  const form = useForm<OwnerBillingFormValues>({
    validate: zod4Resolver(ownerBillingSchema),
    initialValues: toFormValues(undefined, []),
  });

  useEffect(() => {
    const values = toFormValues(data?.facility, items);
    form.setValues(values);
    form.resetDirty(values);
    // Reload only when the saved settings or the item list change, so typing isn't overwritten
  }, [data, propertyFacility?.settings]);

  const errorFor = (path: string) => {
    const message = form.errors[path];
    return { msg: message ? t(message as string) : "", touched: !!message };
  };

  if (isLoading) {
    return <Skeleton type="card" paragraph={{ rows: 4 }} />;
  }

  const owner = data?.owner;
  if (!owner) {
    return (
      <EmptyState
        icon={{ name: "bx-user-plus", variant: "boxicon" }}
        title={t("owner.noOwnerTitle")}
        description={t("owner.noOwnerDescription")}
        action={
          canManage ? (
            <Link href={`/users/${cuid}/add-users`} className="btn btn-primary">
              <Icon name="bx-envelope" /> {t("owner.inviteOwner")}
            </Link>
          ) : undefined
        }
      />
    );
  }

  const handleSave = form.onSubmit((values) =>
    saveBilling({
      enabled: values.enabled,
      acceptedPaymentMethod: values.acceptedPaymentMethod,
      paymentInstructions: values.paymentInstructions,
      overrides: values.overrides
        .filter((override) => override.amount !== null)
        .map((override) => ({
          itemKey: override.itemKey,
          amountInCents: dollarsToCents(override.amount as number),
        })),
    })
  );

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: t("owner.ownerTitle") }} />
        <PanelContent>
          <div className="info-list">
            <ListItem
              variant="info"
              icon="bx-user"
              title={t("owner.name")}
              subtitle={owner.name ?? t("owner.unnamed")}
            />
            <ListItem
              variant="info"
              icon="bx-envelope"
              title={t("owner.contact")}
              subtitle={
                [owner.email, owner.phone].filter(Boolean).join(" · ") || "—"
              }
            />
            <ListItem
              variant="info"
              icon="bx-log-in"
              title={t("owner.portalAccess")}
              subtitle={
                <StatusBadge status={owner.linked ? "completed" : "pending"}>
                  {owner.linked ? t("owner.linked") : t("owner.notLinked")}
                </StatusBadge>
              }
            />
          </div>
          {!owner.linked && canManage && (
            <Link
              href={ownerInviteHref(cuid, owner)}
              className="btn btn-default btn-sm"
            >
              <Icon name="bx-envelope" /> {t("owner.inviteOwner")}
            </Link>
          )}
        </PanelContent>
      </Panel>

      <Panel>
        <PanelHeader header={{ title: t("owner.billingTitle") }} />
        <PanelContent>
          {!owner.linked ? (
            <p className="text-muted">{t("owner.billingNeedsLink")}</p>
          ) : (
            <form onSubmit={handleSave} className="resource-form">
              <ToggleListItem
                name="ownerBillingEnabled"
                title={t("owner.billingEnabled")}
                description={t("owner.billingEnabledHint")}
                initialState={form.values.enabled}
                onChange={(enabled) => form.setFieldValue("enabled", enabled)}
                disabled={!canManage}
              />

              <FormField error={errorFor("acceptedPaymentMethod")}>
                <FormLabel
                  htmlFor="acceptedPaymentMethod"
                  label={t("owner.paymentMethod")}
                />
                <Select
                  id="acceptedPaymentMethod"
                  name="acceptedPaymentMethod"
                  value={form.values.acceptedPaymentMethod}
                  options={OWNER_PAYMENT_METHODS.map((method) => ({
                    value: method,
                    label: t(`owner.paymentMethods.${method}`),
                  }))}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    form.setFieldValue(
                      "acceptedPaymentMethod",
                      e.target
                        .value as OwnerBillingFormValues["acceptedPaymentMethod"]
                    )
                  }
                  disabled={!canManage}
                />
              </FormField>

              <FormField error={errorFor("paymentInstructions")}>
                <FormLabel
                  htmlFor="paymentInstructions"
                  label={t("owner.paymentInstructions")}
                />
                <TextArea
                  id="paymentInstructions"
                  name="paymentInstructions"
                  value={form.values.paymentInstructions}
                  onChange={(e) =>
                    form.setFieldValue("paymentInstructions", e.target.value)
                  }
                  placeholder={t("owner.paymentInstructionsHint")}
                  rows={3}
                  disabled={!canManage}
                />
              </FormField>

              {form.values.overrides.length > 0 && (
                <>
                  <p className="text-muted">{t("owner.overridesHint")}</p>
                  <FacilityOverrideFields
                    fields={form.values.overrides.map((override, index) => ({
                      itemKey: override.itemKey,
                      label: override.name,
                      value: override.amount ?? "",
                      defaultAmountInCents: items.find(
                        (item) => item.key === override.itemKey
                      )?.amountInCents,
                      error: errorFor(`overrides.${index}.amount`).msg,
                    }))}
                    onChange={(itemKey, value) =>
                      form.setFieldValue(
                        `overrides.${form.values.overrides.findIndex(
                          (override) => override.itemKey === itemKey
                        )}.amount`,
                        toAmount(value)
                      )
                    }
                    disabled={!canManage}
                  />
                </>
              )}

              {canManage && (
                <Button
                  type="submit"
                  label={t("owner.saveBilling")}
                  className="btn btn-primary"
                  loading={isPending}
                  disabled={isPending || !form.isDirty()}
                />
              )}
            </form>
          )}
        </PanelContent>
      </Panel>

      {data.facility.accountId && (
        <Panel>
          <PanelHeader header={{ title: t("owner.walletTitle") }} />
          <PanelContent>
            {/* Settling needs billing switched off, like a lease that has ended */}
            <WalletTab
              cuid={cuid}
              wallet={{ puid }}
              canManage={canManage}
              hasEnded={!data.facility.enabled}
            />
          </PanelContent>
        </Panel>
      )}
    </PanelsWrapper>
  );
}
