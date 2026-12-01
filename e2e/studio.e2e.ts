import { expect, test } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

test('the studio opens without signing in', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Every seat');
  await expect(page.getByLabel('Work email')).toHaveCount(0);
  await page.getByRole('link', { name: /Today’s overview/ }).click();
  await expect(page).toHaveURL('/overview');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('first event');
  expect((await request.get('/api/insights')).status()).toBe(200);
});

test('host creates an event in the wizard and a guest answers by link', async ({ page, browser }) => {
  await page.goto('/events/new');
  await page.getByLabel('Event name').fill('E2E Gala');
  await page.getByLabel('Venue', { exact: true }).fill('The Test Hall');
  await page.getByLabel('Venue capacity').fill('10');
  await page.getByLabel('Host email').fill('host@e2e.example');
  await page.getByRole('button', { name: 'Continue to guests' }).click();
  await page.getByLabel('Guests, one per line').fill('Asha Rao, asha@example.com, VIP\nBen Das, ben@example.com');
  await page.getByRole('button', { name: /Review 2 guests/ }).click();
  await page.getByRole('button', { name: /Send 2 invitations/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('E2E Gala');

  // Open Asha's drawer and take her personal link.
  await page.getByRole('button', { name: /Asha Rao/ }).click();
  const link = await page.getByLabel('RSVP link').inputValue();
  expect(link).toMatch(/\/r\/EV-01\/G001\/[0-9a-f]{32}$/);

  // The guest, in a separate browser with no session, accepts with one guest and a diet.
  const guest = await (await browser.newContext()).newPage();
  await guest.goto(link);
  await expect(guest.getByRole('heading', { level: 1 })).toHaveText('E2E Gala');
  await guest.getByText('Joyfully accept').click();
  await guest.getByRole('button', { name: 'One more guest' }).click();
  await guest.getByText('Jain', { exact: true }).click();
  await guest.getByRole('button', { name: 'Send my answer' }).click();
  await expect(guest.getByText('Wonderful, Asha.')).toBeVisible();

  // The host sees it.
  await page.reload();
  const row = page.getByRole('row', { name: /Asha Rao/ });
  await expect(row).toContainText('Attending');
  await expect(row).toContainText('jain');
});

test('a forged RSVP link is refused', async ({ page }) => {
  await page.goto('/r/EV-01/G001/00000000000000000000000000000000');
  await expect(page.getByText('This link isn’t working')).toBeVisible();
});
