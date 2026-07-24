import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const htmlPath = 'file:///' + join(__dirname, 'test-dropdown-visual.html').replace(/\\/g, '/');

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 500 } });

  try {
    await page.goto(htmlPath, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // 截整页对比图
    await page.screenshot({ path: 'test-dropdown-fix-compare.png', fullPage: true });
    console.log('✅ 对比截图: test-dropdown-fix-compare.png');

    // 测量修复后的菜单
    const goodMenu = page.locator('.dropdown-menu-good');
    const goodBox = await goodMenu.boundingBox();
    const lastItem = goodMenu.locator('.dropdown-item').last();
    const itemBox = await lastItem.boundingBox();
    const itemText = (await lastItem.textContent()).trim();

    const bodyWidth = await page.evaluate(() => document.body.clientWidth);
    const menuRight = goodBox.x + goodBox.width;

    console.log(`\n页面宽度: ${bodyWidth}px`);
    console.log(`"${itemText}" 右边缘: ${Math.round(itemBox.x + itemBox.width)}px`);
    console.log(`菜单右边缘: ${Math.round(menuRight)}px`);

    if (menuRight <= bodyWidth) {
      console.log('✅ 菜单完全在页面内，不会被裁剪！');
    } else {
      console.log(`❌ 菜单超出页面 ${Math.round(menuRight - bodyWidth)}px`);
    }

    // 检查修复前的菜单
    const badMenu = page.locator('.dropdown-menu-bad');
    const badBox = await badMenu.boundingBox();
    const badRight = badBox.x + badBox.width;
    console.log(`\n修复前菜单右边缘: ${Math.round(badRight)}px (超出 ${Math.round(badRight - bodyWidth)}px)`);

  } catch (err) {
    console.error('❌ 失败:', err.message);
  } finally {
    await browser.close();
  }
}

main();
