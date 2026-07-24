const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 }
  });
  const page = await context.newPage();
  
  try {
    console.log('=== 详细 CSS Transition 分析 ===\n');
    
    await page.goto('http://localhost:5177/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    
    await page.evaluate(() => {
      const allBtns = document.querySelectorAll('*');
      for (let el of allBtns) {
        const text = el.textContent || '';
        if (text.includes('♪') || text.includes('🎵')) {
          el.click();
          break;
        }
      }
    });
    
    await page.waitForTimeout(500);
    
    await page.evaluate(() => {
      const items = document.querySelectorAll('.music-item');
      if (items.length > 0) {
        items[0].click();
      }
    });
    
    await page.waitForTimeout(2000);
    
    const detailedInfo = await page.evaluate(() => {
      const fill = document.querySelector('.music-progress-fill');
      const thumb = document.querySelector('.music-progress-thumb');
      const bar = document.querySelector('.music-progress-bar');
      
      function getDetailedTransition(el) {
        if (!el) return null;
        const style = getComputedStyle(el);
        return {
          transition: style.transition,
          transitionProperty: style.transitionProperty,
          transitionDuration: style.transitionDuration,
          transitionTimingFunction: style.transitionTimingFunction,
          transitionDelay: style.transitionDelay,
          width: style.width,
          left: style.left
        };
      }
      
      return {
        fill: getDetailedTransition(fill),
        thumb: getDetailedTransition(thumb),
        bar: getDetailedTransition(bar)
      };
    });
    
    console.log('1. .music-progress-fill 详细过渡属性:');
    console.log(`   transition: ${detailedInfo.fill.transition}`);
    console.log(`   transitionProperty: ${detailedInfo.fill.transitionProperty}`);
    console.log(`   transitionDuration: ${detailedInfo.fill.transitionDuration}`);
    console.log(`   transitionTimingFunction: ${detailedInfo.fill.transitionTimingFunction}`);
    console.log(`   transitionDelay: ${detailedInfo.fill.transitionDelay}`);
    console.log(`   width: ${detailedInfo.fill.width}`);
    console.log('');
    
    console.log('2. .music-progress-thumb 详细过渡属性:');
    console.log(`   transition: ${detailedInfo.thumb.transition}`);
    console.log(`   transitionProperty: ${detailedInfo.thumb.transitionProperty}`);
    console.log(`   transitionDuration: ${detailedInfo.thumb.transitionDuration}`);
    console.log(`   transitionTimingFunction: ${detailedInfo.thumb.transitionTimingFunction}`);
    console.log(`   transitionDelay: ${detailedInfo.thumb.transitionDelay}`);
    console.log(`   left: ${detailedInfo.thumb.left}`);
    console.log('');
    
    console.log('3. 实际响应速度测试（高精度）:');
    
    const timingTest = await page.evaluate(() => {
      return new Promise((resolve) => {
        const bar = document.querySelector('.music-progress-bar');
        const fill = document.querySelector('.music-progress-fill');
        if (!bar || !fill) {
          resolve({ error: '未找到进度条' });
          return;
        }
        
        const rect = bar.getBoundingClientRect();
        const results = [];
        
        const startPercent = (fill.offsetWidth / bar.offsetWidth) * 100;
        results.push({ time: 0, percent: startPercent });
        
        const clientX = rect.left + rect.width * 0.5;
        const clientY = rect.top + rect.height / 2;
        
        const mousedown = new MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          button: 0
        });
        bar.dispatchEvent(mousedown);
        
        const mouseup = new MouseEvent('mouseup', {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          button: 0
        });
        bar.dispatchEvent(mouseup);
        
        const click = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          button: 0
        });
        bar.dispatchEvent(click);
        
        const startTime = performance.now();
        
        const checkTimes = [5, 10, 20, 50, 100, 200, 300];
        let checkIndex = 0;
        
        function check() {
          if (checkIndex >= checkTimes.length) {
            resolve({
              startPercent,
              targetPercent: 50,
              results
            });
            return;
          }
          
          const targetTime = checkTimes[checkIndex];
          const elapsed = performance.now() - startTime;
          
          if (elapsed >= targetTime) {
            const percent = (fill.offsetWidth / bar.offsetWidth) * 100;
            results.push({ time: Math.round(elapsed), percent });
            checkIndex++;
          }
          
          requestAnimationFrame(check);
        }
        
        requestAnimationFrame(check);
      });
    });
    
    if (timingTest.error) {
      console.log(`   错误: ${timingTest.error}`);
    } else {
      console.log(`   起始进度: ${timingTest.startPercent.toFixed(2)}%`);
      console.log(`   目标进度: ${timingTest.targetPercent}%`);
      console.log('');
      console.log('   时间点 | 进度值 | 完成度');
      console.log('   -------|--------|-------');
      
      for (const r of timingTest.results) {
        const progress = r.percent - timingTest.startPercent;
        const target = timingTest.targetPercent - timingTest.startPercent;
        const completion = target > 0 ? (progress / target) * 100 : 0;
        console.log(`   ${String(r.time).padStart(5)}ms | ${String(r.percent.toFixed(2)).padStart(6)}% | ${completion.toFixed(1)}%`);
      }
      
      const firstResult = timingTest.results[0];
      const lastResult = timingTest.results[timingTest.results.length - 1];
      const diff = Math.abs(lastResult.percent - firstResult.percent);
      
      console.log('');
      if (diff < 0.5) {
        console.log('   ✓ 结论：进度在最早的检测点已完全更新，无过渡动画延迟');
      } else {
        console.log(`   ⚠ 结论：进度有 ${diff.toFixed(2)}% 的变化，可能存在过渡动画`);
      }
    }
    
    console.log('');
    console.log('4. 检查是否有全局过渡样式影响:');
    
    const globalTransition = await page.evaluate(() => {
      const fill = document.querySelector('.music-progress-fill');
      if (!fill) return null;
      
      const inlineStyle = fill.getAttribute('style') || '';
      
      const allStyles = [];
      let el = fill;
      while (el && el.nodeType === 1) {
        const tag = el.tagName.toLowerCase();
        const cls = el.className || '';
        const id = el.id || '';
        const selector = tag + (id ? '#' + id : '') + (cls ? '.' + String(cls).split(' ').join('.') : '');
        allStyles.push({
          selector,
          transition: getComputedStyle(el).transition
        });
        el = el.parentElement;
      }
      
      return {
        inlineStyle,
        parentChain: allStyles
      };
    });
    
    console.log(`   内联样式: ${globalTransition.inlineStyle || '无'}`);
    console.log('');
    console.log('   父元素链过渡属性:');
    for (const item of globalTransition.parentChain.slice(0, 8)) {
      console.log(`   ${item.selector}: ${item.transition}`);
    }
    
  } catch (error) {
    console.error('测试出错:', error.message);
  }
  
  await browser.close();
})();
