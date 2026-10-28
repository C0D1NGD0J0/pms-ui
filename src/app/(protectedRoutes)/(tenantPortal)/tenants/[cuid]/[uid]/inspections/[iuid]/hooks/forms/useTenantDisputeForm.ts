"use client";

import { useForm } from "@mantine/form";
import { zod4Resolver } from "mantine-form-zod-resolver";
import {
  tenantDisputeSchema,
  TenantDisputeValues,
} from "@validations/inspection.validations";

const defaultValues: TenantDisputeValues = {
  responseType: "acknowledge",
  disputeNotes: "",
};

export function useTenantDisputeForm() {
  const form = useForm<TenantDisputeValues>({
    initialValues: defaultValues,
    validate: zod4Resolver(tenantDisputeSchema),
  });

  const canSubmitResponse =
    form.values.responseType === "acknowledge" ||
    (form.values.responseType === "dispute" &&
      (form.values.disputeNotes || "").trim().length >= 10 &&
      (form.values.disputeNotes || "").trim().length <= 2000);

  const resetForm = () => {
    form.reset();
  };

  return {
    form,
    canSubmitResponse,
    resetForm,
  };
}
