import { test, expect } from "@playwright/test";
test("Familienablauf ohne KI auf fünf Bildschirmbreiten", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Einrichtungstoken").fill("synthetischer-testtoken");
  await page.getByLabel("Anzeigename").fill("Testeltern");
  await page.getByLabel("E-Mail").fill("eltern@example.invalid");
  await page
    .getByLabel("Passwort", { exact: true })
    .fill("synthetische-familie-123");
  await page
    .getByRole("button", { name: "Administratorkonto anlegen" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Hallo, Testeltern" }),
  ).toBeVisible();
  await expect(page.getByText("Bitte warten …", { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Familie", exact: true }).click();
  await page.getByRole("button", { name: "Kinderprofil anlegen" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Fuchs");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Ideen", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: /Apfel-Käse-Stulle/ }).click();
  await page.getByRole("button", { name: "Brotdose packen" }).click();
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Heute", exact: true })
    .first()
    .click();
  for (const width of [360, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      page.getByRole("heading", { name: "Apfel-Käse-Stulle" }).first(),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page
      .getByRole("button", { name: "Woche", exact: true })
      .filter({ visible: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Woche planen", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Heute", exact: true })
      .filter({ visible: true })
      .click();
  }
  await page
    .getByRole("button", { name: "Woche", exact: true })
    .filter({ visible: true })
    .click();
  await page.getByRole("button", { name: "Woche planen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Zutaten bearbeiten" }),
  ).toHaveCount(5);
  await page.getByRole("button", { name: "Einkaufsliste erstellen" }).click();
  await expect(
    page.getByRole("heading", { name: "Einkaufsliste" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Einstellungen", exact: true })
    .click();
  await expect(page.getByText("KI serverseitig deaktiviert.")).toBeVisible();
  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page.getByRole("button", { name: "Anmelden" })).toBeVisible();
});
