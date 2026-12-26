// Optional browser regression. Start the local site, then run with Playwright and Chrome:
// NODE_PATH=.local/node_modules node tests/course_entry.cjs [port]
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const site = 'http://127.0.0.1:' + Number(process.argv[2] || 8001) + '/';

async function sidebar(page, view) {
  await page.hover('#sidebarToggle');
  await page.click('[data-course-view="' + view + '"]');
  await page.mouse.move(page.viewportSize().width - 10, 100);
  await page.keyboard.press('Escape');
}

async function catalog(page) {
  await page.goto(site);
  await page.click('[data-page="courses"]');
  const cards = page.locator('.course-series');
  const counts = [12, 20, 20, 20];
  assert.deepEqual(await cards.locator('header>span:last-child').allTextContents(), counts.map(n => n + ' 节课'));
  const expected = ['AI入门与应用', '机器学习入门', '神经网络与生成', '强化学习与智能决策'];
  assert.deepEqual(await cards.locator('h2').allTextContents(), expected);
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(await noOverflow());
  const views = ['intro', 'machine', 'neural', 'decision'];
  for (const i of [2, 0, 1, 3]) {
    const card = cards.nth(i);
    const title = await card.locator('h3').innerText();
    await card.locator('[data-action="series-start"]').click();
    await page.waitForSelector('#coursesPage .course-lesson-top h1');
    assert.equal(await page.innerText('#coursesPage h1'), title);
    assert.equal(await page.getAttribute('#coursesSecondaryNav .active','data-course-view'), views[i]);
    await sidebar(page, 'overview');
    await card.locator('[data-action="series-list"]').click();
    assert.equal(await page.innerText('#coursesPage h1'), expected[i]);
    assert.equal(await page.locator('.course-outline-card, .ml-outline article').count(), counts[i]);
    assert.ok(await noOverflow());
    await sidebar(page, 'overview');
  }
  await page.click('[data-page="experience"]');
  assert.ok(await page.isVisible('#surfWorkspace'));
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const viewport of [{width: 1366, height: 768}, {width: 767, height: 886}]) {
      const page = await browser.newPage({viewport});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.setDefaultTimeout(8000);
      await catalog(page);
      assert.deepEqual(errors, []);
      console.log(viewport.width, 'OK: four series, 72 entries, recommended lessons, sidebar, surf');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
