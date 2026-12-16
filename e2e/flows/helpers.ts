import { APIRequestContext, Page, expect } from "@playwright/test";
import { T } from "../qa/helpers";

export const API_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5001";
export const API = `${API_URL}/api/v1`;

export const SEEDED = {
  propertyName: "Maple Court",
  tenantName: "Liam Chen",
  tenantUid: "E2ETENANT001",
  // Operations staff assigned to Maple Court
  staffEmail: "e2e.staff@example.com",
  // Seeded without a lease, so the create-lease form can pick them
  newTenantName: "Ava Patel",
  paymentInstructions: "E-transfer to rent@example.com",
};

/** Opens a custom Select (src/components/FormElements/Select.tsx) and picks the option containing `text`. */
export async function chooseOption(
  page: Page,
  id: string,
  text: string
): Promise<void> {
  await page.locator(`button#${id}.select-trigger`).click();
  await page
    .locator(".select-options [role='option']", { hasText: text })
    .first()
    .click();
}

/** Picks a day in the custom DatePicker, paging forward month by month until it is shown. */
export async function pickDate(
  page: Page,
  id: string,
  date: Date
): Promise<void> {
  await page.locator(`#${id} .date-picker__trigger`).click();
  const label = date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const cell = page.locator(`.date-picker-panel button[aria-label="${label}"]`);
  for (let i = 0; i < 24 && !(await cell.isVisible()); i++) {
    await page.locator(".date-picker-panel button[aria-label='Next']").click();
  }
  await cell.click();
}

/** Opens a section of an AccordionContainer form by its sidebar label. */
export async function openSection(page: Page, label: string): Promise<void> {
  await page.locator(".accordion-nav-item", { hasText: label }).first().click();
}

export async function expectNotification(
  page: Page,
  text: string
): Promise<void> {
  await expect(page.locator(".ant-notification-notice")).toContainText(text, {
    timeout: 15_000,
  });
}

/** "Jan 5, 2027" — the format lease pages use (dateFormatter MMM d, yyyy). */
export function formatShortDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Short random suffix so data created by a retried test never collides. */
export function uniqueSuffix(): string {
  return Math.random().toString(36).slice(2, 7).toUpperCase();
}

/** The pid of a property by name, read with the caller's session cookies. */
export async function findPropertyPid(
  request: APIRequestContext,
  name: string
): Promise<string> {
  const response = await request.get(`${API}/properties/${T.cuid}`);
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  const property = body.data.items.find((item: { name: string }) =>
    item.name.startsWith(name)
  );
  expect(property, `property "${name}" not found`).toBeTruthy();
  return property.pid;
}

interface PaymentSummary {
  pytuid: string;
  status: string;
  managerReviewRequired?: boolean;
}

/** The first payment, visible to the caller's session, that matches `predicate`. */
export async function findPayment(
  request: APIRequestContext,
  predicate: (payment: PaymentSummary) => boolean
): Promise<string> {
  const response = await request.get(
    `${API}/payments/${T.cuid}?page=1&limit=50`
  );
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  const items: PaymentSummary[] =
    body.data.items ?? body.data.payments ?? body.data;
  const payment = items.find(predicate);
  expect(payment, "no matching payment").toBeTruthy();
  return payment!.pytuid;
}
