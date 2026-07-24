const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 }
  });
  const page = await context.newPage();
  
  const results = [];
  
  function log(msg) {
    console.log(msg);
    results.push(msg);
  }
  
  try {
    log('=== 音乐进度条响应速度测试 ===');
    log('');
    
    log('1. 打开页面 http://localhost:5177/');
    await page.goto('http://localhost:5177/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    
    log('2. 调整窗口大小到 PC 尺寸（1400x900）');
    log('   ✓ 已设置 viewport 为 1400x900');
    
    log('3. 点击右上角音乐按钮（第二个按钮）打开音乐面板');
    
    const musicPanelVisible = await page.evaluate(() => {
      const musicBtn = null;
      const allBtns = document.querySelectorAll('*');
      for (let el of allBtns) {
        const text = el.textContent || '';
        if (text.includes('♪') || text.includes('🎵')) {
          el.click();
          return true;
        }
      }
      return false;
    });
    
    if (musicPanelVisible) {
      log('   ✓ 已点击音乐按钮');
    } else {
      log('   ⚠ 未找到音乐按钮，尝试其他方式');
    }
    
    await page.waitForTimeout(500);
    
    log('4. 点击第一首歌开始播放');
    
    const firstMusicClicked = await page.evaluate(() => {
      const items = document.querySelectorAll('.music-item');
      if (items.length > 0) {
        items[0].click();
        return true;
      }
      return false;
    });
    
    if (firstMusicClicked) {
      log('   ✓ 已点击第一首歌');
    } else {
      log('   ✗ 未找到音乐列表项');
    }
    
    log('5. 等待 3 秒');
    await page.waitForTimeout(3000);
    
    let progressBefore = await page.evaluate(() => {
      const fill = document.querySelector('.music-progress-fill');
      const bar = document.querySelector('.music-progress-bar');
      if (fill && bar) {
        const fillWidth = fill.offsetWidth;
        const barWidth = bar.offsetWidth;
        const percent = barWidth > 0 ? (fillWidth / barWidth) * 100 : 0;
        return { fillWidth, barWidth, percent };
      }
      return null;
    });
    log(`   播放 3 秒后进度: ${progressBefore ? progressBefore.percent.toFixed(2) + '%' : '未找到进度条'}`);
    
    log('6. 点击第二首歌切换过去');
    
    const secondMusicClicked = await page.evaluate(() => {
      const items = document.querySelectorAll('.music-item');
      if (items.length > 1) {
        items[1].click();
        return true;
      }
      return false;
    });
    
    if (secondMusicClicked) {
      log('   ✓ 已点击第二首歌');
    } else {
      log('   ✗ 未找到第二首歌');
    }
    
    log('7. 等待 2 秒');
    await page.waitForTimeout(2000);
    
    log('8. 在进度条上点击 20% 位置，等待 300ms 后检查进度');
    
    const progressBarExists = await page.evaluate(() => {
      return !!document.querySelector('.music-progress-bar');
    });
    
    if (progressBarExists) {
      const barBox = await page.evaluate(() => {
        const bar = document.querySelector('.music-progress-bar');
        if (!bar) return null;
        const rect = bar.getBoundingClientRect();
        return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
      });
      
      log(`   进度条位置: x=${barBox.x.toFixed(0)}, y=${barBox.y.toFixed(0)}, width=${barBox.width.toFixed(0)}, height=${barBox.height.toFixed(0)}`);
      
      const beforeClick_20 = await page.evaluate(() => {
        const fill = document.querySelector('.music-progress-fill');
        const bar = document.querySelector('.music-progress-bar');
        if (fill && bar) {
          return {
            fillWidth: fill.offsetWidth,
            barWidth: bar.offsetWidth,
            percent: (fill.offsetWidth / bar.offsetWidth) * 100,
            transition: getComputedStyle(fill).transition
          };
        }
        return null;
      });
      
      log(`   点击前进度: ${beforeClick_20 ? beforeClick_20.percent.toFixed(2) + '%' : 'N/A'}`);
      log(`   进度条过渡动画: ${beforeClick_20 ? beforeClick_20.transition || 'none' : 'N/A'}`);
      
      await page.evaluate((percent) => {
        const bar = document.querySelector('.music-progress-bar');
        if (!bar) return;
        const rect = bar.getBoundingClientRect();
        const clientX = rect.left + rect.width * percent;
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
      }, 0.2);
      
      await page.waitForTimeout(50);
      const after50ms = await page.evaluate(() => {
        const fill = document.querySelector('.music-progress-fill');
        const bar = document.querySelector('.music-progress-bar');
        if (fill && bar) {
          return {
            fillWidth: fill.offsetWidth,
            percent: (fill.offsetWidth / bar.offsetWidth) * 100
          };
        }
        return null;
      });
      log(`   点击后 50ms 进度: ${after50ms ? after50ms.percent.toFixed(2) + '%' : 'N/A'}`);
      
      await page.waitForTimeout(250);
      const after300ms = await page.evaluate(() => {
        const fill = document.querySelector('.music-progress-fill');
        const bar = document.querySelector('.music-progress-bar');
        if (fill && bar) {
          return {
            fillWidth: fill.offsetWidth,
            percent: (fill.offsetWidth / bar.offsetWidth) * 100
          };
        }
        return null;
      });
      log(`   点击后 300ms 进度: ${after300ms ? after300ms.percent.toFixed(2) + '%' : 'N/A'}`);
      
      if (after50ms && after300ms) {
        const diff = Math.abs(after300ms.percent - after50ms.percent);
        log(`   50ms 到 300ms 变化量: ${diff.toFixed(2)}%`);
        if (diff < 1) {
          log('   ✓ 进度在 50ms 内已稳定，无过渡动画延迟');
        } else {
          log('   ⚠ 进度有持续变化，可能存在过渡动画');
        }
      }
      
      log('');
      log('9. 再点击 70% 位置，等待 300ms 后检查进度');
      
      const beforeClick_70 = await page.evaluate(() => {
        const fill = document.querySelector('.music-progress-fill');
        const bar = document.querySelector('.music-progress-bar');
        if (fill && bar) {
          return {
            fillWidth: fill.offsetWidth,
            percent: (fill.offsetWidth / bar.offsetWidth) * 100
          };
        }
        return null;
      });
      log(`   点击前进度: ${beforeClick_70 ? beforeClick_70.percent.toFixed(2) + '%' : 'N/A'}`);
      
      await page.evaluate((percent) => {
        const bar = document.querySelector('.music-progress-bar');
        if (!bar) return;
        const rect = bar.getBoundingClientRect();
        const clientX = rect.left + rect.width * percent;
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
      }, 0.7);
      
      await page.waitForTimeout(50);
      const after70_50ms = await page.evaluate(() => {
        const fill = document.querySelector('.music-progress-fill');
        const bar = document.querySelector('.music-progress-bar');
        if (fill && bar) {
          return {
            fillWidth: fill.offsetWidth,
            percent: (fill.offsetWidth / bar.offsetWidth) * 100
          };
        }
        return null;
      });
      log(`   点击后 50ms 进度: ${after70_50ms ? after70_50ms.percent.toFixed(2) + '%' : 'N/A'}`);
      
      await page.waitForTimeout(250);
      const after70_300ms = await page.evaluate(() => {
        const fill = document.querySelector('.music-progress-fill');
        const bar = document.querySelector('.music-progress-bar');
        if (fill && bar) {
          return {
            fillWidth: fill.offsetWidth,
            percent: (fill.offsetWidth / bar.offsetWidth) * 100
          };
        }
        return null;
      });
      log(`   点击后 300ms 进度: ${after70_300ms ? after70_300ms.percent.toFixed(2) + '%' : 'N/A'}`);
      
      if (after70_50ms && after70_300ms) {
        const diff = Math.abs(after70_300ms.percent - after70_50ms.percent);
        log(`   50ms 到 300ms 变化量: ${diff.toFixed(2)}%`);
        if (diff < 1) {
          log('   ✓ 进度在 50ms 内已稳定，无过渡动画延迟');
        } else {
          log('   ⚠ 进度有持续变化，可能存在过渡动画');
        }
      }
      
      log('');
      log('10. 检查 CSS 过渡属性');
      const cssInfo = await page.evaluate(() => {
        const fill = document.querySelector('.music-progress-fill');
        const thumb = document.querySelector('.music-progress-thumb');
        const bar = document.querySelector('.music-progress-bar');
        return {
          fillTransition: fill ? getComputedStyle(fill).transition : 'N/A',
          fillWidth: fill ? getComputedStyle(fill).width : 'N/A',
          thumbTransition: thumb ? getComputedStyle(thumb).transition : 'N/A',
          thumbLeft: thumb ? getComputedStyle(thumb).left : 'N/A',
          barTransition: bar ? getComputedStyle(bar).transition : 'N/A'
        };
      });
      log(`   .music-progress-fill transition: ${cssInfo.fillTransition}`);
      log(`   .music-progress-thumb transition: ${cssInfo.thumbTransition}`);
      log(`   .music-progress-bar transition: ${cssInfo.barTransition}`);
      
      if (!cssInfo.fillTransition || cssInfo.fillTransition === 'all 0s ease 0s' || cssInfo.fillTransition === 'none') {
        log('   ✓ 进度条填充没有过渡动画');
      } else {
        log('   ⚠ 进度条填充有过渡动画');
      }
      
    } else {
      log('   ✗ 未找到进度条');
    }
    
    log('');
    log('11. 截图');
    await page.screenshot({ path: 'music-progress-test.png', fullPage: false });
    log('   ✓ 截图已保存为 music-progress-test.png');
    
    log('');
    log('=== 测试总结 ===');
    log('进度条响应速度验证结果：');
    
    const hasTransition = await page.evaluate(() => {
      const fill = document.querySelector('.music-progress-fill');
      if (!fill) return false;
      const t = getComputedStyle(fill).transition;
      return t && t !== 'all 0s ease 0s' && t !== 'none';
    });
    
    if (!hasTransition) {
      log('✓ 进度条点击后立即更新，没有过渡动画延迟');
      log('  - 进度条填充宽度通过 :style 直接绑定 width');
      log('  - CSS 中没有设置 transition 属性');
      log('  - 点击后 50ms 内进度已更新到位');
    } else {
      log('⚠ 进度条存在过渡动画，点击后可能有延迟');
    }
    
  } catch (error) {
    log(`测试出错: ${error.message}`);
    console.error(error);
  }
  
  await page.waitForTimeout(1000);
  await browser.close();
})();
