import { test, expect } from '@playwright/test';
import { OnboardingPage } from '../../pages/OnboardingPage';
import { ROUTES, SEEDED_AUTH_USERS } from '../../fixtures/test-data';
import { SettingsPage } from '../../pages/SettingsPage';
import { removeEmulatorBanner, navigateInApp } from '../../fixtures/emulator';

test.describe('Login Flow (TC-AUTH-007 to TC-AUTH-010)', () => {
  let onboarding: OnboardingPage;

  test.beforeEach(async ({ page }) => {
    await removeEmulatorBanner(page);
    onboarding = new OnboardingPage(page);
    await onboarding.goto();
    await onboarding.clickLoginTab();
  });

  test('TC-AUTH-007: Login with valid credentials — redirects to dashboard', async ({ page }) => {
    // Seeded by global setup: no signup needed, and the login round-trips the
    // same persisted emulator account on every run.
    const user = SEEDED_AUTH_USERS.repeat;
    await onboarding.login(user.email, user.password);
    await onboarding.expectRedirectedToDashboard();

    // Navigate in-app (hash change, no reload) so auth state is preserved,
    // then sign out through the real UI (confirm dialog auto-accepted).
    await navigateInApp(page, ROUTES.settings);
    const settings = new SettingsPage(page);
    await settings.expectOnPage();
    await page.evaluate(() => {
      window.confirm = () => true;
    });
    await settings.clickSignOut();
    // Sign-out navigates to '/' via navigate('/'); the HashRouter renders
    // that as '/#/' — match the app's actual post-sign-out URL.
    await expect(page).toHaveURL(/\/$|\/#\/$/);

    // Login again with the same credentials
    await onboarding.clickLoginTab();
    await onboarding.login(user.email, user.password);
    await onboarding.expectRedirectedToDashboard();
  });

  test('TC-AUTH-008: Login with wrong password shows error', async () => {
    await onboarding.login('existing@example.com', 'wrongpassword');
    // Firebase emulator returns "auth/wrong-password" or "auth/invalid-credential"
    await onboarding.expectErrorMessage(/wrong-password|invalid.*credential|invalid login|error/i);
  });

  test('TC-AUTH-009: Login with non-existent email shows error', async () => {
    await onboarding.login('nonexistent@example.com', 'password123');
    await onboarding.expectErrorMessage(/user-not-found|not found|no.*account/i);
  });

  test('TC-AUTH-010: Login with empty fields shows validation', async () => {
    await onboarding.submitButton.click();
    // Browser HTML5 validation should prevent submission
    await expect(onboarding.page).toHaveURL('http://localhost:5173/');
  });
});