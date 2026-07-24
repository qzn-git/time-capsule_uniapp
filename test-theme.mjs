import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const screenshotsDir = path.join(process.cwd(), 'screenshots');
if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 }
  });
  const page = await context.newPage();

  console.log('1. 打开页面...');
  await page.goto('http://localhost:5177/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  console.log('2. 打开主题选择器...');
  const themeButton = page.locator('.pc-nav-action-btn').first();
  await themeButton.click();
  
  await page.waitForTimeout(1000);

  console.log('3. 切换到"星辰之梦"主题...');
  const starryTheme = page.locator('.theme-item').filter({ hasText: '星辰之梦' });
  if (await starryTheme.count() > 0) {
    await starryTheme.click();
    console.log('已点击星辰之梦主题');
  } else {
    console.log('未找到星辰之梦主题选项，尝试通过JS设置...');
    await page.evaluate(() => {
      if (window.__VUE_DEVTOOLS_GLOBAL_HOOK__) {
        console.log('Vue devtools available');
      }
    });
  }
  
  await page.waitForTimeout(1500);

  console.log('4. 截图 - 产品特色区域...');
  const featuresSection = page.locator('.pc-features');
  if (await featuresSection.count() > 0) {
    await featuresSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await featuresSection.screenshot({ path: path.join(screenshotsDir, '1-features-section.png') });
    console.log('已保存: 1-features-section.png');
  }

  console.log('5. 截图 - 使用流程区域...');
  const stepsSection = page.locator('.pc-steps-section');
  if (await stepsSection.count() > 0) {
    await stepsSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await stepsSection.screenshot({ path: path.join(screenshotsDir, '2-steps-section.png') });
    console.log('已保存: 2-steps-section.png');
  }

  console.log('6. 截图 - 我的信笺区域...');
  const lettersSection = page.locator('.pc-letters-section');
  if (await lettersSection.count() > 0) {
    await lettersSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await lettersSection.screenshot({ path: path.join(screenshotsDir, '3-letters-section.png') });
    console.log('已保存: 3-letters-section.png');
  }

  console.log('\n7. 检查文字可读性...');
  
  const checkTextReadability = async (sectionLocator, sectionName) => {
    console.log(`\n=== ${sectionName} 区域文字检查 ===`);
    
    const texts = await sectionLocator.evaluate((el) => {
      const textElements = el.querySelectorAll('h1, h2, h3, h4, p, span, .pc-section-label, .pc-section-title, .pc-section-desc');
      const results = [];
      
      textElements.forEach((el, index) => {
        const text = el.textContent?.trim() || '';
        if (text && text.length > 0) {
          const style = window.getComputedStyle(el);
          const bgColor = style.backgroundColor;
          const color = style.color;
          const fontSize = style.fontSize;
          const fontWeight = style.fontWeight;
          results.push({
            index,
            text: text.substring(0, 50),
            color,
            bgColor,
            fontSize,
            fontWeight,
            tagName: el.tagName
          });
        }
      });
      return results;
    });
    
    console.log(`找到 ${texts.length} 个文本元素`);
    texts.forEach(t => {
      console.log(`  [${t.tagName}] "${t.text}"`);
      console.log(`    颜色: ${t.color}, 背景: ${t.bgColor}, 字号: ${t.fontSize}, 字重: ${t.fontWeight}`);
    });
    
    return texts;
  };

  const featuresTexts = await checkTextReadability(featuresSection, '产品特色');
  const stepsTexts = await checkTextReadability(stepsSection, '使用流程');
  const lettersTexts = await checkTextReadability(lettersSection, '我的信笺');

  console.log('\n\n8. 截取整页参考图...');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(screenshotsDir, '0-full-page-top.png'), fullPage: false });
  console.log('已保存: 0-full-page-top.png');

  console.log('\n✅ 测试完成！截图保存在 screenshots 目录中');
  
  await browser.close();
})();
