import { test, expect } from '@playwright/test'

const APPS = ['shopflow', 'ridehailing', 'streaming', 'legacybanking', 'commerce-suite']

test('loads each application and renders the architecture visualization', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()

  for (const id of APPS) {
    await page.locator('header select').selectOption(id)
    await page.getByRole('button', { name: 'Architecture', exact: true }).click()

    // the 3D canvas renders
    await expect(page.locator('canvas')).toBeVisible()

    // stat tiles populate with numeric values
    const tiles = page.getByTestId('stat-tiles')
    await expect(tiles).toBeVisible()
    await expect(tiles).toContainText(/\d/)
  }
})

test('ShopFlow application shows functional coverage against its architecture', async ({ page }) => {
  await page.goto('/')
  await page.locator('header select').selectOption('shopflow')
  await page.getByRole('button', { name: 'Validate', exact: true }).click()
  await page.getByRole('button', { name: 'Coverage', exact: true }).click()

  // coverage tiles populate, and the intentional gap outcome is present
  await expect(page.getByTestId('coverage-tiles')).toBeVisible()
  await expect(page.getByText('TrackShipment').first()).toBeVisible()
})

test('LegacyBanking application surfaces two conformance violations', async ({ page }) => {
  await page.goto('/')
  await page.locator('header select').selectOption('legacybanking')
  await page.getByRole('button', { name: 'Validate', exact: true }).click()
  await page.getByRole('button', { name: 'Architecture', exact: true }).click()

  await expect(page.getByText('no-sync-between-entities')).toBeVisible()
  await expect(page.getByText('platform-no-business-deps')).toBeVisible()
})
