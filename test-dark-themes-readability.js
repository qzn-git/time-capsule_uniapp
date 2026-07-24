const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const screenshotDir = path.join(__dirname, 'theme-screenshots', 'dark-theme-readability');
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

const consoleErrors = [];
const consoleLogs = [];
const readabilityResults = {};

async function checkTextReadability(page, elementSelector, themeName) {
  try {
    const element = page.locator(elementSelector).first();
    if (await element.count() === 0) {
      return { exists: false, selector: elementSelector };
    }
    
    const result = await element.evaluate((el, theme) => {
      const style = window.getComputedStyle(el);
      const bgColor = style.backgroundColor;
      const color = style.color;
      const fontSize = style.fontSize;
      const fontWeight = style.fontWeight;
      const textShadow = style.textShadow;
      
      function parseColor(colorStr) {
        const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (match) {
          return {
            r: parseInt(match[1]),
            g: parseInt(match[2]),
            b: parseInt(match[3]),
            a: match[4] ? parseFloat(match[4]) : 1
          };
        }
        return { r: 0, g: 0, b: 0, a: 1 };
      }
      
      function getLuminance(r, g, b) {
        const [rs, gs, bs] = [r, g, b].map(c => {
          c = c / 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
      }
      
      function getContrastRatio(l1, l2) {
        const lighter = Math.max(l1, l2);
        const darker = Math.min(l1, l2);
        return (lighter + 0.05) / (darker + 0.05);
      }
      
      const fgColor = parseColor(color);
      const bgColorParsed = parseColor(bgColor);
      
      const fgLuminance = getLuminance(fgColor.r, fgColor.g, fgColor.b);
      const bgLuminance = getLuminance(bgColorParsed.r, bgColorParsed.g, bgColorParsed.b);
      const contrastRatio = getContrastRatio(fgLuminance, bgLuminance);
      
      return {
        exists: true,
        text: el.textContent.trim().substring(0, 50),
        color: color,
        backgroundColor: bgColor,
        fontSize: fontSize,
        fontWeight: fontWeight,
        textShadow: textShadow,
        contrastRatio: contrastRatio.toFixed(2),
        fgLuminance: fgLuminance.toFixed(4),
        bgLuminance: bgLuminance.toFixed(4),
        wcagAA: contrastRatio >= 4.5,
        wcagAAA: contrastRatio >= 7
      };
    }, themeName);
    
    return result;
  } catch (e) {
    return { exists: false, error: e.message, selector: elementSelector };
  }
}

async function testDarkThemes() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 }
  });
  
  const page = await context.newPage();
  
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push({
        text: msg.text(),
        location: msg.location()
      });
    }
    consoleLogs.push({
      type: msg.type(),
      text: msg.text()
    });
  });
  
  page.on('pageerror', error => {
    consoleErrors.push({
      type: 'pageerror',
      message: error.message,
      stack: error.stack
    });
  });
  
  try {
    console.log('=== 深色主题可读性测试 ===\n');
    
    console.log('1. 打开页面...');
    await page.goto('http://localhost:5177/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(3000);
    
    console.log('2. 截图首页默认主题（时光回廊）...');
    await page.screenshot({ path: path.join(screenshotDir, '01-home-warm-theme.png') });
    
    console.log('3. 打开主题面板...');
    const themeBtn = page.locator('.pc-nav-actions .pc-nav-action-btn').first();
    await themeBtn.click();
    await page.waitForTimeout(1000);
    
    console.log('4. 截图主题面板...');
    await page.screenshot({ path: path.join(screenshotDir, '02-theme-panel.png') });
    
    const darkThemes = [
      { id: 'starry', name: '星辰之梦', index: 2 },
      { id: 'aurora', name: '幻彩极光', index: 3 },
      { id: 'night', name: '银河漫游', index: 7 }
    ];
    
    for (let i = 0; i < darkThemes.length; i++) {
      const theme = darkThemes[i];
      console.log(`\n5.${i + 1} 切换到 ${theme.name}...`);
      
      const themePanelVisible = await page.locator('.theme-panel.visible').count() > 0;
      if (!themePanelVisible) {
        await themeBtn.click();
        await page.waitForTimeout(800);
      }
      
      const themeItem = page.locator('.theme-item').nth(theme.index);
      try {
        await themeItem.click({ force: true, timeout: 5000 });
      } catch (e) {
        console.log(`普通点击失败，尝试使用 DOM 点击: ${e.message}`);
        await page.evaluate((idx) => {
          const items = document.querySelectorAll('.theme-item');
          if (items[idx]) {
            items[idx].click();
          }
        }, theme.index);
      }
      
      await page.waitForTimeout(2000);
      
      console.log(`   截图 Hero 区域...`);
      await page.screenshot({ 
        path: path.join(screenshotDir, `0${i + 3}-theme-${theme.id}-hero.png`)
      });
      
      console.log(`   检查文字可读性...`);
      const heroTitle = await checkTextReadability(page, '.pc-hero-title', theme.name);
      const heroSub = await checkTextReadability(page, '.pc-hero-sub', theme.name);
      const navLinks = await checkTextReadability(page, '.pc-nav-link', theme.name);
      const logoText = await checkTextReadability(page, '.pc-logo-text', theme.name);
      
      readabilityResults[theme.id] = {
        name: theme.name,
        heroTitle: heroTitle,
        heroSub: heroSub,
        navLinks: navLinks,
        logoText: logoText
      };
      
      console.log(`   - 标题对比度: ${heroTitle.contrastRatio || 'N/A'} ${heroTitle.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`   - 副标题对比度: ${heroSub.contrastRatio || 'N/A'} ${heroSub.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`   - 导航栏对比度: ${navLinks.contrastRatio || 'N/A'} ${navLinks.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
    }
    
    console.log('\n6. 检查控制台错误...');
    console.log('控制台错误数量:', consoleErrors.length);
    if (consoleErrors.length > 0) {
      console.log('错误详情:');
      consoleErrors.forEach((err, i) => {
        console.log(`  ${i + 1}.`, err.text || err.message);
      });
    }
    
    const report = {
      timestamp: new Date().toISOString(),
      viewport: { width: 1400, height: 900 },
      darkThemes: darkThemes,
      readabilityResults: readabilityResults,
      consoleErrors: consoleErrors,
      consoleErrorCount: consoleErrors.length,
      screenshots: fs.readdirSync(screenshotDir).filter(f => f.endsWith('.png'))
    };
    
    fs.writeFileSync(
      path.join(screenshotDir, 'readability-report.json'),
      JSON.stringify(report, null, 2)
    );
    
    console.log('\n========== 测试报告 ==========');
    console.log('视口大小: 1400x900');
    console.log('测试主题: 星辰之梦、幻彩极光、银河漫游');
    console.log('控制台错误:', consoleErrors.length === 0 ? '✅ 无错误' : `❌ ${consoleErrors.length} 个错误`);
    console.log('\n各主题可读性评估:');
    
    for (const theme of darkThemes) {
      const result = readabilityResults[theme.id];
      console.log(`\n【${theme.name}】`);
      console.log(`  Hero 标题 - 对比度: ${result.heroTitle.contrastRatio} ${result.heroTitle.wcagAA ? '✅' : '❌'} WCAG AA`);
      console.log(`  Hero 副标题 - 对比度: ${result.heroSub.contrastRatio} ${result.heroSub.wcagAA ? '✅' : '❌'} WCAG AA`);
      console.log(`  导航栏文字 - 对比度: ${result.navLinks.contrastRatio} ${result.navLinks.wcagAA ? '✅' : '❌'} WCAG AA`);
    }
    
    console.log('\n截图已保存到:', screenshotDir);
    console.log('===============================\n');
    
  } catch (error) {
    console.error('测试过程中出错:', error);
    fs.writeFileSync(
      path.join(screenshotDir, 'test-error.json'),
      JSON.stringify({
        error: error.message,
        stack: error.stack,
        consoleErrors: consoleErrors
      }, null, 2)
    );
  } finally {
    await page.waitForTimeout(1000);
    await browser.close();
  }
}

testDarkThemes();
