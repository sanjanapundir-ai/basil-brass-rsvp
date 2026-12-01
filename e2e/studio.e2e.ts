import { expect, test } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

const OWNER = { email: 'owner@e2e.example', password: 'e2e-setup-password' };

async function signIn(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.getByLabel('Work email').fill(OWNER.email);
  await page.getByLabel('Password').fill(OWNER.password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL('/');
}

test('pages need a signed-in host', async ({ page, request }) => {
  await page.goto('/events');
  await expect(page).toHaveURL(/\/login\?next=%2Fevents/);
  expect((await request.get('/api/insights', { headers: { 'Sec-Fetch-Site': 'same-origin' } })).status()).toBe(401);
});

test('first sign-in creates the owner and opens the overview', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('first event');
});

test('host creates an event in the wizard and a guest answers by link', async ({ page, browser }) => {
  await signIn(page);
  await page.goto('/events/new');
  await page.getByLabel('Event name').fill('E2E Gala');
  await page.getByLabel('Venue', { exact: true }).fill('The Test Hall');
  await page.getByLabel('Venue capacity').fill('10');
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
