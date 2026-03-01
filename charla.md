The job failed due to two key errors during end-to-end tests:

1. **Challenge Page (Onboarding) test (challenge.spec.ts)**:
   - The test expects the text "Entry Granted" to be visible after syntax validation, but the element was not found within the timeout. This usually means that either:
     - The UI isn't rendering "Entry Granted" after syntax is fixed.
     - The test isn't triggering the UI update.
   - Solution:
     - Check if the code correctly updates the UI to show "Entry Granted" after the syntax fix.
     - In the file `e2e/challenge.spec.ts` near line 59, ensure you’re triggering any necessary API calls, actions, or state changes.
     - Example fix:
       ```typescript
       // Confirm action triggers UI update
       await page.click('button[data-test="validate-syntax"]'); // Replace with the actual selector
       await expect(page.getByText('Entry Granted')).toBeVisible();
       ```
     - Verify the relevant backend route returns the expected response for onboarding validation.

2. **IRP Integration test (irp-integration.spec.ts)**:
   - The test times out waiting for `page.waitForLoadState` (possibly navigation or UI loading incomplete).
   - Solution:
     - Review navigation logic and ensure all resources/load events are firing in the test environment.
     - In `e2e/irp-integration.spec.ts` near line 84:
       ```typescript
       // Add checks/logs for navigation
       await page.goto('/peer-review'); // Replace to the correct route
       await page.waitForLoadState('networkidle');
       ```
     - Confirm the `/peer-review` page and APIs work as expected in CI.

**Additional issue:** Many log lines show repeated "404 Not Found" and "401 Unauthorized" errors for resources required in `/portfolio`, `/login`, and `/panel-de-control`.  
- Solution:
  - Ensure these routes are properly handled by the server and accessible during CI runs.
  - Confirm any API endpoints required by these pages are mocked or available.

**Summary of fixes:**
- Make sure test steps trigger the UI updates (especially for "Entry Granted").
- Review navigation and load checks in tests to avoid timeouts.
- Fix backend/server resource handling for test routes.
- Enable proper authentication for tests if needed.

If you need code for a specific test or backend handler, let me know which file or route you want to adjust.
