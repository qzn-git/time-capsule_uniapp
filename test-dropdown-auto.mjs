import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:5173';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  try {
    // 1. 先打开首页
    console.log('打开首页...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(2000);

    // 2. 尝试用 JS 直接跳转（绕过 uni-app 路由限制）
    console.log('尝试跳转到用户管理页...');
    await page.evaluate(() => {
      if (typeof uni !== 'undefined' && uni.navigateTo) {
        uni.navigateTo({ url: '/pages-pc/admin/user-management' });
      } else {
        window.location.hash = '#/pages-pc/admin/user-management';
      }
    });
    await page.waitForTimeout(3000);

    // 3. 等页面加载完
    await page.waitForFunction(() => {
      return document.querySelector('.user-management-page, .filter-select, uni-view[class*="filter"]');
    }, { timeout: 10000 });

    const url = page.url();
    console.log('当前URL:', url);

    // 先截一张页面整体
    await page.screenshot({ path: 'test-dropdown-page.png', fullPage: false });
    console.log('页面截图: test-dropdown-page.png');

    // 4. 查找并点击"全部角色"筛选器
    // uni-app H5 中 <view> 渲染成 <uni-view>
    const roleBtn = page.locator('.filter-select').filter({ hasText: /角色|role/i });
    const statusBtn = page.locator('.filter-select').filter({ hasText: /状态|status/i });

    const roleVisible = await roleBtn.isVisible().catch(() => false);
    const statusVisible = await statusBtn.isVisible().catch(() => false);
    console.log(`角色筛选器可见: ${roleVisible}, 状态筛选器可见: ${statusVisible}`);

    if (!roleVisible && !statusVisible) {
      // 备选：尝试用更宽松的选择器
      const allSelects = page.locator('.filter-select');
      const count = await allSelects.count();
      console.log(`找到 ${count} 个 .filter-select 元素`);

      if (count >= 2) {
        console.log('点击第2个筛选器（角色）...');
        await allSelects.nth(1).click();
      } else if (count >= 1) {
        console.log('点击第1个筛选器...');
        await allSelects.nth(0).click();
      }
    } else if (roleVisible) {
      console.log('点击角色筛选器...');
      await roleBtn.click();
    }

    await page.waitForTimeout(800);

    // 5. 截图下拉菜单展开效果
    await page.screenshot({ path: 'test-dropdown-opened.png', fullPage: false });
    console.log('下拉菜单截图: test-dropdown-opened.png');

    // 6. 读取菜单文字
    const menuItems = page.locator('.dropdown-item');
    const itemCount = await menuItems.count();
    console.log(`\n下拉菜单共 ${itemCount} 个选项:`);
    for (let i = 0; i < itemCount; i++) {
      const text = await menuItems.nth(i).textContent();
      const visible = await menuItems.nth(i).isVisible().catch(() => false);
      console.log(`  ${visible ? '✓' : '✗'} "${text?.trim()}"`);
    }

    console.log('\n✅ 完成！');
  } catch (err) {
    console.error('❌ 失败:', err.message);
    await page.screenshot({ path: 'test-dropdown-error2.png', fullPage: true });
  } finally {
    await browser.close();
  }
}

main();
