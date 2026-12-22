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
  const firstBox = page
    .getByRole("article")
    .filter({ hasText: "Apfel & Käsewürfel" });
  await expect(firstBox).toContainText("Apfel · Gouda · Weizenvollkornbrot");
  await page.getByRole("button", { name: "4 Fächer", exact: true }).click();
  await expect(firstBox).toHaveCount(0);
  await page
    .getByRole("article")
    .filter({ hasText: "Birne & Paprika" })
    .getByRole("button", { name: "Anpassen", exact: true })
    .click();
  await expect(page.getByLabel("Anzahl der Fächer")).toHaveValue("4");
  await expect(
    page.getByRole("list", { name: "Vorgeschlagene Füllungen" }),
  ).toContainText("Paprika");
  await page.getByRole("button", { name: "Fächerplaner", exact: true }).click();
  const result = page.getByRole("list", { name: "Vorgeschlagene Füllungen" });
  await expect(result).toContainText("Apfel");
  await page.getByRole("button", { name: "Vorschläge suchen" }).click();
  await expect(result).toContainText("Birne");
  await page.getByText("Fächer anpassen", { exact: true }).click();
  await expect(
    page
      .getByRole("group", { name: "Fach 1", exact: true })
      .getByLabel("Füllung"),
  ).toHaveValue("Birne");
  await page.getByLabel("Anzahl der Fächer").selectOption("4");
  const fourth = page.getByRole("group", { name: "Fach 4", exact: true });
  await fourth.getByLabel("Kategorie").selectOption("Gemüse");
  await fourth.getByLabel("Füllung").selectOption("Kohlrabi");
  await page.getByRole("button", { name: "Als Brotdose übernehmen" }).click();
  await expect(
    page.getByRole("dialog").getByText("Fach 4 · Gemüse", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Tagebuch", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("combobox", {
      name: "Fach 4 · Gemüse · Kohlrabi",
      exact: true,
    }),
  ).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Löschen", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "4-Fächer-Dose" }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Ideen", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Rezepte", exact: true }).click();
  await page.getByRole("button", { name: /Apfel-Käse-Stulle/ }).click();
  await page.getByRole("button", { name: "Brotdose packen" }).click();
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Heute", exact: true })
    .first()
    .click();
  await page.setViewportSize({ width: 390, height: 900 });
  await page
    .getByRole("button", { name: "Foto aufnehmen", exact: true })
    .click();
  const camera = page.getByRole("dialog", { name: "Foto aufnehmen" });
  const shutter = camera.getByRole("button", { name: "Auslösen" });
  await expect(shutter).toBeEnabled({ timeout: 15000 });
  const stream = await camera
    .locator("video")
    .evaluateHandle(
      (video) => (video as HTMLVideoElement).srcObject as MediaStream,
    );
  await shutter.click();
  const photo = camera.getByRole("img", { name: "Aktuelles Bild" });
  await expect(photo).toBeVisible();
  await expect
    .poll(() => stream.evaluate((s) => s.getTracks().map((t) => t.readyState)))
    .toEqual(["ended"]);
  const photoUrl = await photo.getAttribute("src");
  await camera.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(camera).toHaveCount(0);
  await expect(
    page.getByRole("img", { name: "Brotdose", exact: true }),
  ).toHaveAttribute("src", photoUrl!);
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
  await page
    .getByRole("button", { name: "Administration", exact: true })
    .click();
  const email = page.getByLabel("E-Mail des neuen Benutzers");
  const password = page.getByLabel("Startpasswort");
  await expect(email).toHaveValue("");
  await expect(password).toHaveValue("");
  await expect(email).toHaveAttribute("autocomplete", "off");
  await expect(password).toHaveAttribute("autocomplete", "new-password");
  await email.fill("eltern@example.invalid");
  await password.fill("synthetische-familie-123");
  await page.getByRole("button", { name: "Formular leeren" }).click();
  await expect(email).toHaveValue("");
  await expect(password).toHaveValue("");
  await page.getByLabel("Anzeigename").fill("Testmitglied");
  await email.fill("mitglied@example.invalid");
  await password.fill("synthetisches-mitglied-123");
  await page
    .getByRole("button", { name: "Benutzer anlegen", exact: true })
    .click();
  await expect(page.getByText("Testmitglied · Familienmitglied")).toBeVisible();
  await expect(email).toHaveValue("");
  await expect(password).toHaveValue("");
  await page
    .getByRole("button", { name: "Einstellungen", exact: true })
    .click();
  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page.getByRole("button", { name: "Anmelden" })).toBeVisible();
});
