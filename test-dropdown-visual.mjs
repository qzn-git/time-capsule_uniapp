import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const htmlPath = 'file:///' + join(__dirname, 'test-dropdown-visual.html').replace(/\\/g, '/');

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 700 } });

  try {
    console.log('打开测试页面...');
    await page.goto(htmlPath, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    await page.screenshot({ path: 'test-dropdown-visual-result.png', fullPage: true });
    console.log('✅ 截图已保存: test-dropdown-visual-result.png');

    // 检查修复后菜单的宽度
    const fixedMenu = page.locator('.dropdown-menu-fixed').first();
    const fixedBox = await fixedMenu.boundingBox();

    const fixedItems = fixedMenu.locator('.dropdown-item-fixed');
    const lastItem = fixedItems.last();
    const lastItemBox = await lastItem.boundingBox();
    const lastItemText = await lastItem.textContent();

    console.log('');
    console.log('--- 测量结果 ---');
    console.log(`菜单宽度: ${fixedBox.width.toFixed(0)}px`);
    console.log(`"${lastItemText.trim()}" 项宽度: ${lastItemBox.width.toFixed(0)}px`);
    console.log(`文字右侧边缘: ${(lastItemBox.x + lastItemBox.width).toFixed(0)}px`);
    console.log(`菜单右侧边缘: ${(fixedBox.x + fixedBox.width).toFixed(0)}px`);

    if (fixedBox.x + fixedBox.width >= lastItemBox.x + lastItemBox.width - 1) {
      console.log('✅ "超级管理员" 文字完整显示，没有溢出！');
    } else {
      console.log('❌ 文字可能溢出菜单边界');
    }

    // 和修复前的对比
    const brokenMenu = page.locator('.dropdown-menu-broken').first();
    const brokenBox = await brokenMenu.boundingBox();
    console.log(`\n对比: 修复前菜单宽度 ${brokenBox.width.toFixed(0)}px，修复后 ${fixedBox.width.toFixed(0)}px`);
    console.log(`菜单变宽了 ${(fixedBox.width - brokenBox.width).toFixed(0)}px`);

  } catch (err) {
    console.error('❌ 测试失败:', err.message);
  } finally {
    await browser.close();
  }
}

main();
