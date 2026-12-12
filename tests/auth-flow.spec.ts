import { test, expect } from '@playwright/test';

const isEmulator = process.env.VITE_USE_EMULATOR === 'true';

test.describe('MEPS 登入後完整流程測試（Firebase Emulator）', () => {
  test.skip(!isEmulator, '僅於 VITE_USE_EMULATOR=true 時執行，避免寫入正式 Firestore');
  test.describe.configure({ mode: 'serial' });

  test('教師登入可借用並歸還設備，且無管理後台權限', async ({ page }) => {
    await page.goto('/');

    // 模擬教師登入
    const teacherLoginBtn = page.getByRole('button', { name: '模擬教師' });
    await expect(teacherLoginBtn).toBeVisible({ timeout: 10000 });
    await teacherLoginBtn.click();

    // 確認教師看到「我的借用」，看不到「管理後台」
    await expect(page.getByRole('button', { name: '我的借用' })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: '管理後台' })).not.toBeVisible();

    // 點擊第一個可借用設備的「我要借用」並驗證成功提示
    const borrowBtn = page.getByRole('button', { name: '我要借用' }).first();
    await expect(borrowBtn).toBeVisible({ timeout: 10000 });

    const dialogPromise = page.waitForEvent('dialog');
    const clickPromise = borrowBtn.click();
    const dialog = await dialogPromise;
    expect(dialog.message()).toContain('借用成功');
    await dialog.dismiss();
    await clickPromise;

    // 切到「我的借用」並執行歸還
    await page.getByRole('button', { name: '我的借用' }).click();
    const returnBtn = page.getByRole('button', { name: '立即歸還' }).first();
    await expect(returnBtn).toBeVisible({ timeout: 10000 });
    await returnBtn.click();

    const confirmReturnBtn = page.getByRole('button', { name: '確認歸還' });
    await expect(confirmReturnBtn).toBeVisible();
    await confirmReturnBtn.click();

    await expect(page.getByText('已歸還').first()).toBeVisible({ timeout: 10000 });
  });

  test('管理員登入可進入管理後台新增並刪除設備', async ({ page }) => {
    await page.goto('/');

    // 模擬管理員登入
    const adminLoginBtn = page.getByRole('button', { name: '模擬管理員' });
    await expect(adminLoginBtn).toBeVisible({ timeout: 10000 });
    await adminLoginBtn.click();

    // 確認看到並切換至「管理後台」
    const adminTab = page.getByRole('button', { name: '管理後台' });
    await expect(adminTab).toBeVisible({ timeout: 10000 });
    await adminTab.click();
    await expect(page.getByRole('heading', { name: '管理後台' })).toBeVisible();

    // 新增測試設備
    const testEquipName = `E2E 測試設備 ${Date.now()}`;
    await page.getByRole('button', { name: '新增設備' }).click();
    const form = page.locator('form');
    await form.locator('input[type="text"]').first().fill(testEquipName);
    await form.locator('textarea').fill('自動化測試建立之設備');
    await page.getByRole('button', { name: '建立設備' }).click();

    // 確認新設備出現在庫存列表
    const row = page.locator('tr', { hasText: testEquipName });
    await expect(row).toBeVisible({ timeout: 10000 });

    // 刪除該測試設備保持乾淨
    await row.getByTitle('刪除設備').click();
    await page.getByRole('button', { name: '確認刪除' }).click();
    await expect(row).not.toBeVisible({ timeout: 10000 });
  });
});
