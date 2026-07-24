const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  
  await page.goto('http://localhost:5177/');
  await page.waitForTimeout(3000);
  
  const result = await page.evaluate(() => {
    const uniCanvas = document.getElementById('particleCanvas');
    const realCanvas = uniCanvas ? uniCanvas.querySelector('canvas') : null;
    
    const bg = document.querySelector('.dynamic-bg');
    const bgGradient = bg ? bg.querySelector('.bg-gradient') : null;
    const bgGlows = bg ? bg.querySelectorAll('[class*="bg-glow"]') : [];
    
    const gradientStyle = bgGradient ? window.getComputedStyle(bgGradient) : null;
    const hasGradientAnimation = gradientStyle && gradientStyle.animationName !== 'none';
    
    const glowsHaveAnimation = Array.from(bgGlows).some(glow => {
      const style = window.getComputedStyle(glow);
      return style.animationName !== 'none';
    });
    
    return {
      canvasExists: !!realCanvas,
      canvasContext: realCanvas ? !!realCanvas.getContext('2d') : false,
      hasGradientAnimation: hasGradientAnimation,
      glowCount: bgGlows.length,
      glowsHaveAnimation: glowsHaveAnimation,
      gradientBackground: gradientStyle ? gradientStyle.background.substring(0, 100) : null,
      themeClass: bg ? Array.from(bg.classList).find(c => c.startsWith('bg-')) : null
    };
  });
  
  console.log('\n========== 动态效果验证 ==========');
  console.log('Canvas 存在:', result.canvasExists ? '✅' : '❌');
  console.log('Canvas 2D 上下文:', result.canvasContext ? '✅' : '❌');
  console.log('渐变流动动画:', result.hasGradientAnimation ? '✅' : '❌');
  console.log('浮动光晕数量:', result.glowCount);
  console.log('光晕动画:', result.glowsHaveAnimation ? '✅' : '❌');
  console.log('当前主题:', result.themeClass);
  console.log('渐变背景:', result.gradientBackground + '...');
  console.log('==================================\n');
  
  await browser.close();
})();
