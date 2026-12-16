/**
 * Tenant flows, run in the "tenant" project with the seeded tenant's session
 * (pms-api `npm run seed:e2e`: an active bank-transfer lease with an open rent charge).
 */
import { test, expect } from "../fixtures";
import { T, waitForPage } from "../qa/helpers";
import { SEEDED, expectNotification, findPayment, pickDate } from "./helpers";

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({}, testInfo) => {
  testInfo.skip(!T.tenantUid, "Set QA_TENANT_UID to run tenant flows");
});

const tenantPayments = () => `/tenants/${T.cuid}/${T.tenantUid}/payments`;

/** The open charge that has no proof waiting yet (the seed also has one under review). */
const openChargeId = (request: import("@playwright/test").APIRequestContext) =>
  findPayment(
    request,
    (payment) => payment.status === "pending" && !payment.managerReviewRequired
  );

test("tenant sees their charge and how to pay it", async ({ page }) => {
  await page.goto(tenantPayments());
  await waitForPage(page);
  await expect(
    page.getByRole("link", { name: "Details" }).first()
  ).toBeVisible();

  const pytuid = await openChargeId(page.request);
  await page.goto(`${tenantPayments()}/${pytuid}`);
  await waitForPage(page);

  await expect(page.getByText(SEEDED.paymentInstructions)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Send proof of payment" })
  ).toBeVisible();
});

test("tenant sends proof of payment", async ({ page }) => {
  // The receipt is uploaded to S3 inside the request, which CI cannot reach, so only
  // the upload response is stubbed; the form, validation and toast are real.
  await page.route("**/api/v1/payments/*/*/proof", (route) =>
    route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: { managerReviewRequired: true },
      }),
    })
  );

  const pytuid = await openChargeId(page.request);
  await page.goto(`${tenantPayments()}/${pytuid}`);
  await waitForPage(page);
  await page.getByRole("button", { name: "Send proof of payment" }).click();

  await page.locator(".file-input-container input[type='file']").setInputFiles({
    name: "receipt.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"),
  });
  await pickDate(page, "paidAt", new Date());
  await page.locator("input[name='bankName']").fill("RBC");
  await page.locator("input[name='senderName']").fill(SEEDED.tenantName);
  await page.locator("input[name='reference']").fill("E2E-REF-1");
  await page.getByRole("button", { name: "Send proof", exact: true }).click();

  await expectNotification(page, "Proof sent");
});
