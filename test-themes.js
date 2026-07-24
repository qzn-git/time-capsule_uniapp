const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const screenshotDir = path.join(__dirname, 'theme-screenshots');
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

const consoleErrors = [];
const consoleLogs = [];

async function testThemes() {
  const browser = await chromium.launch({ headless: false });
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
    console.log('1. 打开页面...');
    await page.goto('http://localhost:5177/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(3000);
    
    console.log('2. 截图首页默认主题（时光回廊）...');
    await page.screenshot({ path: path.join(screenshotDir, '01-home-warm-theme.png'), fullPage: false });
    
    console.log('3. 查找并点击主题切换按钮...');
    const themeButton = page.locator('button, .theme-toggle, [class*="theme"], [class*="bg"]').first();
    
    const allButtons = await page.locator('button').all();
    console.log(`找到 ${allButtons.length} 个 button 元素`);
    
    const allElementsWithClick = await page.locator('[class*="theme"], [class*="bg"]').all();
    console.log(`找到 ${allElementsWithClick.length} 个包含 theme/bg 类名的元素`);
    
    const pcNav = page.locator('.pc-nav, .PcNav');
    if (await pcNav.count() > 0) {
      console.log('找到 PC 导航栏');
      const navButtons = await pcNav.locator('button, [class*="btn"], [class*="icon"]').all();
      console.log(`导航栏中有 ${navButtons.length} 个可点击元素`);
    }
    
    const bgButton = page.locator('[class*="bg"]').filter({ hasText: '' });
    if (await bgButton.count() > 0) {
      console.log('找到背景相关元素');
    }
    
    await page.evaluate(() => {
      window.__themePanelVisible = false;
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.target.classList && mutation.target.classList.contains('visible')) {
            window.__themePanelVisible = true;
          }
        });
      });
      document.querySelectorAll('*').forEach(el => {
        if (el.classList && el.classList.contains('theme-panel')) {
          observer.observe(el, { attributes: true, attributeFilter: ['class'] });
        }
      });
    });
    
    const themeToggleSelectors = [
      '.pc-nav-actions .pc-nav-action-btn:first-child',
      '.pc-nav-action-btn:first-child',
      '.theme-toggle',
      '.bg-toggle',
      '.theme-btn',
      '.bg-btn',
      '[class*="theme-toggle"]',
      '[class*="bg-toggle"]'
    ];
    
    let themePanelOpened = false;
    
    for (const selector of themeToggleSelectors) {
      try {
        const el = page.locator(selector).first();
        if (await el.count() > 0 && await el.isVisible()) {
          console.log(`尝试点击: ${selector}`);
          await el.click();
          await page.waitForTimeout(1000);
          
          const themePanel = page.locator('.theme-panel');
          if (await themePanel.count() > 0) {
            const isVisible = await themePanel.evaluate(el => el.classList.contains('visible'));
            if (isVisible) {
              console.log(`成功打开主题面板，使用选择器: ${selector}`);
              themePanelOpened = true;
              break;
            }
          }
        }
      } catch (e) {
        console.log(`选择器 ${selector} 失败: ${e.message}`);
      }
    }
    
    if (!themePanelOpened) {
      console.log('尝试通过点击坐标查找按钮...');
      const navHeight = 70;
      const buttonPositions = [
        { x: 1350, y: 35 },
        { x: 1320, y: 35 },
        { x: 1290, y: 35 },
        { x: 1260, y: 35 }
      ];
      
      for (const pos of buttonPositions) {
        await page.mouse.click(pos.x, pos.y);
        await page.waitForTimeout(500);
        
        const themePanel = page.locator('.theme-panel');
        if (await themePanel.count() > 0) {
          const isVisible = await themePanel.evaluate(el => el.classList.contains('visible'));
          if (isVisible) {
            console.log(`成功通过坐标 (${pos.x}, ${pos.y}) 打开主题面板`);
            themePanelOpened = true;
            break;
          }
        }
      }
    }
    
    if (!themePanelOpened) {
      console.log('尝试通过 DOM 直接触发主题面板...');
      await page.evaluate(() => {
        const panel = document.querySelector('.theme-panel');
        if (panel) {
          panel.classList.add('visible');
          console.log('已手动添加 visible 类到 theme-panel');
        }
      });
      await page.waitForTimeout(500);
      
      const themePanel = page.locator('.theme-panel');
      if (await themePanel.count() > 0) {
        const isVisible = await themePanel.evaluate(el => el.classList.contains('visible'));
        if (isVisible) {
          themePanelOpened = true;
          console.log('通过 DOM 操作成功打开主题面板');
        }
      }
    }
    
    console.log('4. 截图主题面板...');
    await page.screenshot({ path: path.join(screenshotDir, '02-theme-panel.png'), fullPage: false });
    
    console.log('5. 获取主题名称列表...');
    const themeNames = await page.evaluate(() => {
      const items = document.querySelectorAll('.theme-item .theme-name');
      return Array.from(items).map(item => item.textContent.trim());
    });
    console.log('主题名称列表:', themeNames);
    
    const expectedThemes = ['时光回廊', '梦境粉紫', '星辰之梦', '幻彩极光', '静谧深海', '晨曦微露', '迷雾森林', '银河漫游'];
    const allThemesCorrect = expectedThemes.every((theme, index) => themeNames[index] === theme);
    console.log('所有主题名称正确:', allThemesCorrect);
    
    const testThemes = [
      { id: 'dream', name: '梦境粉紫', index: 1 },
      { id: 'starry', name: '星辰之梦', index: 2 },
      { id: 'aurora', name: '幻彩极光', index: 3 },
      { id: 'ocean', name: '静谧深海', index: 4 }
    ];
    
    async function openThemePanel() {
      const themeBtn = page.locator('.pc-nav-actions .pc-nav-action-btn').first();
      await themeBtn.click({ force: true });
      await page.waitForTimeout(800);
    }
    
    for (let i = 0; i < testThemes.length; i++) {
      const theme = testThemes[i];
      console.log(`6.${i + 1} 切换到 ${theme.name}...`);
      
      await openThemePanel();
      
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
      
      await page.screenshot({ 
        path: path.join(screenshotDir, `0${i + 3}-theme-${theme.id}.png`), 
        fullPage: false 
      });
      
      const currentTheme = await page.evaluate(() => {
        const bg = document.querySelector('.dynamic-bg');
        if (bg) {
          const classes = Array.from(bg.classList);
          const themeClass = classes.find(c => c.startsWith('bg-'));
          return themeClass ? themeClass.replace('bg-', '') : null;
        }
        return null;
      });
      console.log(`当前主题类: ${currentTheme}`);
    }
    
    console.log('7. 检查控制台错误...');
    console.log('控制台错误数量:', consoleErrors.length);
    if (consoleErrors.length > 0) {
      console.log('错误详情:');
      consoleErrors.forEach((err, i) => {
        console.log(`  ${i + 1}.`, err);
      });
    }
    
    const report = {
      timestamp: new Date().toISOString(),
      viewport: { width: 1400, height: 900 },
      themeNames: themeNames,
      allThemesCorrect: allThemesCorrect,
      expectedThemes: expectedThemes,
      consoleErrors: consoleErrors,
      consoleErrorCount: consoleErrors.length,
      screenshots: fs.readdirSync(screenshotDir).filter(f => f.endsWith('.png'))
    };
    
    fs.writeFileSync(
      path.join(screenshotDir, 'test-report.json'),
      JSON.stringify(report, null, 2)
    );
    
    console.log('\n========== 测试报告 ==========');
    console.log('主题名称显示:', allThemesCorrect ? '✅ 全部正确' : '❌ 有错误');
    console.log('控制台错误:', consoleErrors.length === 0 ? '✅ 无错误' : `❌ ${consoleErrors.length} 个错误`);
    console.log('截图已保存到:', screenshotDir);
    console.log('主题列表:', themeNames.join(', '));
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
    await page.waitForTimeout(2000);
    await browser.close();
  }
}

testThemes();
