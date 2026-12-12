import { test, expect } from '@playwright/test';

test.describe('MEPS 設備借用系統基礎測試', () => {
  test('頁面應該正確載入並顯示標題', async ({ page }) => {
    await page.goto('/');

    // 檢查瀏覽器頁籤與主標題
    await expect(page).toHaveTitle('MEPS 設備借用系統');
    await expect(page.locator('h1.title-text')).toContainText('MEPS');
    await expect(page.locator('.meta-label')).toContainText('設備借用系統');
  });

  test('預設應該顯示搜尋欄與設備列表', async ({ page }) => {
    await page.goto('/');
    
    // 檢查搜尋欄
    const searchInput = page.getByPlaceholder('搜尋設備名稱', { exact: false });
    await expect(searchInput).toBeVisible({ timeout: 10000 });
    
    // 等待設備列表網格出現
    const grid = page.locator('.grid');
    await expect(grid).toBeVisible();
  });

  test('切換分頁功能（未登入狀態）', async ({ page }) => {
    await page.goto('/');
    
    // 檢查是否有「總覽」按鈕且為啟用狀態
    const overviewTab = page.getByRole('button', { name: '總覽' });
    await expect(overviewTab).toBeVisible();
    
    // 未登入時不應看到「我的借用」與「管理後台」
    await expect(page.getByRole('button', { name: '我的借用' })).not.toBeVisible();
    await expect(page.getByRole('button', { name: '管理後台' })).not.toBeVisible();
  });

  test('點擊借用按鈕應該提示登入', async ({ page }) => {
    await page.goto('/');

    // 等待 Firestore 設備資料載入並出現可借用按鈕
    const borrowButton = page.getByRole('button', { name: /我要借用|登入後借用/ }).first();
    await expect(borrowButton).toBeVisible({ timeout: 10000 });

    // 確實攔截並驗證 alert 訊息（先 dismiss dialog 避免 click() 阻塞死結）
    const dialogPromise = page.waitForEvent('dialog');
    const clickPromise = borrowButton.click();
    const dialog = await dialogPromise;
    expect(dialog.message()).toContain('請先登入');
    await dialog.dismiss();
    await clickPromise;
  });

  test('搜尋欄可正確篩選設備列表', async ({ page }) => {
    await page.goto('/');

    const firstCardTitle = page.locator('.grid h3').first();
    await expect(firstCardTitle).toBeVisible({ timeout: 10000 });
    const keyword = (await firstCardTitle.textContent())?.trim() || '';
    expect(keyword.length).toBeGreaterThan(0);

    const searchInput = page.getByPlaceholder('搜尋設備名稱', { exact: false });
    await searchInput.fill('__NON_EXISTENT_EQUIPMENT_XYZ__');
    await expect(page.locator('.grid h3')).toHaveCount(0);

    await searchInput.fill(keyword);
    await expect(page.locator('.grid h3').first()).toContainText(keyword);
  });

  test('點擊設備卡片可開啟與關閉詳情視窗', async ({ page }) => {
    await page.goto('/');

    const firstCardTitle = page.locator('.grid h3').first();
    await expect(firstCardTitle).toBeVisible({ timeout: 10000 });
    await firstCardTitle.click();

    await expect(page.getByText('設備說明')).toBeVisible();
    const closeButton = page.getByRole('button', { name: '關閉' });
    await expect(closeButton).toBeVisible();
    await closeButton.click();
    await expect(closeButton).not.toBeVisible();
  });
});
