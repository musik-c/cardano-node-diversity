import { expect, test } from '@playwright/test';

for (const path of ['./', 'clients/', 'operator-guide/', 'app-backends/', 'conformance/', 'methodology/']) {
  test(`${path} loads without page errors or horizontal overflow`, async ({ page, baseURL }) => {
    const errors = [];
    const badResponses = [];
    const origin = new URL(baseURL).origin;
    page.on('response', response => {
      if (new URL(response.url()).origin === origin && response.status() >= 400) badResponses.push(response.url());
    });
    page.on('pageerror', error => errors.push(error.message));
    expect((await page.goto(path)).ok()).toBeTruthy();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('navigation', { name: 'Site navigation' })).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    expect(errors).toEqual([]);
    expect(badResponses).toEqual([]);
    const localTargets = await page.locator('a[href], link[href], script[src]').evaluateAll(nodes =>
      [...new Set(nodes.map(node => node.href || node.src).filter(url => url && new URL(url).origin === location.origin)
        .map(url => { const target = new URL(url); target.hash = ''; return target.href; }))]);
    for (const target of localTargets) {
      expect(target.startsWith(baseURL)).toBeTruthy();
      expect((await page.request.get(target)).ok(), target).toBeTruthy();
    }
  });
}

test('Methodology notes align with the banner and footer', async ({ page }) => {
  await page.goto('methodology/#mithril-bootstrap');
  const lefts = await page.evaluate(() =>
    ['.why-banner', '#mithril-bootstrap', '.method-detail-link', 'footer']
      .map(selector => document.querySelector(selector).getBoundingClientRect().left));
  expect(lefts[0]).toBeGreaterThan(0);
  for (const left of lefts) expect(left).toBeCloseTo(lefts[0]);
});

test('switching networks renders the correct snapshot and URL', async ({ page }) => {
  await page.goto('./');
  const select = page.locator('#producer-network');
  await expect(select).toBeVisible();
  await select.selectOption('preview');
  await expect(page).toHaveURL(/network=preview#producer-signals$/);
  await expect(page.locator('#producer-network-panels .label')).toHaveText(/PREVIEW TESTNET.*COMPLETE EPOCH/i);
});

test('conformance renders a dated report and hides stale scores', async ({ page }) => {
  await page.goto('conformance/');
  await expect(page.locator('#snapshot')).toContainText('Source build:');
  await expect(page.locator('#rows tr').first()).toBeVisible();
  const stale = page.locator('#rows tr').filter({ hasText: 'Outdated in source' });
  for (const row of await stale.all()) await expect(row.locator('.count')).toBeEmpty();
});

test('the phone can scroll the app backend table with its top control', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('phone'), 'The table only needs this control when it overflows.');
  await page.goto('app-backends/');
  const scrollbar = page.locator('.app-scrollbar-top');
  await expect(scrollbar).toBeVisible();
  await scrollbar.evaluate(node => { node.scrollLeft = 120; });
  await expect.poll(() => page.locator('.app-guide .tablebox').evaluate(node => node.scrollLeft)).toBe(120);
});

test('legacy deep link keeps the query and hash under either base URL', async ({ page, baseURL }) => {
  await page.goto('./?network=preview#mithril');
  await expect(page).toHaveURL(new URL('operator-guide/?network=preview#mithril', baseURL).href);
  await expect(page.locator('#mithril')).toBeVisible();
});

test('home tabs and release evidence load under either base URL', async ({ page, baseURL }) => {
  await page.goto('./#get-started');
  await expect(page.locator('nav a[aria-current="page"]')).toHaveAttribute('href', './#get-started');
  const evidence = page.waitForResponse(response =>
    response.url() === new URL('data/release-freshness.json', baseURL).href);
  await page.goto('operator-guide/');
  expect((await evidence).ok()).toBeTruthy();
});
