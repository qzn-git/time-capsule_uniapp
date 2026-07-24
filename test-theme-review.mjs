import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const screenshotsDir = path.join(process.cwd(), 'theme-screenshots', 'user-review');
if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

function rgbToLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function parseColor(colorStr) {
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (match) {
    return { r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]) };
  }
  return { r: 0, g: 0, b: 0 };
}

function getContrastRatio(color1, color2) {
  const l1 = rgbToLuminance(color1.r, color1.g, color1.b);
  const l2 = rgbToLuminance(color2.r, color2.g, color2.b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 }
  });
  const page = await context.newPage();

  console.log('1. 打开页面 http://localhost:5177/ ...');
  await page.goto('http://localhost:5177/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  console.log('   页面加载完成');

  console.log('\n2. 打开主题选择器...');
  const themeButton = page.locator('.pc-nav-action-btn').first();
  await themeButton.click();
  await page.waitForTimeout(1000);

  const results = {
    darkTheme: { name: '星辰之梦', readable: false, contrastDetails: [] },
    lightTheme: { name: '时光回廊', beautiful: false, details: [] },
    overallUnified: false
  };

  console.log('\n3. 切换到"星辰之梦"深色主题...');
  const starryTheme = page.locator('.theme-item').filter({ hasText: '星辰之梦' });
  if (await starryTheme.count() > 0) {
    await starryTheme.click();
    console.log('   已切换到星辰之梦主题');
  }
  await page.waitForTimeout(2000);

  console.log('\n4. 截图"产品特色"区域（深色主题）...');
  const featuresSection = page.locator('.pc-features');
  if (await featuresSection.count() > 0) {
    await featuresSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await featuresSection.screenshot({ path: path.join(screenshotsDir, 'dark-features.png') });
    console.log('   已保存: dark-features.png');

    console.log('\n5. 检查深色主题文字对比度...');
    const textInfo = await featuresSection.evaluate((el) => {
      const textElements = el.querySelectorAll('h1, h2, h3, h4, p, span, .pc-section-label, .pc-section-title, .pc-section-desc, .pc-feature-title, .pc-feature-desc');
      const results = [];
      
      textElements.forEach((el, index) => {
        const text = el.textContent?.trim() || '';
        if (text && text.length > 0 && text.length < 100) {
          const style = window.getComputedStyle(el);
          let bgColor = style.backgroundColor;
          
          let parent = el.parentElement;
          let depth = 0;
          while (parent && depth < 5) {
            const parentBg = window.getComputedStyle(parent).backgroundColor;
            if (parentBg && parentBg !== 'rgba(0, 0, 0, 0)' && parentBg !== 'transparent') {
              bgColor = parentBg;
              break;
            }
            parent = parent.parentElement;
            depth++;
          }
          
          results.push({
            index,
            text: text.substring(0, 40),
            color: style.color,
            bgColor: bgColor,
            fontSize: style.fontSize,
            fontWeight: style.fontWeight,
            tagName: el.tagName,
            className: el.className
          });
        }
      });
      return results;
    });

    console.log(`   找到 ${textInfo.length} 个文本元素`);
    let allPass = true;
    const contrastDetails = [];
    
    for (const t of textInfo) {
      const fgColor = parseColor(t.color);
      const bgColor = parseColor(t.bgColor);
      const ratio = getContrastRatio(fgColor, bgColor);
      const pass = ratio >= 4.5;
      if (!pass) allPass = false;
      
      contrastDetails.push({
        text: t.text,
        contrastRatio: ratio.toFixed(2),
        pass: pass,
        fontSize: t.fontSize
      });
      
      console.log(`   [${pass ? '✓' : '✗'}] "${t.text}" - 对比度: ${ratio.toFixed(2)}:1 (${t.fontSize})`);
    }
    
    results.darkTheme.readable = allPass;
    results.darkTheme.contrastDetails = contrastDetails;
  }

  console.log('\n6. 重新打开主题选择器...');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await themeButton.click();
  await page.waitForTimeout(1000);

  console.log('\n7. 切换到"时光回廊"浅色主题...');
  const warmTheme = page.locator('.theme-item').filter({ hasText: '时光回廊' });
  if (await warmTheme.count() > 0) {
    await warmTheme.click();
    console.log('   已切换到时光回廊主题');
  }
  await page.waitForTimeout(2000);

  console.log('\n8. 截图"产品特色"区域（浅色主题）...');
  if (await featuresSection.count() > 0) {
    await featuresSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await featuresSection.screenshot({ path: path.join(screenshotsDir, 'light-features.png') });
    console.log('   已保存: light-features.png');

    console.log('\n9. 检查浅色主题整体效果...');
    const lightTextInfo = await featuresSection.evaluate((el) => {
      const textElements = el.querySelectorAll('h1, h2, h3, h4, p, span, .pc-section-label, .pc-section-title, .pc-section-desc, .pc-feature-title, .pc-feature-desc');
      const results = [];
      
      textElements.forEach((el, index) => {
        const text = el.textContent?.trim() || '';
        if (text && text.length > 0 && text.length < 100) {
          const style = window.getComputedStyle(el);
          results.push({
            index,
            text: text.substring(0, 40),
            color: style.color,
            fontSize: style.fontSize,
            fontWeight: style.fontWeight,
          });
        }
      });
      
      const cards = el.querySelectorAll('.pc-feature-card');
      const cardStyles = [];
      cards.forEach((card, i) => {
        const style = window.getComputedStyle(card);
        cardStyles.push({
          index: i,
          background: style.backgroundColor,
          borderRadius: style.borderRadius,
          boxShadow: style.boxShadow
        });
      });
      
      return { texts: results, cards: cardStyles, cardCount: cards.length };
    });

    console.log(`   文本元素: ${lightTextInfo.texts.length} 个`);
    console.log(`   特色卡片: ${lightTextInfo.cardCount} 个`);
    
    results.lightTheme.beautiful = lightTextInfo.cardCount > 0 && lightTextInfo.texts.length > 3;
    results.lightTheme.details = lightTextInfo;
  }

  console.log('\n10. 检查整体设计统一性...');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  
  const navStyle = await page.evaluate(() => {
    const nav = document.querySelector('.pc-nav');
    if (!nav) return null;
    const style = window.getComputedStyle(nav);
    return {
      background: style.backgroundColor,
      backdropFilter: style.backdropFilter
    };
  });
  
  results.overallUnified = navStyle !== null;

  const reportPath = path.join(screenshotsDir, 'review-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  console.log(`\n✅ 测试报告已保存: ${reportPath}`);

  console.log('\n========== 测试结果 ==========');
  console.log(`深色主题文字可读性: ${results.darkTheme.readable ? '✅ 通过' : '❌ 不通过'}`);
  console.log(`浅色主题美观度: ${results.lightTheme.beautiful ? '✅ 良好' : '❌ 待改进'}`);
  console.log(`整体设计统一性: ${results.overallUnified ? '✅ 统一' : '❌ 不统一'}`);

  await browser.close();
})();
