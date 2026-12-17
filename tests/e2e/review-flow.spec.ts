import { test, expect } from '@playwright/test';

/**
 * Live account flow. Runs only when a test account is supplied:
 *
 *   TEST_EMAIL=... TEST_PASSWORD=... npm run test:e2e
 *
 * Read-only by design: it never approves, rejects, generates, uploads, or
 * deletes anything against the real project.
 */
const email = process.env.TEST_EMAIL;
const password = process.env.TEST_PASSWORD;
const hasCredentials = Boolean(email && password);

test.describe('Signed-in workspace', () => {
  test.skip(!hasCredentials, 'Set TEST_EMAIL and TEST_PASSWORD to run the live flow.');

  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', email!);
    await page.fill('#password', password!);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible({ timeout: 30_000 });
  });

  test('dashboard lists documents and the retrieval search', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Your RFPs' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /search your documents/i })).toBeVisible();
    await expect(page.getByLabel('Search query')).toBeVisible();
  });

  test('review screen supports rail navigation and keyboard triage', async ({ page }) => {
    const reviewLink = page.getByRole('link', { name: /review and draft/i }).first();
    test.skip((await reviewLink.count()) === 0, 'No processed document on this account.');

    await reviewLink.click();
    await expect(page).toHaveURL(/\/review/);

    const rail = page.locator('nav[aria-label="Questions"]');
    const noQuestions = page.getByRole('heading', { name: /no questions detected/i });
    await expect(rail.or(noQuestions)).toBeVisible({ timeout: 30_000 });
    test.skip(await noQuestions.isVisible(), 'Document has no extracted questions.');

    const rows = rail.getByRole('button');
    await expect(rows.first()).toBeVisible();
    const currentIndex = async () => {
      const count = await rows.count();
      for (let i = 0; i < count; i += 1) {
        if ((await rows.nth(i).getAttribute('aria-current')) === 'true') return i;
      }
      return -1;
    };

    // A question is selected automatically; j/k move the selection.
    const start = await currentIndex();
    expect(start).toBeGreaterThanOrEqual(0);
    if (start < (await rows.count()) - 1) {
      await page.keyboard.press('j');
      await expect.poll(currentIndex).toBe(start + 1);
    }
    await page.keyboard.press('k');
    await expect.poll(currentIndex).toBe(start);

    // Edit mode opens on the selected answer and closes on Escape.
    const editButton = page.getByRole('button', { name: /^Edit$/ });
    if (await editButton.count()) {
      await editButton.click();
      await expect(page.getByLabel('Edit proposed response')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByLabel('Edit proposed response')).toBeHidden();
    }
  });

  test('profile and upload pages render for a signed-in user', async ({ page }) => {
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: /your profile/i })).toBeVisible();
    await expect(page.getByLabel('Username')).toHaveJSProperty('readOnly', true);

    await page.goto('/dashboard/rfp/new');
    await expect(page.getByRole('heading', { name: /upload a questionnaire/i })).toBeVisible();
    await expect(page.getByText(/10 MB maximum/i)).toBeVisible();
  });
});
