const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const screenshotDir = path.join(__dirname, 'theme-screenshots', 'sections-readability');
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

const consoleErrors = [];
const consoleLogs = [];
const results = {};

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

async function checkTextReadability(page, elementSelector, sectionName) {
  try {
    const element = page.locator(elementSelector).first();
    if (await element.count() === 0) {
      return { exists: false, selector: elementSelector };
    }
    
    const result = await element.evaluate((el, section) => {
      const style = window.getComputedStyle(el);
      const bgColor = style.backgroundColor;
      const color = style.color;
      const fontSize = style.fontSize;
      const fontWeight = style.fontWeight;
      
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
        text: el.textContent.trim().substring(0, 80),
        color: color,
        backgroundColor: bgColor,
        fontSize: fontSize,
        fontWeight: fontWeight,
        contrastRatio: contrastRatio.toFixed(2),
        fgLuminance: fgLuminance.toFixed(4),
        bgLuminance: bgLuminance.toFixed(4),
        wcagAA: contrastRatio >= 4.5,
        wcagAAA: contrastRatio >= 7
      };
    }, sectionName);
    
    return result;
  } catch (e) {
    return { exists: false, error: e.message, selector: elementSelector };
  }
}

async function testSectionsReadability() {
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
    console.log('=== 深色主题各区域可读性测试 ===\n');
    
    console.log('1. 打开页面...');
    await page.goto('http://localhost:5177/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(3000);
    
    const darkThemes = [
      { id: 'starry', name: '星辰之梦', index: 2 },
      { id: 'night', name: '银河漫游', index: 7 }
    ];
    
    for (let i = 0; i < darkThemes.length; i++) {
      const theme = darkThemes[i];
      console.log(`\n=== 测试主题：${theme.name} ===\n`);
      
      console.log('打开主题面板...');
      const themeBtn = page.locator('.pc-nav-actions .pc-nav-action-btn').first();
      await themeBtn.click();
      await page.waitForTimeout(1000);
      
      console.log(`切换到 ${theme.name}...`);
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
      
      const themeDir = path.join(screenshotDir, theme.id);
      if (!fs.existsSync(themeDir)) {
        fs.mkdirSync(themeDir, { recursive: true });
      }
      
      const themeResults = {};
      
      console.log('\n--- 产品特色区域 ---');
      const featuresSection = page.locator('.pc-features');
      await featuresSection.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      
      await page.screenshot({
        path: path.join(themeDir, '01-features-section.png'),
        clip: await featuresSection.boundingBox()
      });
      
      const featuresLabel = await checkTextReadability(page, '.pc-features .pc-section-label', '产品特色-标签');
      const featuresTitle = await checkTextReadability(page, '.pc-features .pc-section-title', '产品特色-标题');
      const featuresDesc = await checkTextReadability(page, '.pc-features .pc-section-desc', '产品特色-描述');
      const featureCardTitle = await checkTextReadability(page, '.pc-feature-card h3', '产品特色-卡片标题');
      const featureCardText = await checkTextReadability(page, '.pc-feature-card p', '产品特色-卡片描述');
      
      themeResults.features = {
        label: featuresLabel,
        title: featuresTitle,
        desc: featuresDesc,
        cardTitle: featureCardTitle,
        cardText: featureCardText
      };
      
      console.log(`  区域标签对比度: ${featuresLabel.contrastRatio || 'N/A'} ${featuresLabel.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  区域标题对比度: ${featuresTitle.contrastRatio || 'N/A'} ${featuresTitle.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  区域描述对比度: ${featuresDesc.contrastRatio || 'N/A'} ${featuresDesc.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  卡片标题对比度: ${featureCardTitle.contrastRatio || 'N/A'} ${featureCardTitle.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  卡片描述对比度: ${featureCardText.contrastRatio || 'N/A'} ${featureCardText.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      
      console.log('\n--- 使用流程区域 ---');
      const stepsSection = page.locator('.pc-steps-section');
      await stepsSection.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      
      await page.screenshot({
        path: path.join(themeDir, '02-steps-section.png'),
        clip: await stepsSection.boundingBox()
      });
      
      const stepsLabel = await checkTextReadability(page, '.pc-steps-section .pc-section-label', '使用流程-标签');
      const stepsTitle = await checkTextReadability(page, '.pc-steps-section .pc-section-title', '使用流程-标题');
      const stepNum = await checkTextReadability(page, '.pc-step-num', '使用流程-步骤编号');
      const stepTitle = await checkTextReadability(page, '.pc-step h4', '使用流程-步骤标题');
      const stepText = await checkTextReadability(page, '.pc-step p', '使用流程-步骤描述');
      
      themeResults.steps = {
        label: stepsLabel,
        title: stepsTitle,
        stepNum: stepNum,
        stepTitle: stepTitle,
        stepText: stepText
      };
      
      console.log(`  区域标签对比度: ${stepsLabel.contrastRatio || 'N/A'} ${stepsLabel.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  区域标题对比度: ${stepsTitle.contrastRatio || 'N/A'} ${stepsTitle.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  步骤编号对比度: ${stepNum.contrastRatio || 'N/A'} ${stepNum.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  步骤标题对比度: ${stepTitle.contrastRatio || 'N/A'} ${stepTitle.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  步骤描述对比度: ${stepText.contrastRatio || 'N/A'} ${stepText.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      
      console.log('\n--- 我的信笺区域 ---');
      const lettersSection = page.locator('.pc-letters-section');
      await lettersSection.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      
      await page.screenshot({
        path: path.join(themeDir, '03-letters-section.png'),
        clip: await lettersSection.boundingBox()
      });
      
      const lettersLabel = await checkTextReadability(page, '.pc-letters-section .pc-section-label', '我的信笺-标签');
      const lettersTitle = await checkTextReadability(page, '.pc-letters-section .pc-section-title', '我的信笺-标题');
      const filterTag = await checkTextReadability(page, '.pc-filter-tag', '我的信笺-筛选标签');
      const filterTagActive = await checkTextReadability(page, '.pc-filter-tag.active', '我的信笺-激活筛选标签');
      
      themeResults.letters = {
        label: lettersLabel,
        title: lettersTitle,
        filterTag: filterTag,
        filterTagActive: filterTagActive
      };
      
      console.log(`  区域标签对比度: ${lettersLabel.contrastRatio || 'N/A'} ${lettersLabel.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  区域标题对比度: ${lettersTitle.contrastRatio || 'N/A'} ${lettersTitle.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  筛选标签对比度: ${filterTag.contrastRatio || 'N/A'} ${filterTag.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      console.log(`  激活标签对比度: ${filterTagActive.contrastRatio || 'N/A'} ${filterTagActive.wcagAA ? '✅ WCAG AA' : '❌ 未达标'}`);
      
      results[theme.id] = {
        name: theme.name,
        sections: themeResults
      };
      
      console.log(`\n${theme.name} 截图已保存到: ${themeDir}`);
    }
    
    console.log('\n=== 控制台错误检查 ===');
    console.log('控制台错误数量:', consoleErrors.length);
    if (consoleErrors.length > 0) {
      console.log('错误详情:');
      consoleErrors.forEach((err, i) => {
        console.log(`  ${i + 1}.`, err.text || err.message);
      });
    } else {
      console.log('✅ 无控制台错误');
    }
    
    const report = {
      timestamp: new Date().toISOString(),
      viewport: { width: 1400, height: 900 },
      testedThemes: darkThemes.map(t => ({ id: t.id, name: t.name })),
      results: results,
      consoleErrors: consoleErrors,
      consoleErrorCount: consoleErrors.length
    };
    
    fs.writeFileSync(
      path.join(screenshotDir, 'sections-readability-report.json'),
      JSON.stringify(report, null, 2)
    );
    
    console.log('\n========== 最终报告 ==========');
    console.log('视口大小: 1400x900');
    console.log('测试主题: 星辰之梦、银河漫游');
    console.log('控制台错误:', consoleErrors.length === 0 ? '✅ 无错误' : `❌ ${consoleErrors.length} 个错误`);
    
    for (const theme of darkThemes) {
      const themeResult = results[theme.id];
      console.log(`\n【${theme.name}】`);
      
      const features = themeResult.sections.features;
      const featuresAllPass = features.label.wcagAA && features.title.wcagAA && features.desc.wcagAA && features.cardTitle.wcagAA && features.cardText.wcagAA;
      console.log(`  产品特色区域: ${featuresAllPass ? '✅ 文字清晰可读' : '❌ 存在可读性问题'}`);
      
      const steps = themeResult.sections.steps;
      const stepsAllPass = steps.label.wcagAA && steps.title.wcagAA && steps.stepNum.wcagAA && steps.stepTitle.wcagAA && steps.stepText.wcagAA;
      console.log(`  使用流程区域: ${stepsAllPass ? '✅ 文字清晰可读' : '❌ 存在可读性问题'}`);
      
      const letters = themeResult.sections.letters;
      const lettersAllPass = letters.label.wcagAA && letters.title.wcagAA && letters.filterTag.wcagAA && letters.filterTagActive.wcagAA;
      console.log(`  我的信笺区域: ${lettersAllPass ? '✅ 文字清晰可读' : '❌ 存在可读性问题'}`);
    }
    
    console.log('\n截图保存位置:', screenshotDir);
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

testSectionsReadability();
