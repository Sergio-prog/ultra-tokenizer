import { chromium } from 'playwright'

const shotDir = process.env.SHOT_DIR ?? '.'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const errors: string[] = []
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})

await page.goto('http://localhost:5173')
await page.fill('textarea', 'Привіт, світ! Hello 你好 🌍 — tokenizers disagree about this line.')

const readCount = () => page.locator('.readout-count').textContent()

const observed: Record<string, string | null> = {}
for (const label of ['GPT-5.x', 'GPT-4', 'Claude 4.x', 'Gemini 3', 'DeepSeek V4', 'Kimi K2.7', 'GLM-5.2']) {
  await page.locator('.chip-btn', { hasText: label }).click()
  await page.waitForSelector('.readout-count', { timeout: 120000 })
  await page.waitForTimeout(300)
  observed[label] = await readCount()
}
console.log(JSON.stringify(observed, null, 1))

const pieceCount = await page.$$eval('.tk', (tks) => tks.length)
console.log('rendered token spans:', pieceCount)
await page.screenshot({ path: `${shotDir}/redesign.png`, fullPage: true })

await page.click('.mode-toggle button:has-text("IDs")')
await page.waitForTimeout(200)
await page.screenshot({ path: `${shotDir}/redesign-ids.png`, fullPage: true })

console.log('page errors:', errors.length ? errors : 'none')
await browser.close()
