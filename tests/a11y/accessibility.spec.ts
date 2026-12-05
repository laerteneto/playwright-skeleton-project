import { expect, test } from '../../support/fixtures'

/**
 * Automated accessibility checks with axe-core. They catch a good part of WCAG issues (contrast, labels, landmarks,
 * ARIA misuse); keep manual audits for the rest.
 *
 * Add the key pages of your application to the list below.
 */
const pagesToAudit = [
  '/',
  // <init:examples>
  '/login'
  // </init:examples>
]

test.describe('Accessibility', { tag: '@a11y' }, () => {
  for (const path of pagesToAudit) {
    test(`${path} has no critical accessibility violations`, async ({ page, makeAxeBuilder }) => {
      await page.goto(path)
      // Make sure the scan runs on the requested page, not on a page it redirected to (a login page, for example).
      await expect(page).toHaveURL(path)

      const { violations } = await makeAxeBuilder().analyze()
      const critical = violations.filter((violation) => violation.impact === 'critical')

      expect(critical).toEqual([])
    })
  }
})
