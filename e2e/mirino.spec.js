import { expect, test } from '@playwright/test';
import { useFakeApi } from './fakeApi.js';

test.beforeEach(async ({ page }) => {
  await useFakeApi(page);
});

test('the home opens on the viewfinder with the first family on the ring', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Ogni inquadratura racconta un’emozione.' })).toBeVisible();
  const ring = page.getByRole('navigation', { name: 'Ghiera delle inquadrature' });
  await expect(ring.getByRole('button', { name: 'Campo lungo' })).toBeAttached();
});

test('turning the ring changes the shot and the URL', async ({ page }) => {
  await page.goto('/shots/21');
  await expect(page.getByText('Inquadratura · 01/02')).toBeVisible();
  // The first visit of a session powers the camera on, and a key pressed meanwhile only skips that.
  await expect(page.getByTestId('mirino-boot')).toHaveCount(0);

  await page.keyboard.press('ArrowRight');

  await expect(page).toHaveURL(/\/shots\/22$/);
  await expect(page.getByText('Inquadratura · 02/02')).toBeVisible();
});

test('the contact sheet finds a shot in another family and opens it', async ({ page }) => {
  await page.goto('/shots/21');
  await expect(page.getByText('Inquadratura · 01/02')).toBeVisible();

  await page.getByRole('button', { name: 'Provini' }).click();
  const sheet = page.getByRole('dialog', { name: 'Provini · Inquadratura' });
  await sheet.getByRole('searchbox', { name: /Cerca/ }).fill('carr');
  await sheet.getByRole('button', { name: /Carrellata/ }).click();

  await expect(page).toHaveURL(/\/shots\/30$/);
  await expect(page.getByText('Movimento · 01/01')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a shot that does not exist leads to the 404 page', async ({ page }) => {
  await page.goto('/shots/999');

  await expect(page).toHaveURL(/\/404$/);
  await expect(page.getByText('404 · Fuori fuoco')).toBeVisible();
});
