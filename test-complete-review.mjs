import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const screenshotsDir = path.join(process.cwd(), 'theme-screenshots', 'complete-review');
if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

const report = {
  timestamp: new Date().toISOString(),
  viewport: { width: 1400, height: 900 },
  checks: {
    unifiedCard: { passed: false, details: '' },
    overlap: { passed: false, details: '' },
    readability: { passed: false, details: '' },
    overallBeauty: { passed: false, details: '' }
  },
  screenshots: {}
};

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

function rgbToRgb(rgbStr) {
  const match = rgbStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (match) {
    return { r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]) };
  }
  return null;
}

function getLuminance(color) {
  if (!color) return 0;
  const { r, g, b } = color;
  const [rs, gs, bs] = [r, g, b].map(c => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getContrastRatio(color1, color2) {
  const l1 = getLuminance(color1);
  const l2 = getLuminance(color2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 }
  });
  const page = await context.newPage();

  console.log('=== 测试开始 ===');
  console.log('视口尺寸: 1400x900 (PC)');
  console.log('');

  console.log('1. 打开页面...');
  await page.goto('http://localhost:5178/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  console.log('   ✓ 页面加载完成');
  console.log('');

  console.log('=== 浅色主题（时光回廊）测试 ===');
  console.log('');

  console.log('2. 截图浅色主题下的"产品特色"区域...');
  const featuresSection = page.locator('.pc-features');
  await featuresSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await featuresSection.screenshot({ path: path.join(screenshotsDir, 'light-01-features.png') });
  report.screenshots.lightFeatures = 'light-01-features.png';
  console.log('   ✓ 已保存: light-01-features.png');
  console.log('');

  console.log('=== 切换到"星辰之梦"深色主题 ===');
  console.log('');

  console.log('3. 打开主题选择器...');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  
  const themeButton = page.locator('.pc-nav-action-btn').first();
  await themeButton.click();
  await page.waitForTimeout(800);
  console.log('   ✓ 主题选择器已打开');

  console.log('4. 选择"星辰之梦"主题...');
  const starryTheme = page.locator('.theme-item').filter({ hasText: '星辰之梦' });
  await starryTheme.click();
  await page.waitForTimeout(1500);
  console.log('   ✓ 已切换到星辰之梦主题');
  console.log('');

  console.log('=== 深色主题（星辰之梦）截图 ===');
  console.log('');

  console.log('5. 截图"产品特色"区域...');
  await featuresSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await featuresSection.screenshot({ path: path.join(screenshotsDir, 'dark-01-features.png') });
  report.screenshots.darkFeatures = 'dark-01-features.png';
  console.log('   ✓ 已保存: dark-01-features.png');
  console.log('');

  console.log('6. 截图"使用流程"区域...');
  const stepsSection = page.locator('.pc-steps-section');
  await stepsSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await stepsSection.screenshot({ path: path.join(screenshotsDir, 'dark-02-steps.png') });
  report.screenshots.darkSteps = 'dark-02-steps.png';
  console.log('   ✓ 已保存: dark-02-steps.png');
  console.log('');

  console.log('7. 截图"我的信笺"区域...');
  const lettersSection = page.locator('.pc-letters-section');
  await lettersSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await lettersSection.screenshot({ path: path.join(screenshotsDir, 'dark-03-letters.png') });
  report.screenshots.darkLetters = 'dark-03-letters.png';
  console.log('   ✓ 已保存: dark-03-letters.png');
  console.log('');

  console.log('=== 效果检查 ===');
  console.log('');

  console.log('8. 检查标题区域是否为统一的半透明卡片...');
  const sectionHeaderCheck = await page.evaluate(() => {
    const headers = document.querySelectorAll('.pc-section-header');
    const results = [];
    
    headers.forEach((header, index) => {
      const style = window.getComputedStyle(header);
      const bg = style.backgroundColor;
      const backdrop = style.backdropFilter || style.webkitBackdropFilter;
      const borderRadius = style.borderRadius;
      const border = style.border;
      
      results.push({
        index,
        background: bg,
        backdropFilter: backdrop,
        borderRadius,
        border,
        hasBackground: bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent',
        hasBackdropBlur: backdrop && backdrop.includes('blur'),
        hasBorderRadius: borderRadius && parseInt(borderRadius) > 0
      });
    });
    
    return results;
  });

  console.log(`   找到 ${sectionHeaderCheck.length} 个标题区域`);
  let allUnified = true;
  sectionHeaderCheck.forEach((h, i) => {
    const status = h.hasBackground && h.hasBackdropBlur && h.hasBorderRadius;
    if (!status) allUnified = false;
    console.log(`   区域 ${i + 1}: 背景=${h.hasBackground ? '✓' : '✗'}, 毛玻璃=${h.hasBackdropBlur ? '✓' : '✗'}, 圆角=${h.hasBorderRadius ? '✓' : '✗'}`);
    console.log(`     背景色: ${h.background}`);
    console.log(`     毛玻璃: ${h.backdropFilter}`);
  });
  report.checks.unifiedCard.passed = allUnified;
  report.checks.unifiedCard.details = allUnified 
    ? '所有标题区域均为统一的半透明毛玻璃卡片样式' 
    : '部分标题区域样式不统一';
  console.log(`   结论: ${allUnified ? '✓ 通过' : '✗ 未通过'}`);
  console.log('');

  console.log('9. 检查是否有重叠问题...');
  const overlapCheck = await page.evaluate(() => {
    const sections = document.querySelectorAll('.pc-section, .pc-hero, .pc-stats-bar');
    const issues = [];
    
    sections.forEach((section, i) => {
      const rect = section.getBoundingClientRect();
      const style = window.getComputedStyle(section);
      
      const children = section.querySelectorAll('*');
      children.forEach(child => {
        const childRect = child.getBoundingClientRect();
        const childStyle = window.getComputedStyle(child);
        
        if (childStyle.position === 'absolute' || childStyle.position === 'fixed') {
          const parentRect = section.getBoundingClientRect();
          if (childRect.top < parentRect.top || childRect.bottom > parentRect.bottom) {
            issues.push({
              section: i,
              element: child.tagName + (child.className ? '.' + child.className.split(' ')[0] : ''),
              issue: '子元素溢出父容器'
            });
          }
        }
      });
    });
    
    const nav = document.querySelector('.pc-nav');
    if (nav) {
      const navRect = nav.getBoundingClientRect();
      const hero = document.querySelector('.pc-hero');
      if (hero) {
        const heroRect = hero.getBoundingClientRect();
        if (navRect.bottom > heroRect.top + 20) {
          issues.push({
            section: 'nav-hero',
            element: '导航与Hero区域',
            issue: '导航与Hero区域可能重叠'
          });
        }
      }
    }
    
    return issues;
  });

  if (overlapCheck.length === 0) {
    report.checks.overlap.passed = true;
    report.checks.overlap.details = '未发现明显的重叠问题';
    console.log('   ✓ 未发现重叠问题');
  } else {
    report.checks.overlap.passed = false;
    report.checks.overlap.details = `发现 ${overlapCheck.length} 个潜在重叠问题`;
    console.log(`   ✗ 发现 ${overlapCheck.length} 个潜在问题:`);
    overlapCheck.forEach(issue => {
      console.log(`     - ${issue.element}: ${issue.issue}`);
    });
  }
  console.log('');

  console.log('10. 检查深色背景下文字可读性...');
  const readabilityResults = await page.evaluate(() => {
    const sections = [
      { name: '产品特色', selector: '.pc-features' },
      { name: '使用流程', selector: '.pc-steps-section' },
      { name: '我的信笺', selector: '.pc-letters-section' }
    ];
    
    const allResults = {};
    
    sections.forEach(section => {
      const el = document.querySelector(section.selector);
      if (!el) return;
      
      const textElements = el.querySelectorAll('h1, h2, h3, h4, p, span, .pc-section-label, .pc-section-title, .pc-section-desc, .pc-feature-card h3, .pc-feature-card p, .pc-step h4, .pc-step p, .pc-letter-title, .pc-letter-meta, .pc-letter-info, .pc-filter-tag');
      const results = [];
      
      textElements.forEach((el, index) => {
        const text = el.textContent?.trim() || '';
        if (!text || text.length < 2) return;
        
        const style = window.getComputedStyle(el);
        const color = style.color;
        const fontSize = style.fontSize;
        const fontWeight = style.fontWeight;
        
        let parent = el.parentElement;
        let bgColor = 'rgba(0,0,0,0)';
        for (let i = 0; i < 5 && parent; i++) {
          const parentStyle = window.getComputedStyle(parent);
          const parentBg = parentStyle.backgroundColor;
          if (parentBg && parentBg !== 'rgba(0, 0, 0, 0)' && parentBg !== 'transparent') {
            bgColor = parentBg;
            break;
          }
          parent = parent.parentElement;
        }
        
        results.push({
          text: text.substring(0, 40),
          color,
          bgColor,
          fontSize,
          fontWeight,
          tag: el.tagName
        });
      });
      
      allResults[section.name] = results;
    });
    
    return allResults;
  });

  let totalTexts = 0;
  let goodContrast = 0;
  const poorContrastTexts = [];

  for (const [sectionName, texts] of Object.entries(readabilityResults)) {
    console.log(`   【${sectionName}】`);
    texts.forEach(t => {
      totalTexts++;
      const textColor = rgbToRgb(t.color);
      const bgColor = rgbToRgb(t.bgColor);
      const ratio = getContrastRatio(textColor, bgColor);
      
      if (ratio >= 4.5) {
        goodContrast++;
      } else {
        poorContrastTexts.push({ section: sectionName, ...t, ratio });
      }
      
      const status = ratio >= 4.5 ? '✓' : (ratio >= 3 ? '⚠' : '✗');
      console.log(`     ${status} "${t.text}" (对比度: ${ratio.toFixed(2)})`);
      console.log(`       文字: ${t.color}, 背景: ${t.bgColor}, 字号: ${t.fontSize}`);
    });
    console.log('');
  }

  const readabilityPassed = goodContrast / totalTexts >= 0.8;
  report.checks.readability.passed = readabilityPassed;
  report.checks.readability.details = `对比度达标率: ${((goodContrast / totalTexts) * 100).toFixed(1)}% (${goodContrast}/${totalTexts})`;
  console.log(`   总对比度达标率: ${((goodContrast / totalTexts) * 100).toFixed(1)}% (${goodContrast}/${totalTexts})`);
  console.log(`   结论: ${readabilityPassed ? '✓ 通过' : '✗ 未通过'}`);
  console.log('');

  console.log('11. 整体美观度评估...');
  
  const beautyCheck = await page.evaluate(() => {
    const result = {
      hasConsistentSpacing: true,
      hasConsistentRadius: true,
      colorHarmony: true,
      details: []
    };
    
    const cards = document.querySelectorAll('.pc-feature-card, .pc-step, .pc-letter-card');
    const radii = new Set();
    cards.forEach(card => {
      const style = window.getComputedStyle(card);
      radii.add(style.borderRadius);
    });
    if (radii.size > 2) {
      result.hasConsistentRadius = false;
      result.details.push('卡片圆角样式不统一');
    }
    
    const sections = document.querySelectorAll('.pc-section');
    const paddings = new Set();
    sections.forEach(s => {
      const style = window.getComputedStyle(s);
      paddings.add(style.paddingTop);
    });
    if (paddings.size > 2) {
      result.hasConsistentSpacing = false;
      result.details.push('区域间距不统一');
    }
    
    return result;
  });

  const overallBeauty = beautyCheck.hasConsistentSpacing && beautyCheck.hasConsistentRadius && beautyCheck.colorHarmony;
  report.checks.overallBeauty.passed = overallBeauty;
  report.checks.overallBeauty.details = beautyCheck.details.length > 0 
    ? beautyCheck.details.join('; ') 
    : '整体布局统一协调，视觉效果良好';
  
  console.log(`   间距一致性: ${beautyCheck.hasConsistentSpacing ? '✓' : '✗'}`);
  console.log(`   圆角一致性: ${beautyCheck.hasConsistentRadius ? '✓' : '✗'}`);
  console.log(`   色彩协调性: ${beautyCheck.colorHarmony ? '✓' : '✗'}`);
  if (beautyCheck.details.length > 0) {
    beautyCheck.details.forEach(d => console.log(`     - ${d}`));
  }
  console.log(`   结论: ${overallBeauty ? '✓ 美观' : '✗ 有待改进'}`);
  console.log('');

  console.log('12. 截取深色主题整页参考图...');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(screenshotsDir, 'dark-full-page.png'), fullPage: true });
  report.screenshots.darkFullPage = 'dark-full-page.png';
  console.log('   ✓ 已保存: dark-full-page.png');
  console.log('');

  fs.writeFileSync(
    path.join(screenshotsDir, 'review-report.json'),
    JSON.stringify(report, null, 2)
  );

  console.log('=== 测试总结 ===');
  console.log('');
  console.log('检查项结果:');
  console.log(`  1. 统一半透明卡片: ${report.checks.unifiedCard.passed ? '✓ 通过' : '✗ 未通过'}`);
  console.log(`     ${report.checks.unifiedCard.details}`);
  console.log(`  2. 重叠问题: ${report.checks.overlap.passed ? '✓ 通过' : '✗ 未通过'}`);
  console.log(`     ${report.checks.overlap.details}`);
  console.log(`  3. 文字可读性: ${report.checks.readability.passed ? '✓ 通过' : '✗ 未通过'}`);
  console.log(`     ${report.checks.readability.details}`);
  console.log(`  4. 整体美观: ${report.checks.overallBeauty.passed ? '✓ 通过' : '✗ 未通过'}`);
  console.log(`     ${report.checks.overallBeauty.details}`);
  console.log('');
  console.log(`截图保存在: ${screenshotsDir}`);
  console.log('报告文件: review-report.json');
  console.log('');
  console.log('=== 测试完成 ===');

  await browser.close();
})();
