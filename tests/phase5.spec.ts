import { expect, test, type Page } from '@playwright/test';

/**
 * Phase 5 developer-tools expansion QA: cron, JSON → YAML, JSON Schema, JSON diff,
 * JSONPath, number bases, HTTP status codes and colour contrast — real interactions
 * against the built static export. Service workers are blocked for isolation.
 */
test.use({ serviceWorkers: 'block' });

async function openTool(page: Page, slug: string): Promise<void> {
  await page.goto(`/tools/developer/${slug}/`);
  await page.locator('.tool-panel[aria-busy="true"]').waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
  await expect(page.locator('.tool-panel[aria-busy="true"]')).toHaveCount(0);
  await page.waitForTimeout(300);
}

test.describe('Phase 5 — developer tools expansion', () => {
  test('Cron Expression Generator builds, describes, validates and lists next runs', async ({ page }) => {
    await openTool(page, 'cron-expression-generator');
    const panel = page.locator('.tool-panel');
    const expr = page.locator('#cron-expr');

    await expect(expr).toHaveValue('*/15 * * * *');
    await expect(panel).toContainText('Every 15 minutes, every day');
    // Next-run rows are computed after mount (avoiding an SSR hydration mismatch).
    await expect(panel).toContainText('Next 8 run times');
    await expect.poll(async () => panel.innerText(), { timeout: 10_000 }).not.toContain('Calculating the next run times');

    await expr.fill('* * * * *');
    await expect(panel).toContainText('Every minute');

    await page.getByRole('button', { name: 'Weekdays at 9:00' }).click();
    await expect(expr).toHaveValue('0 9 * * 1-5');
    await expect(panel).toContainText(/weekday/i);

    // Impossible calendar date → never runs, no hang.
    await expr.fill('0 0 31 2 *');
    await expect(panel).toContainText('Never runs', { timeout: 10_000 });

    // Invalid field → clear error note.
    await expr.fill('61 * * * *');
    await expect(panel.locator('[role="alert"]').first()).toContainText(/minute/i);

    // Six-field (seconds) expressions are rejected with guidance.
    await expr.fill('0 */15 * * * *');
    await expect(panel.locator('[role="alert"]').first()).toContainText(/5|five|seconds/i);
  });

  test('JSON to YAML Converter converts live, sorts keys and reports JSON errors', async ({ page }) => {
    await openTool(page, 'json-to-yaml');
    const panel = page.locator('.tool-panel');
    const input = page.locator('#jy-input');

    await expect(panel).toContainText('YAML output');
    await input.fill('{"b":2,"a":1,"list":[true,null,"x"]}');
    await expect.poll(async () => panel.innerText()).toContain('b: 2');
    await expect.poll(async () => panel.innerText()).toContain('a: 1');
    await expect.poll(async () => panel.innerText()).toContain('- true');

    // Sort keys A–Z changes the key order.
    await page.getByLabel('Sort keys A–Z').check();
    await expect.poll(async () => panel.innerText()).toMatch(/a: 1\s*\n?\s*b: 2/);

    // Quote all strings wraps string values in double quotes.
    await page.getByLabel('Quote all strings').check();
    await expect.poll(async () => panel.innerText()).toContain('"x"');
    await page.getByLabel('Quote all strings').uncheck();

    // Invalid JSON → friendly error with line/column, no stale YAML shown as valid.
    await input.fill('{"a": 1,}');
    await expect(panel.locator('[role="alert"]').first()).toBeVisible();

    // Empty input shows the guard state, not an error.
    await input.fill('');
    await expect(panel.locator('[role="alert"]')).toHaveCount(0);

    // Root primitives work too.
    await input.fill('42');
    await expect.poll(async () => panel.innerText()).toContain('42');
  });

  test('JSON Schema Generator infers types, formats, drafts and options', async ({ page }) => {
    await openTool(page, 'json-schema-generator');
    const panel = page.locator('.tool-panel');
    const input = page.locator('#jsg-input');

    await expect(panel).toContainText('https://json-schema.org/draft/2020-12/schema');
    await input.fill(JSON.stringify({ name: 'Ada', email: 'ada@example.com', age: 36, tags: ['a', 'b'] }));
    await expect.poll(async () => panel.innerText()).toContain('"format": "email"');
    await expect.poll(async () => panel.innerText()).toContain('"type": "integer"');
    await expect.poll(async () => panel.innerText()).toContain('"required"');
    await expect.poll(async () => panel.innerText()).toContain('"tags"');

    // Turning off "All properties required" removes required arrays.
    await page.getByLabel('All properties required').uncheck();
    await expect.poll(async () => panel.innerText()).not.toContain('"required"');
    await page.getByLabel('All properties required').check();

    // additionalProperties: false option closes objects.
    await page.getByLabel('"additionalProperties": false').check();
    await expect.poll(async () => panel.innerText()).toContain('"additionalProperties": false');

    // Draft 7 switches the $schema URL.
    await page.locator('#jsg-draft').selectOption('draft-07');
    await expect.poll(async () => panel.innerText()).toContain('http://json-schema.org/draft-07/schema#');

    // Invalid JSON shows a friendly error.
    await input.fill('{"name": }');
    await expect(panel.locator('[role="alert"]').first()).toBeVisible();
  });

  test('JSON Diff Checker compares semantically, ignores key order, handles arrays and errors', async ({ page }) => {
    await openTool(page, 'json-diff');
    const panel = page.locator('.tool-panel');
    const original = page.locator('#jd-original');
    const updated = page.locator('#jd-updated');

    // Prefilled sample: 7 changes, 4 changed.
    await expect(panel.locator('[data-stat="Total changes"]')).toContainText('7');
    await expect(panel.locator('[data-stat="Changed"]')).toContainText('4');
    await expect(panel.locator('[data-stat="Added"]')).toContainText('2');
    await expect(panel.locator('[data-stat="Removed"]')).toContainText('1');

    await original.fill('{"a":1,"b":2,"list":[1,2,3]}');
    await updated.fill('{"b":3,"a":1,"list":[3,2,1],"c":true}');
    // b changed, c added, and list[0] / list[2] changed (arrays compared by index by default).
    await expect(panel.locator('[data-stat="Changed"]')).toContainText('3');
    await expect(panel.locator('[data-stat="Added"]')).toContainText('1');
    await expect(panel.locator('[data-stat="Removed"]')).toContainText('0');
    await expect(panel.locator('[data-stat="Total changes"]')).toContainText('4');
    await expect(panel).toContainText('$.b');
    await expect(panel).toContainText('$.c');
    await expect(panel).toContainText('$.list[0]');

    // Ignore array order: arrays match as multisets, so only b changed + c added remain.
    await page.getByLabel('Ignore array order').check();
    await expect(panel.locator('[data-stat="Total changes"]')).toContainText('2');

    // Identical documents (key order irrelevant) → success state.
    await updated.fill('{"list":[1,2,3],"b":2,"a":1}');
    await expect(panel).toContainText('No differences found');

    // Invalid JSON on one side shows that side's error.
    await original.fill('{"a":1,}');
    await expect(panel.locator('[role="alert"]').first()).toBeVisible();
  });

  test('JSONPath Tester evaluates common queries and reports syntax/JSON errors', async ({ page }) => {
    await openTool(page, 'jsonpath-tester');
    const panel = page.locator('.tool-panel');
    const query = page.locator('#jp-query');

    // Default query returns the four book authors.
    await expect(panel.locator('[data-stat="Matches"]')).toContainText('4');
    await expect(panel).toContainText('Nigel Rees');
    await expect(panel).toContainText('J. R. R. Tolkien');

    await query.fill('$..book[?(@.price < 10)].title');
    await expect(panel.locator('[data-stat="Matches"]')).toContainText('2');
    await expect(panel).toContainText('Sayings of the Century');
    await expect(panel).toContainText('Moby Dick');

    await query.fill('$..price');
    await expect(panel.locator('[data-stat="Matches"]')).toContainText('5');

    await query.fill('$.store.book[-1].title');
    await expect(panel.locator('[data-stat="Matches"]')).toContainText('1');

    // Invalid JSONPath → positioned error note.
    await query.fill('$.[');
    await expect(panel.locator('[role="alert"]').first()).toBeVisible();
    await query.fill('$.store.book[*].author');
    await expect(panel.locator('[data-stat="Matches"]')).toContainText('4');

    // Invalid JSON → error note and no matches.
    await page.locator('#jp-json').fill('{ not json');
    await expect(panel.locator('[role="alert"]').first()).toBeVisible();
  });

  test('Number Base Converter handles prefixes, bases 2–36, negatives and errors', async ({ page }) => {
    await openTool(page, 'number-base-converter');
    const panel = page.locator('.tool-panel');
    const input = page.locator('#nbc-input');

    await expect(input).toHaveValue('1,048,576');
    await expect(panel).toContainText('1 0000 0000 0000 0000 0000');

    await input.fill('FF');
    await page.locator('#nbc-from-base').selectOption('16');
    await page.locator('#nbc-to-base').selectOption('10');
    await expect.poll(async () => panel.innerText()).toContain('255');

    // Prefix detection overrides the selected From base (0x → 16).
    await input.fill('0xFF');
    await page.locator('#nbc-from-base').selectOption('10');
    await page.locator('#nbc-to-base').selectOption('2');
    await expect.poll(async () => panel.innerText()).toContain('1111 1111');

    // Negative numbers keep their sign.
    await input.fill('-255');
    await expect.poll(async () => panel.innerText()).toContain('-1111 1111');

    // Invalid digit for the base shows an error note.
    await page.getByLabel('Auto-detect 0x / 0b / 0o prefix').uncheck();
    await input.fill('102');
    await page.locator('#nbc-from-base').selectOption('2');
    await expect(panel.locator('[role="alert"]').first()).toBeVisible();
  });

  test('HTTP Status Code Lookup searches, filters by class, ranks exact codes and clears', async ({ page }) => {
    await openTool(page, 'http-status-codes');
    const panel = page.locator('.tool-panel');
    const search = page.locator('#http-status-query');
    const rows = panel.locator('tbody tr');

    await expect(rows).toHaveCount(62);

    await search.fill('teapot');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('418');

    // Exact code match is ranked first.
    await search.fill('404');
    await expect(rows.first()).toContainText('404');
    await expect(rows.first()).toContainText('Not Found');

    // Class filter (5xx) narrows to the 11 server errors.
    await search.fill('');
    await panel.getByRole('button', { name: /Server Error/ }).click();
    await expect(rows).toHaveCount(11);
    await expect(rows.first()).toContainText('500');

    // No matches → empty state with a working clear action.
    await search.fill('zzzz');
    await expect(panel).toContainText('No HTTP status codes match');
    await panel.getByRole('button', { name: 'Clear search' }).last().click();
    await expect(search).toHaveValue('');
    await expect(rows).toHaveCount(62);
  });

  test('Color Contrast Checker computes WCAG ratios, applies suggestions and swaps colours', async ({ page }) => {
    await openTool(page, 'color-contrast-checker');
    const panel = page.locator('.tool-panel');
    const text = page.locator('#cc-text');
    const bg = page.locator('#cc-bg');

    await expect(text).toHaveValue('#777777');
    await expect(bg).toHaveValue('#FFFFFF');
    await expect(panel).toContainText('4.48 : 1');
    const results = panel.getByLabel('WCAG 2.2 pass or fail results');
    await expect(results).toContainText('Fail');
    await expect(results).toContainText('Pass');

    // Black on white is the maximum 21:1 — everything passes.
    await text.fill('#000000');
    await expect(panel).toContainText('21.00 : 1');

    // Back to the failing default: only a darker suggestion is offered (#767676, 4.54:1).
    await text.fill('#777777');
    await expect(panel).toContainText('4.48 : 1');
    const applyDarker = panel.getByRole('button', { name: /^Apply darker suggestion/ });
    await expect(applyDarker).toBeVisible();
    await expect(panel.getByRole('button', { name: /^Apply lighter suggestion/ })).toHaveCount(0);
    await applyDarker.click();
    await expect(text).toHaveValue('#767676');
    await expect(panel).toContainText('4.54 : 1');

    // Swap colours.
    await panel.getByRole('button', { name: 'Swap colours' }).click();
    await expect(text).toHaveValue('#FFFFFF');
    await expect(bg).toHaveValue('#767676');

    // Invalid hex shows an error note.
    await text.fill('#xyz');
    await expect(panel.locator('[role="alert"]').first()).toBeVisible();
  });
});
