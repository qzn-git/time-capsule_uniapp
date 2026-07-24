const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const screenshotDir = path.join(__dirname, 'theme-screenshots', 'dark-theme-final');
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

const consoleErrors = [];
const consoleLogs = [];
const results = {};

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
    console.log('=== 深色主题完整测试 ===\n');
    
    console.log('1. 打开页面...');
    await page.goto('http://localhost:5177/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(3000);
    
    console.log('2. 打开主题面板...');
    const themeBtn = page.locator('.pc-nav-actions .pc-nav-action-btn').first();
    await themeBtn.click();
    await page.waitForTimeout(1000);
    
    const darkThemes = [
      { id: 'starry', name: '星辰之梦', index: 2 },
      { id: 'aurora', name: '幻彩极光', index: 3 },
      { id: 'night', name: '银河漫游', index: 7 }
    ];
    
    for (let i = 0; i < darkThemes.length; i++) {
      const theme = darkThemes[i];
      console.log(`\n--- 测试 ${theme.name} ---`);
      
      const themePanelVisible = await page.locator('.theme-panel.visible').count() > 0;
      if (!themePanelVisible) {
        await themeBtn.click();
        await page.waitForTimeout(800);
      }
      
      const themeItem = page.locator('.theme-item').nth(theme.index);
      try {
        await themeItem.click({ force: true, timeout: 5000 });
      } catch (e) {
        await page.evaluate((idx) => {
          const items = document.querySelectorAll('.theme-item');
          if (items[idx]) items[idx].click();
        }, theme.index);
      }
      
      await page.waitForTimeout(2500);
      
      console.log('   截图 Hero 区域...');
      const heroElement = page.locator('.pc-hero');
      await heroElement.screenshot({ 
        path: path.join(screenshotDir, `${theme.id}-hero.png`)
      });
      
      console.log('   检查粒子效果...');
      const particleInfo = await page.evaluate(() => {
        const canvas = document.getElementById('particleCanvas');
        if (!canvas) {
          return { exists: false };
        }
        const realCanvas = canvas.querySelector('canvas');
        if (!realCanvas) {
          return { exists: false, canvasFound: true };
        }
        const ctx = realCanvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, realCanvas.width, realCanvas.height);
        let pixelCount = 0;
        for (let i = 0; i < imageData.data.length; i += 4) {
          const r = imageData.data[i];
          const g = imageData.data[i + 1];
          const b = imageData.data[i + 2];
          const a = imageData.data[i + 3];
          if (a > 50 && (r > 100 || g > 100 || b > 100)) {
            pixelCount++;
          }
        }
        return {
          exists: true,
          canvasWidth: realCanvas.width,
          canvasHeight: realCanvas.height,
          activePixelCount: pixelCount,
          hasPixels: pixelCount > 50
        };
      });
      
      console.log('   检查文字元素...');
      const textInfo = await page.evaluate(() => {
        const container = document.querySelector('.pc-hero .pc-container');
        const title = document.querySelector('.pc-hero-title');
        const sub = document.querySelector('.pc-hero-sub');
        const gradientText = document.querySelector('.pc-gradient-text');
        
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
        
        const containerStyle = container ? window.getComputedStyle(container) : null;
        const titleStyle = title ? window.getComputedStyle(title) : null;
        const subStyle = sub ? window.getComputedStyle(sub) : null;
        
        const containerBg = containerStyle ? parseColor(containerStyle.backgroundColor) : { r: 255, g: 255, b: 255, a: 0.55 };
        const titleColor = titleStyle ? parseColor(titleStyle.color) : { r: 45, g: 27, b: 14, a: 1 };
        const subColor = subStyle ? parseColor(subStyle.color) : { r: 74, g: 58, b: 42, a: 1 };
        
        const effectiveBg = {
          r: Math.round(containerBg.r * containerBg.a + 30 * (1 - containerBg.a)),
          g: Math.round(containerBg.g * containerBg.a + 30 * (1 - containerBg.a)),
          b: Math.round(containerBg.b * containerBg.a + 50 * (1 - containerBg.a))
        };
        
        const bgLum = getLuminance(effectiveBg.r, effectiveBg.g, effectiveBg.b);
        const titleLum = getLuminance(titleColor.r, titleColor.g, titleColor.b);
        const subLum = getLuminance(subColor.r, subColor.g, subColor.b);
        
        return {
          containerExists: !!container,
          titleExists: !!title,
          subExists: !!sub,
          gradientTextExists: !!gradientText,
          containerBg: containerStyle?.backgroundColor,
          titleColor: titleStyle?.color,
          subColor: subStyle?.color,
          titleTextShadow: titleStyle?.textShadow,
          subTextShadow: subStyle?.textShadow,
          titleFontSize: titleStyle?.fontSize,
          subFontSize: subStyle?.fontSize,
          titleFontWeight: titleStyle?.fontWeight,
          subFontWeight: subStyle?.fontWeight,
          effectiveBgRgb: `rgb(${effectiveBg.r}, ${effectiveBg.g}, ${effectiveBg.b})`,
          titleContrastRatio: getContrastRatio(titleLum, bgLum).toFixed(2),
          subContrastRatio: getContrastRatio(subLum, bgLum).toFixed(2),
          titleWcagAA: getContrastRatio(titleLum, bgLum) >= 4.5,
          subWcagAA: getContrastRatio(subLum, bgLum) >= 4.5,
          titleText: title?.textContent?.trim().substring(0, 50),
          subText: sub?.textContent?.trim().substring(0, 60)
        };
      });
      
      results[theme.id] = {
        name: theme.name,
        particles: particleInfo,
        text: textInfo
      };
      
      console.log(`   粒子效果: ${particleInfo.exists && particleInfo.hasPixels ? '✅ 正常显示' : '❌ 异常'}`);
      if (particleInfo.exists) {
        console.log(`     - 活跃像素数: ${particleInfo.activePixelCount}`);
      }
      console.log(`   标题可读性: ${textInfo.titleWcagAA ? '✅ WCAG AA' : '⚠️  偏低'} (对比度: ${textInfo.titleContrastRatio})`);
      console.log(`   副标题可读性: ${textInfo.subWcagAA ? '✅ WCAG AA' : '⚠️  偏低'} (对比度: ${textInfo.subContrastRatio})`);
    }
    
    console.log('\n=== 控制台错误检查 ===');
    console.log('错误数量:', consoleErrors.length);
    if (consoleErrors.length > 0) {
      consoleErrors.forEach((err, i) => {
        console.log(`  ${i + 1}. ${err.text || err.message}`);
      });
    } else {
      console.log('✅ 无控制台错误');
    }
    
    const report = {
      timestamp: new Date().toISOString(),
      viewport: { width: 1400, height: 900 },
      testThemes: darkThemes,
      results: results,
      consoleErrors: consoleErrors,
      consoleErrorCount: consoleErrors.length,
      consoleLogCount: consoleLogs.length
    };
    
    fs.writeFileSync(
      path.join(screenshotDir, 'final-report.json'),
      JSON.stringify(report, null, 2)
    );
    
    console.log('\n=== 测试完成 ===');
    console.log('报告已保存到:', screenshotDir);
    
  } catch (error) {
    console.error('测试出错:', error);
    fs.writeFileSync(
      path.join(screenshotDir, 'test-error.json'),
      JSON.stringify({ error: error.message, stack: error.stack }, null, 2)
    );
  } finally {
    await page.waitForTimeout(1000);
    await browser.close();
  }
}

testDarkThemes();
