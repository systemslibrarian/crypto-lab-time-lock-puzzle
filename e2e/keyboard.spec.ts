import { expect, test } from '@playwright/test';

test('keyboard actions reach the current output and preserve the message', async ({ page }) => {
  const message = '\uFEFFLibrary café 🗝️';
  await page.goto('./');
  await page.locator('#tab-create').press('Enter');
  await page.locator('#modbits').selectOption('256');
  await page.locator('#difficulty').selectOption('custom');
  await page.locator('#customT').fill('17');
  await page.locator('#secret').fill(message);
  await page.locator('#createBtn').press('Enter');
  await expect(page.locator('#createOutHeading')).toBeFocused();
  // Each scrollable parameter and its individual Copy button is in the tab order.
  for (let i = 0; i < 11; i++) {
    await page.keyboard.press('Tab');
    if (await page.locator('#copyJsonBtn').evaluate(button => document.activeElement === button)) break;
  }
  await expect(page.locator('#copyJsonBtn')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#goSolveBtn')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#tab-solve')).toBeFocused();

  const reveal = page.locator('#reveal');
  for (const trigger of ['#solveBtn', '#trapdoorBtn']) {
    await page.locator(trigger).press('Enter');
    await expect(reveal).toBeFocused();
    expect((await reveal.textContent())?.split('\n\n').at(-1)).toBe(message);
  }

  const puzzle = JSON.parse(await page.locator('#puzzleJson').inputValue());
  await page.locator('#puzzleJson').fill(JSON.stringify({ ...puzzle, t: 0 }));
  await expect(reveal).toBeHidden();
  await expect(page.locator('#solveBtn')).toBeDisabled();
  await page.locator('#loadJsonBtn').press('Enter');
  await expect(page.locator('#trapdoorBtn')).toBeDisabled();
});
