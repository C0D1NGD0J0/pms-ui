/**
 * Critical-path flows run as the super-admin, against pms-api's `npm run seed:e2e` data.
 * They change data, so they run in order and each creates uniquely named records.
 */
import { loginThroughUi } from "../auth";
import { test, expect, hideProductTours } from "../fixtures";
import { T, waitForPage } from "../qa/helpers";
import { selectPlace, stubGooglePlaces } from "./googlePlacesStub";
import {
  SEEDED,
  chooseOption,
  expectNotification,
  findPayment,
  findPropertyPid,
  formatShortDate,
  openSection,
  pickDate,
  uniqueSuffix,
} from "./helpers";

test.describe.configure({ mode: "serial" });

test("add a unit to a property", async ({ page }) => {
  const pid = await findPropertyPid(page.request, SEEDED.propertyName);
  await page.goto(`/properties/${T.cuid}/${pid}/edit`);
  await waitForPage(page);
  await openSection(page, "Units");

  await page.locator(".units-list__header .btn-primary").click();
  // Wait on the API rather than the toast, which can vanish when the page re-renders
  const created = page.waitForResponse(
    (response) =>
      /\/properties\/[^/]+\/[^/]+\/units\/?$/.test(response.url()) &&
      response.request().method() === "POST"
  );
  await page.locator(".units-editor .btn-primary", { hasText: "Save" }).click();
  expect((await created).ok()).toBeTruthy();
});

test("create a property manually", async ({ page }) => {
  await stubGooglePlaces(page);
  const suffix = uniqueSuffix();
  const streetNumber = String(100 + Math.floor(Math.random() * 800));

  await page.goto(`/properties/${T.cuid}/new`);
  await waitForPage(page);
  await page.locator(".create-method-selector__alt-link").click();
  await page
    .locator(".ownership-selector .role-tile", { hasText: "Company Owned" })
    .click();

  await page.locator("#name").fill(`E2E Lofts ${suffix}`);
  await chooseOption(page, "propertyType", "Apartment");
  await chooseOption(page, "operationalStatus", "Available");
  await page
    .locator('input[name="address.fullAddress"]')
    .fill(`${streetNumber} Queen Street West`);
  await selectPlace(page, {
    streetNumber,
    route: "Queen Street West",
    city: "Toronto",
    province: "Ontario",
    provinceCode: "ON",
    country: "Canada",
    postalCode: "M5H 2M9",
    lat: 43.6506,
    lng: -79.3846,
  });
  await page.locator(".form-actions .btn-primary", { hasText: "Next" }).click();

  await page.locator("#totalArea").fill("5000");
  await chooseOption(page, "occupancyStatus", "Vacant");
  // Amenities and Documents are optional
  for (let i = 0; i < 2; i++) {
    await page
      .locator(".form-actions .btn-primary", { hasText: "Next" })
      .click();
  }

  await page.locator('button[type="submit"]', { hasText: "Create" }).click();
  await page.getByRole("button", { name: "Create Property" }).click();

  await expectNotification(page, "Property Created");
  await expect(page).toHaveURL(new RegExp(`/properties/${T.cuid}/[^/]+$`));
});

test.describe("lease dates", () => {
  // A day shift only shows up when the browser is west of UTC
  test.use({ timezoneId: "America/Toronto" });

  test("create a lease and keep its dates", async ({ page }) => {
    const today = new Date();
    const startDate = new Date(today.getFullYear(), today.getMonth() + 2, 1);
    const endDate = new Date(
      startDate.getFullYear() + 1,
      startDate.getMonth(),
      0
    );

    await page.goto(`/leases/${T.cuid}/new`);
    await waitForPage(page);

    await chooseOption(page, "property", SEEDED.propertyName);
    await chooseOption(page, "unit", "102");

    await openSection(page, "Tenant");
    await chooseOption(page, "tenantId", SEEDED.newTenantName);

    await openSection(page, "Lease Terms");
    await pickDate(page, "startDate", startDate);
    await pickDate(page, "endDate", endDate);

    await openSection(page, "Financial");
    await chooseOption(page, "paymentMethod", "E-Transfer");

    await openSection(page, "Signature");
    await chooseOption(page, "signingMethod", "Manual");

    await page
      .locator(".form-actions .btn-primary", { hasText: "Create New Lease" })
      .click();
    // Confirmation modals for no auto-renewal and no co-tenants
    for (const label of ["Continue", "Continue Without Co-Tenants"]) {
      const button = page.getByRole("button", { name: label, exact: true });
      if (await button.isVisible({ timeout: 5_000 }).catch(() => false)) {
        await button.click();
      }
    }

    await expectNotification(page, "Lease Created");
    await expect(page).toHaveURL(new RegExp(`/leases/${T.cuid}$`));

    // The list and the detail page must both show the picked dates, not a day earlier
    const row = page.locator("tr", { hasText: formatShortDate(startDate) });
    await expect(row).toContainText(formatShortDate(endDate));
    await row.locator('[title="View Lease"]').click();
    await waitForPage(page);
    await expect(
      page.locator(".card", { hasText: /lease start/i }).locator(".card__value")
    ).toHaveText(formatShortDate(startDate));
    await expect(
      page.locator(".card", { hasText: /lease end/i }).locator(".card__value")
    ).toHaveText(formatShortDate(endDate));
  });
});

