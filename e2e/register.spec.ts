import { expect, test, type Page } from "@playwright/test";

// Runs in the draw suite's database: 19 approved sample teams (batches 1998-2005 onward) and registration open, as seeded by the config.

async function noOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

test("registration asks for one Batch from a dropdown, greys out batches already registered, and submits the batch's two years", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Submitted once, on desktop; the phone layout is checked in the second test.");

  await page.goto("/2026/register");
  const batch = page.locator('select[name="batch"]');
  await expect(batch).toBeVisible();
  await expect(page.getByText("Batch", { exact: true })).toBeVisible();
  // The two year boxes are gone; the dropdown starts on "Choose" and runs oldest first from 1986-1993.
  await expect(page.getByLabel("Admission year")).toHaveCount(0);
  await expect(page.getByLabel("Leaving year")).toHaveCount(0);
  await expect(batch.locator("option").first()).toHaveText("Choose");
  await expect(batch.locator("option").nth(1)).toHaveText("1986-1993");
  await expect(batch.locator("option")).toHaveCount(1 + 34 + 1, { timeout: 5000 }); // Choose, 1986-1993 to 2019-2026, Other
  await expect(batch.locator('option[value="2019-2026"]')).toHaveCount(1);
  await expect(batch.locator('option[value="2020-2027"]')).toHaveCount(0);
  await expect(batch.locator("option").last()).toHaveText("Other batch (type the years)");
  // A batch that already has a team is shown but cannot be picked.
  const taken = batch.locator('option[value="1998-2005"]');
  await expect(taken).toHaveJSProperty("disabled", true);
  await expect(taken).toHaveText("1998-2005 · already registered");
  await expect(batch.locator('option[value="1990-1997"]')).toHaveJSProperty("disabled", false);

  // Nothing chosen: the form says so.
  await page.getByRole("button", { name: "Submit registration" }).click();
  await expect(page.getByText("Choose the batch.")).toBeVisible();

  // A batch from the list: the fee box follows the leaving year (2021 or later does not pay).
  await batch.selectOption("2019-2026");
  await expect(page.getByText(/I agree to pay/)).toHaveCount(0);
  await batch.selectOption("1990-1997");
  await expect(page.getByText(/I agree to pay/)).toHaveCount(1);
  await page.locator('input[name="teamName"]').fill("Chikkamagaluru Chargers");
  await page.locator('input[name="captainName"]').fill("Test Captain");
  await page.locator('input[name="captainEmail"]').fill("batch-test@ncl.test");
  await page.locator('input[name="captainPhone"]').fill("9845012345");
  await page.getByRole("checkbox", { name: /publish the team name/ }).check();
  await page.getByRole("checkbox", { name: /I agree to pay/ }).check();
  await page.getByRole("button", { name: "Submit registration" }).click();
  await expect(page.getByText("Registration received.")).toBeVisible();

  // The saved team has that batch's two years, and its batch is now taken for the next team.
  await page.goto("/2026/register");
  await expect(page.locator('select[name="batch"]').locator('option[value="1990-1997"]')).toHaveJSProperty("disabled", true);
});

test("'Other batch' reveals the two year boxes, and the form fits a phone", async ({ page }, testInfo) => {
  await page.goto("/2026/register");
  const batch = page.locator('select[name="batch"]');
  await expect(batch).toBeVisible();
  await expect(page.getByLabel("Admission year")).toHaveCount(0);
  await batch.selectOption("other");
  await expect(page.getByLabel("Admission year")).toBeVisible();
  await expect(page.getByLabel("Leaving year")).toBeVisible();
  await page.getByRole("button", { name: "Submit registration" }).click();
  await expect(page.getByText("Enter the admission year.")).toBeVisible();
  await expect(page.getByText("Enter the leaving year.")).toBeVisible();
  await page.getByLabel("Admission year").fill("2010");
  await page.getByLabel("Leaving year").fill("2005");
  await page.getByRole("button", { name: "Submit registration" }).click();
  await expect(page.getByText("The leaving year cannot be earlier than the admission year.")).toBeVisible();
  // Going back to a listed batch hides the boxes again.
  await batch.selectOption("2004-2011");
  await expect(page.getByLabel("Admission year")).toHaveCount(0);
  await noOverflow(page);
  await page.screenshot({ path: `test-results/register-batch-${testInfo.project.name}.png`, fullPage: true });
});
