// Optional browser check. Start the local site and use Chrome with Playwright.
// npm install --prefix .local playwright
// NODE_PATH=.local/node_modules node tests/attention_draft.cjs [port]
'use strict';
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { chromium } = require('playwright');

const url = 'http://127.0.0.1:' + Number(process.argv[2] || 8001) + '/';
const key = 'shengshi.nn-attention.reflection';
const fields = ['question', 'application', 'reason'];
const answers = ['图书的查询向量为 (1, 1)', '两个分量为 0.9 和 0.8', '先遮挡，再计算权重。'];
const blank = ['', '', ''];
const readFields = (page, selector) => page.locator(selector).evaluateAll(nodes => nodes.map(n => n.value));
const readDraft = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);

async function enterLesson(page) {
  await page.click('[data-page="courses"]');
  await page.hover('#sidebarToggle');
  await page.click('[data-course-view="neural"]');
  // Move the pointer off the auto-expanding sidebar before navigating by keyboard.
  const {width, height} = page.viewportSize();
  await page.mouse.move(width - 10, height - 10);
  await page.keyboard.press('Escape');
  await page.locator('[data-nnn1-action="open-attention"]').press('Enter');
  await page.waitForSelector('#nna16KeepDraft');
}

async function fillAnswers(page) {
  for (const [i, field] of fields.entries()) await page.fill('#nna16Answer-' + field, answers[i]);
}

async function download(page, action) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.click(`[data-nna16-action="${action}"]`),
  ]);
  return readFile(await file.path(), 'utf8');
}

async function checkDraft(browser, viewport) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const keep = page.locator('#nna16KeepDraft');
  const save = page.locator('[data-nna16-action="reflection-save"]');
  const current = () => readFields(page, '[data-nna16-reflection]');
  await page.goto(url);
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({version: 0, answers: ['A', 'B', 'C']})), key);
  await enterLesson(page);
  assert.equal(await readDraft(page), null);
  assert.equal(await keep.isChecked(), false);
  assert.deepEqual(await current(), blank);
  await fillAnswers(page);
  await page.fill('#nna16Student-name', '测试姓名');
  await page.fill('#nna16Student-classroom', '测试班');
  await page.fill('#nna16Student-number', '测试号');
  await page.fill('#nna16Code-data', 'print("测试代码")');
  await save.click();
  assert.equal(await readDraft(page), null);

  await keep.check();
  assert.deepEqual(await readDraft(page), {version: 1, answers});
  await keep.uncheck();
  assert.equal(await readDraft(page), null);
  assert.deepEqual(await current(), answers);
  await keep.check();
  const edited = [...answers];
  edited[0] = '\n重新核对 <Q> & “K”';
  await page.fill('#nna16Answer-question', edited[0]);
  await save.click();
  assert.deepEqual(await readDraft(page), {version: 1, answers: edited});

  await page.reload();
  await enterLesson(page);
  assert.deepEqual(await current(), blank);
  assert.deepEqual(await readFields(page, '[data-nna16-student]'), blank);
  assert.equal(await keep.isChecked(), false);
  await page.click('#nna16DraftJump');
  assert.ok(await page.locator('.nna16-draft').evaluate(n => n.scrollWidth <= n.clientWidth));
  assert.equal(await page.evaluate(() => document.activeElement.id), 'nna16DraftRestore');
  await page.click('#nna16DraftRestore');
  assert.deepEqual(await current(), edited);
  assert.equal(await keep.isChecked(), true);
  await page.click('[data-nna16-action="notes-download"]');
  assert.match(await page.textContent('#nna16ReflectionState'), /请先填写/);
  const notebook = JSON.parse(await download(page, 'download'));
  const evidence = notebook.metadata.shengshi.evidence;
  assert.equal(evidence.reflection.confirmed, false);
  assert.equal(evidence.reflection.saved, null);
  assert.equal(evidence.cells.length, 3);
  for (const cell of evidence.cells) {
    assert.equal(cell.execution, null);
    assert.deepEqual(cell.outputs, []);
    assert.doesNotMatch(cell.source, /测试代码/);
  }

  await save.click();
  const text = (await download(page, 'notes-download')).replaceAll('\r\n', '\n');
  for (const value of edited) assert.ok(text.includes(value));
  assert.doesNotMatch(text, /测试姓名|测试号|测试班|测试代码/);
  await page.fill('#nna16Student-name', '换人前');
  await page.click('#nna16DraftClear');
  assert.deepEqual(await current(), blank);
  assert.deepEqual(await readFields(page, '[data-nna16-student]'), blank);
  assert.equal(await readDraft(page), null);
  assert.equal(await keep.isChecked(), false);
  await fillAnswers(page);
  await save.click();
  assert.match(await page.textContent('#nna16ReflectionState'), /已保存/);
  assert.equal(await readDraft(page), null);

  await keep.check();
  await page.reload();
  await enterLesson(page);
  await page.click('#nna16DraftClear');
  assert.equal(await readDraft(page), null);
  assert.equal(await page.isVisible('#nna16DraftRestore'), false);
  assert.deepEqual(await current(), blank);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`OK: ${viewport.width}×${viewport.height} opt-in, restore, TXT, Notebook and clear`);
}

async function checkUnavailable(browser) {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await page.goto(url);
  await enterLesson(page);
  assert.match(await page.textContent('#nna16DraftStatus'), /无法读取/);
  await fillAnswers(page);
  await page.click('#nna16KeepDraft');
  assert.equal(await page.isChecked('#nna16KeepDraft'), false);
  assert.match(await page.textContent('#nna16DraftStatus'), /无法保留/);
  await page.click('[data-nna16-action="reflection-save"]');
  assert.ok((await download(page, 'notes-download')).includes(answers[1]));
  await page.close();
  console.log('OK: unavailable storage still allows answering and downloading');
}

(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    await checkDraft(browser, {width: 1366, height: 768});
    await checkDraft(browser, {width: 767, height: 886});
    await checkUnavailable(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