test("record a manual payment and see Collected go up", async ({ page }) => {
  await page.goto(`/payments/${T.cuid}`);
  await waitForPage(page);
  const collected = page.locator(".card.card--success .card__value").first();
  await expect(collected).toBeVisible();
  const collectedBefore = await collected.innerText();

  await page
    .locator(".settings-sidebar .nav-item", { hasText: "Record Payment" })
    .click();
  await chooseOption(page, "entryMode", "Property");
  await chooseOption(page, "propertyId", SEEDED.propertyName);
  await chooseOption(page, "unitId", "101");
  await page.locator("#tenantUid").fill(SEEDED.tenantUid);
  await pickDate(page, "paidAt", new Date());
  await page.locator("#baseAmount").fill("150");
  await page
    .locator('button[type="submit"]', { hasText: "Record Manual Payment" })
    .click();

  await expectNotification(page, "Payment Recorded");
  await expect(collected).not.toHaveText(collectedBefore, { timeout: 15_000 });
});

test("approve a tenant's proof of payment", async ({ page }) => {
  await page.goto(`/payments/${T.cuid}`);
  await waitForPage(page);

  // The table groups rows by property, so open the seeded charge awaiting review directly
  await expect(
    page.locator("button.filter-chip", { hasText: "Pending Review" })
  ).toBeVisible();
  const pytuid = await findPayment(
    page.request,
    (payment) => !!payment.managerReviewRequired
  );
  await page.goto(`/payments/${T.cuid}/${pytuid}`);
  await waitForPage(page);

  await page.getByRole("button", { name: "Review proof" }).click();
  await page.getByRole("button", { name: "Approve payment" }).click();

  await expectNotification(page, "Payment Confirmed");
  await expect(
    page.locator(".status", { hasText: /^paid$/i }).first()
  ).toBeVisible();
});

test("staff edit waits for approval, then the manager approves it", async ({
  page,
  browser,
}) => {
  // The seeded operations staff member is assigned to Maple Court
  const newName = `${SEEDED.propertyName} ${uniqueSuffix()}`;
  const pid = await findPropertyPid(page.request, SEEDED.propertyName);

  const staffContext = await browser.newContext();
  const staffPage = await staffContext.newPage();
  await hideProductTours(staffPage);
  await loginThroughUi(staffPage, {
    email: SEEDED.staffEmail,
    password: process.env.E2E_USER_PASSWORD ?? "Password",
  });
  await staffPage.goto(`/properties/${T.cuid}/${pid}/edit`);
  await waitForPage(staffPage);
  await staffPage.locator("input#name").fill(newName);
  // The page redirects right after saving, so check the API's answer rather than the toast
  const saved = staffPage.waitForResponse(
    (response) =>
      response.url().includes(`/properties/${T.cuid}/${pid}`) &&
      response.request().method() === "PATCH"
  );
  await staffPage
    .locator('button[type="submit"]', { hasText: "Update" })
    .click();
  const response = await saved;
  expect(response.ok(), await response.text()).toBeTruthy();
  expect((await response.json()).data.heldForApproval).toContain("name");
  await staffContext.close();

  // The name only changes once a manager approves it
  await page.goto(`/properties/${T.cuid}/${pid}/edit`);
  await waitForPage(page);
  await expect(page.locator("input#name")).not.toHaveValue(newName);
  await expect(
    page.getByText("This property has pending changes awaiting approval")
  ).toBeVisible();
  await page.getByRole("button", { name: "View Changes" }).click();
  await page.getByRole("button", { name: "Approve Changes" }).click();

  await expect(page.locator(".ant-message")).toContainText(
    "Property approved successfully",
    { timeout: 15_000 }
  );
  await page.reload();
  await waitForPage(page);
  await expect(page.locator("input#name")).toHaveValue(newName);
});
