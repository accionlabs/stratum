import { test, expect } from '@playwright/test'

const EXAMPLES = [
  'shopflow',
  'ridehailing',
  'streaming',
  'legacybanking',
  'commerce-catalog',
]

test('loads each example and renders the Explore view with populated stat tiles', async ({
  page,
}) => {
  await page.goto('/')

  // The app boots into Explore with the default example.
  await expect(page.locator('canvas')).toBeVisible()

  for (const id of EXAMPLES) {
    // Load the example from the top-bar selector.
    await page.locator('header select').selectOption(id)

    // Ensure we are on the Explore workspace.
    await page.getByRole('button', { name: 'Explore', exact: true }).click()

    // The 3D canvas renders.
    await expect(page.locator('canvas')).toBeVisible()

    // Stat tiles populate with numeric values.
    const tiles = page.getByTestId('stat-tiles')
    await expect(tiles).toBeVisible()
    await expect(tiles).toContainText(/\d/)
  }
})

test('LegacyBanking surfaces two conformance violations', async ({ page }) => {
  await page.goto('/')
  await page.locator('header select').selectOption('legacybanking')
  await page.getByRole('button', { name: 'Explore', exact: true }).click()

  await expect(page.getByText('no-sync-between-entities')).toBeVisible()
  await expect(page.getByText('platform-no-business-deps')).toBeVisible()
})
