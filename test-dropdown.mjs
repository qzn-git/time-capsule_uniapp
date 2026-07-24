import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:5173';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  try {
    console.log('[1/6] 打开首页...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-dropdown-01-home.png', fullPage: false });
    console.log('  -> 已截图: test-dropdown-01-home.png');

    // 尝试直接访问用户管理页面
    console.log('[2/6] 尝试直接访问用户管理页面...');
    await page.goto(BASE_URL + '/#/pages-pc/admin/user-management', {
      waitUntil: 'networkidle',
      timeout: 15000,
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-dropdown-02-direct.png', fullPage: false });
    console.log('  -> 已截图: test-dropdown-02-direct.png');

    // 如果还在首页，尝试从导航栏的 "我的信笺" 下拉菜单进入管理页面
    const currentUrl = page.url();
    console.log('  -> 当前URL:', currentUrl);

    // 检查是否在用户管理页面（看页面标题或特定元素）
    const userManagementTitle = page.locator('text=用户管理');
    const isUserPage = await userManagementTitle.isVisible().catch(() => false);

    if (!isUserPage) {
      console.log('  -> 不在用户管理页，尝试从导航栏进入...');
      // 回首页
      await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 15000 });
      await page.waitForTimeout(2000);

      // 点击 "我的信笺" 下拉（可能在右上角）
      const mineNav = page.locator('text=我的信笺').first();
      if (await mineNav.isVisible().catch(() => false)) {
        await mineNav.click();
        await page.waitForTimeout(500);
      }

      // 找 "用户管理" 链接
      const userMgmtLink = page.locator('text=用户管理');
      if (await userMgmtLink.isVisible().catch(() => false)) {
        await userMgmtLink.click();
        await page.waitForTimeout(2000);
      } else {
        console.log('  -> 未找到用户管理入口，可能需要登录或权限。');
      }
    }

    await page.screenshot({ path: 'test-dropdown-03-um-page.png', fullPage: false });
    console.log('  -> 已截图: test-dropdown-03-um-page.png');

    // 查找并测试筛选器下拉
    console.log('[4/6] 查找筛选器下拉...');
    const filterSelects = page.locator('.filter-select');
    const count = await filterSelects.count();
    console.log(`  -> 找到 ${count} 个 .filter-select 元素`);

    if (count === 0) {
      console.log('  -> 警告：没有找到筛选器，可能页面结构不同。');
      // 打印页面 body HTML 片段来调试
      const html = await page.content();
      console.log('  -> 页面HTML前2000字符:', html.substring(0, 2000));
    } else {
      // 点击状态筛选
      console.log('[5/6] 点击状态下拉...');
      await filterSelects.nth(0).click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'test-dropdown-04-status-open.png', fullPage: false });
      console.log('  -> 已截图: test-dropdown-04-status-open.png');

      // 检查菜单文字是否完整
      const menus = page.locator('.dropdown-menu');
      const menuCount = await menus.count();
      for (let i = 0; i < menuCount; i++) {
        const isVisible = await menus.nth(i).isVisible().catch(() => false);
        if (!isVisible) continue;
        const items = menus.nth(i).locator('.dropdown-item');
        const itemCount = await items.count();
        console.log(`  下拉菜单 ${i + 1}: ${itemCount} 个选项`);
        for (let j = 0; j < itemCount; j++) {
          const text = await items.nth(j).textContent();
          console.log(`    - "${text.trim()}"`);
        }
      }

      // 关闭状态下拉，点击角色筛选
      await filterSelects.nth(0).click();
      await page.waitForTimeout(300);

      console.log('[6/6] 点击角色下拉...');
      if (count >= 2) {
        await filterSelects.nth(1).click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: 'test-dropdown-05-role-open.png', fullPage: false });
        console.log('  -> 已截图: test-dropdown-05-role-open.png');

        // 检查角色菜单
        const menus2 = page.locator('.dropdown-menu');
        const menuCount2 = await menus2.count();
        for (let i = 0; i < menuCount2; i++) {
          const isVisible = await menus2.nth(i).isVisible().catch(() => false);
          if (!isVisible) continue;
          const items = menus2.nth(i).locator('.dropdown-item');
          const itemCount = await items.count();
          console.log(`  下拉菜单 ${i + 1}: ${itemCount} 个选项`);
          for (let j = 0; j < itemCount; j++) {
            const text = await items.nth(j).textContent();
            console.log(`    - "${text.trim()}"`);
          }
        }
      }
    }

    console.log('\n✅ 测试完成！');
  } catch (err) {
    console.error('❌ 测试失败:', err.message);
    try {
      await page.screenshot({ path: 'test-dropdown-error.png', fullPage: true });
      console.log('  -> 错误截图已保存: test-dropdown-error.png');
    } catch (_) {}
  } finally {
    await browser.close();
  }
}

main();
