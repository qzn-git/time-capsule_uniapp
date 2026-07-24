<template>
  <!-- #ifdef H5 -->
  <view class="dynamic-bg" :class="'bg-' + currentTheme">
    <view class="bg-gradient"></view>
    <view class="bg-glow-1"></view>
    <view class="bg-glow-2"></view>
    <view class="bg-glow-3"></view>
    <canvas 
      v-if="showParticles" 
      class="particle-canvas" 
      canvas-id="particleCanvas"
      id="particleCanvas"
    ></canvas>
    <view class="bg-overlay"></view>
  </view>
  <!-- #endif -->
</template>

<script>
export default {
  name: 'DynamicBackground',
  props: {
    theme: {
      type: String,
      default: 'warm'
    }
  },
  data() {
    return {
      currentTheme: 'warm',
      showParticles: true,
      particles: [],
      animationId: null,
      canvasCtx: null,
      canvasWidth: 0,
      canvasHeight: 0
    }
  },
  watch: {
    theme(newVal) {
      this.currentTheme = newVal
      this.initParticles()
    }
  },
  mounted() {
    // #ifdef H5
    this.currentTheme = this.theme
    this.initCanvas()
    window.addEventListener('resize', this.initCanvas)
    // #endif
  },
  beforeUnmount() {
    // #ifdef H5
    window.removeEventListener('resize', this.initCanvas)
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
    }
    // #endif
  },
  methods: {
    initCanvas() {
      // #ifdef H5
      const uniCanvas = document.getElementById('particleCanvas')
      if (!uniCanvas) return
      
      const realCanvas = uniCanvas.querySelector('canvas')
      if (!realCanvas) return
      
      const rect = uniCanvas.getBoundingClientRect()
      this.canvasWidth = rect.width
      this.canvasHeight = rect.height
      
      const dpr = window.devicePixelRatio || 1
      realCanvas.width = rect.width * dpr
      realCanvas.height = rect.height * dpr
      
      this.canvasCtx = realCanvas.getContext('2d')
      this.canvasCtx.scale(dpr, dpr)
      
      this.initParticles()
      this.animate()
      // #endif
    },
    initParticles() {
      this.particles = []
      const particleCount = this.getParticleCount()
      
      for (let i = 0; i < particleCount; i++) {
        const particleType = Math.random()
        let size, baseSize
        if (particleType < 0.7) {
          size = Math.random() * 2 + 1
          baseSize = Math.random() * 2 + 1
        } else if (particleType < 0.9) {
          size = Math.random() * 3 + 2
          baseSize = Math.random() * 3 + 2
        } else {
          size = Math.random() * 5 + 3
          baseSize = Math.random() * 5 + 3
        }
        
        this.particles.push({
          x: Math.random() * this.canvasWidth,
          y: Math.random() * this.canvasHeight,
          size: size,
          baseSize: baseSize,
          speedX: (Math.random() - 0.5) * this.getSpeed(),
          speedY: (Math.random() - 0.5) * this.getSpeed(),
          opacity: Math.random() * 0.5 + 0.2,
          baseOpacity: Math.random() * 0.5 + 0.2,
          color: this.getParticleColor(),
          twinkleSpeed: Math.random() * 0.03 + 0.005,
          twinkleOffset: Math.random() * Math.PI * 2,
          sizeVariation: Math.random() * 0.8 + 0.3,
          phaseX: Math.random() * Math.PI * 2,
          phaseY: Math.random() * Math.PI * 2,
          trail: []
        })
      }
    },
    getParticleCount() {
      const themeConfig = {
        warm: 45,
        sunset: 40,
        starry: 120,
        night: 100,
        ocean: 65,
        dream: 80,
        forest: 55,
        aurora: 90
      }
      return themeConfig[this.currentTheme] || 50
    },
    getSpeed() {
      const themeConfig = {
        warm: 0.3,
        sunset: 0.25,
        starry: 0.15,
        night: 0.1,
        ocean: 0.5,
        dream: 0.35,
        forest: 0.2,
        aurora: 0.4
      }
      return themeConfig[this.currentTheme] || 0.5
    },
    getParticleColor() {
      const themeConfig = {
        warm: ['rgba(255, 220, 170, ', 'rgba(255, 200, 140, ', 'rgba(255, 240, 200, ', 'rgba(255, 180, 100, '],
        sunset: ['rgba(255, 200, 150, ', 'rgba(255, 180, 130, ', 'rgba(255, 220, 180, ', 'rgba(255, 150, 100, '],
        starry: ['rgba(200, 220, 255, ', 'rgba(180, 200, 240, ', 'rgba(220, 230, 250, ', 'rgba(160, 190, 230, ', 'rgba(180, 210, 245, '],
        night: ['rgba(255, 200, 220, ', 'rgba(255, 180, 200, ', 'rgba(255, 220, 230, ', 'rgba(240, 160, 190, '],
        ocean: ['rgba(150, 220, 255, ', 'rgba(100, 200, 240, ', 'rgba(200, 240, 255, ', 'rgba(80, 180, 230, '],
        dream: ['rgba(255, 200, 230, ', 'rgba(220, 200, 255, ', 'rgba(240, 220, 255, ', 'rgba(255, 220, 240, ', 'rgba(200, 180, 230, '],
        forest: ['rgba(150, 230, 180, ', 'rgba(100, 210, 150, ', 'rgba(200, 240, 210, ', 'rgba(80, 180, 130, '],
        aurora: ['rgba(150, 230, 180, ', 'rgba(120, 210, 160, ', 'rgba(180, 240, 200, ', 'rgba(100, 200, 150, ', 'rgba(140, 220, 170, ']
      }
      const colors = themeConfig[this.currentTheme] || themeConfig.warm
      return colors[Math.floor(Math.random() * colors.length)]
    },
    animate() {
      if (!this.canvasCtx) return
      
      this.canvasCtx.clearRect(0, 0, this.canvasWidth, this.canvasHeight)
      const time = Date.now() / 1000
      
      this.particles.forEach((particle, index) => {
        particle.trail.push({ x: particle.x, y: particle.y, opacity: particle.opacity })
        if (particle.trail.length > 10) particle.trail.shift()
        
        particle.x += particle.speedX
        particle.y += particle.speedY
        
        if (this.currentTheme === 'dream' || this.currentTheme === 'warm') {
          particle.x += Math.sin(time * 0.8 + index + particle.phaseX) * 0.5
          particle.y += Math.cos(time * 0.6 + index + particle.phaseY) * 0.4
        } else if (this.currentTheme === 'ocean') {
          particle.x += Math.sin(time * 0.5 + particle.phaseX) * 0.7
          particle.y += Math.cos(time * 0.3 + particle.phaseY) * 0.5
        } else if (this.currentTheme === 'aurora') {
          particle.x += Math.sin(time * 0.3 + particle.phaseX) * 0.6
          particle.y += Math.cos(time * 0.4 + particle.phaseY) * 0.7
        } else if (this.currentTheme === 'forest') {
          particle.y += 0.2
          particle.x += Math.sin(time + index + particle.phaseX) * 0.4
        } else if (this.currentTheme === 'sunset') {
          particle.y -= 0.15
          particle.x += Math.sin(time * 0.5 + particle.phaseX) * 0.3
        }
        
        if (particle.x < -30) particle.x = this.canvasWidth + 30
        if (particle.x > this.canvasWidth + 30) particle.x = -30
        if (particle.y < -30) particle.y = this.canvasHeight + 30
        if (particle.y > this.canvasHeight + 30) particle.y = -30
        
        const twinkle = Math.sin(time * particle.twinkleSpeed * 20 + particle.twinkleOffset)
        const burst = Math.sin(time * particle.twinkleSpeed * 40 + particle.twinkleOffset * 2) > 0.9 ? 0.4 : 0
        particle.opacity = particle.baseOpacity + twinkle * 0.5 + burst
        particle.opacity = Math.max(0.05, Math.min(1, particle.opacity))
        
        particle.size = Math.max(0.5, particle.baseSize + twinkle * particle.sizeVariation)
        
        if (particle.trail.length > 1) {
          particle.trail.forEach((point, idx) => {
            const trailOpacity = (idx / particle.trail.length) * particle.opacity * 0.35
            const trailSize = Math.max(0.5, (idx / particle.trail.length) * particle.size * 0.6)
            const gradient = this.canvasCtx.createRadialGradient(
              point.x, point.y, 0,
              point.x, point.y, trailSize * 2
            )
            gradient.addColorStop(0, particle.color + trailOpacity + ')')
            gradient.addColorStop(1, particle.color + '0)')
            this.canvasCtx.beginPath()
            this.canvasCtx.arc(point.x, point.y, trailSize * 2, 0, Math.PI * 2)
            this.canvasCtx.fillStyle = gradient
            this.canvasCtx.fill()
          })
        }
        
        const outerGlow = this.canvasCtx.createRadialGradient(
          particle.x, particle.y, 0,
          particle.x, particle.y, particle.size * 5
        )
        outerGlow.addColorStop(0, particle.color + (particle.opacity * 0.4) + ')')
        outerGlow.addColorStop(0.3, particle.color + (particle.opacity * 0.15) + ')')
        outerGlow.addColorStop(1, particle.color + '0)')
        
        this.canvasCtx.beginPath()
        this.canvasCtx.arc(particle.x, particle.y, particle.size * 5, 0, Math.PI * 2)
        this.canvasCtx.fillStyle = outerGlow
        this.canvasCtx.fill()
        
        const midGlow = this.canvasCtx.createRadialGradient(
          particle.x, particle.y, 0,
          particle.x, particle.y, particle.size * 3
        )
        midGlow.addColorStop(0, particle.color + (particle.opacity * 0.7) + ')')
        midGlow.addColorStop(0.4, particle.color + (particle.opacity * 0.3) + ')')
        midGlow.addColorStop(1, particle.color + '0)')
        
        this.canvasCtx.beginPath()
        this.canvasCtx.arc(particle.x, particle.y, particle.size * 3, 0, Math.PI * 2)
        this.canvasCtx.fillStyle = midGlow
        this.canvasCtx.fill()
        
        const coreGradient = this.canvasCtx.createRadialGradient(
          particle.x - particle.size * 0.3, particle.y - particle.size * 0.3, 0,
          particle.x, particle.y, particle.size
        )
        coreGradient.addColorStop(0, 'rgba(255, 255, 255, ' + Math.min(1, particle.opacity + 0.5) + ')')
        coreGradient.addColorStop(0.3, 'rgba(255, 255, 255, ' + Math.min(1, particle.opacity + 0.2) + ')')
        coreGradient.addColorStop(0.6, particle.color + Math.min(1, particle.opacity + 0.3) + ')')
        coreGradient.addColorStop(1, particle.color + particle.opacity + ')')
        
        this.canvasCtx.beginPath()
        this.canvasCtx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
        this.canvasCtx.fillStyle = coreGradient
        this.canvasCtx.fill()
        
        this.particles.forEach((otherParticle, otherIndex) => {
          if (index !== otherIndex && index < otherIndex) {
            const dx = particle.x - otherParticle.x
            const dy = particle.y - otherParticle.y
            const distance = Math.sqrt(dx * dx + dy * dy)
            
            if (distance < 150) {
              const avgOpacity = (particle.opacity + otherParticle.opacity) / 2
              const lineOpacity = 0.1 * avgOpacity * (1 - distance / 150)
              
              const gradient = this.canvasCtx.createLinearGradient(
                particle.x, particle.y,
                otherParticle.x, otherParticle.y
              )
              gradient.addColorStop(0, particle.color + lineOpacity + ')')
              gradient.addColorStop(0.5, particle.color + (lineOpacity * 0.5) + ')')
              gradient.addColorStop(1, otherParticle.color + lineOpacity + ')')
              
              this.canvasCtx.beginPath()
              this.canvasCtx.moveTo(particle.x, particle.y)
              this.canvasCtx.lineTo(otherParticle.x, otherParticle.y)
              this.canvasCtx.strokeStyle = gradient
              this.canvasCtx.lineWidth = 0.5
              this.canvasCtx.stroke()
            }
          }
        })
      })
      
      this.animationId = requestAnimationFrame(this.animate)
    }
  }
}
</script>

<style scoped>
/* #ifdef H5 */
.dynamic-bg {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  transform: translateZ(0);
  will-change: transform;
}

.particle-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
}

.bg-gradient {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 0;
  background-size: 200% 200%;
  animation: gradientShift 15s ease-in-out infinite;
}

@keyframes gradientShift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

.bg-glow-1,
.bg-glow-2,
.bg-glow-3 {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  z-index: 1;
  opacity: 0.5;
}

.bg-glow-1 {
  width: 500px;
  height: 500px;
  top: -150px;
  left: -150px;
  animation: float1 12s ease-in-out infinite;
}

.bg-glow-2 {
  width: 450px;
  height: 450px;
  bottom: -100px;
  right: -100px;
  animation: float2 15s ease-in-out infinite;
}

.bg-glow-3 {
  width: 400px;
  height: 400px;
  top: 40%;
  left: 55%;
  animation: float3 18s ease-in-out infinite;
}

@keyframes float1 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(80px, 60px) scale(1.1); }
  66% { transform: translate(40px, 100px) scale(0.95); }
}

@keyframes float2 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(-60px, -80px) scale(1.05); }
  66% { transform: translate(-100px, -40px) scale(1.15); }
}

@keyframes float3 {
  0%, 100% { transform: translate(-50%, -50%) scale(1); }
  50% { transform: translate(-30%, -40%) scale(1.2); }
}

.bg-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 3;
  background: radial-gradient(ellipse at center, transparent 0%, rgba(0, 0, 0, 0.03) 100%);
}

.bg-warm .bg-gradient {
  background: linear-gradient(135deg, #FFF5E6 0%, #FFE0C4 25%, #FFC896 50%, #FFB078 75%, #FFD4A8 100%);
}

.bg-warm .bg-glow-1 {
  background: radial-gradient(circle, rgba(255, 180, 100, 0.45) 0%, transparent 70%);
}

.bg-warm .bg-glow-2 {
  background: radial-gradient(circle, rgba(255, 150, 80, 0.35) 0%, transparent 70%);
}

.bg-warm .bg-glow-3 {
  background: radial-gradient(circle, rgba(255, 210, 150, 0.4) 0%, transparent 70%);
}

.bg-starry .bg-gradient {
  background: linear-gradient(135deg, #F8FAFC 0%, #E8F0F8 25%, #D8E4F4 50%, #E2ECF8 75%, #F0F5FA 100%);
}

.bg-starry .bg-glow-1 {
  background: radial-gradient(circle, rgba(180, 200, 240, 0.35) 0%, transparent 70%);
}

.bg-starry .bg-glow-2 {
  background: radial-gradient(circle, rgba(150, 190, 230, 0.3) 0%, transparent 70%);
}

.bg-starry .bg-glow-3 {
  background: radial-gradient(circle, rgba(200, 210, 245, 0.25) 0%, transparent 70%);
}

.bg-aurora .bg-gradient {
  background: linear-gradient(135deg, #F0FFF4 0%, #E0F8E8 25%, #C8F0D8 50%, #D8F0E0 75%, #F0FFF8 100%);
}

.bg-aurora .bg-glow-1 {
  background: radial-gradient(circle, rgba(120, 220, 170, 0.3) 0%, transparent 70%);
}

.bg-aurora .bg-glow-2 {
  background: radial-gradient(circle, rgba(100, 200, 150, 0.25) 0%, transparent 70%);
}

.bg-aurora .bg-glow-3 {
  background: radial-gradient(circle, rgba(150, 230, 180, 0.2) 0%, transparent 70%);
}

.bg-dream .bg-gradient {
  background: linear-gradient(135deg, #FFF0F5 0%, #F8E4F0 25%, #E8C8E0 50%, #D8B4D0 75%, #E8D4F0 100%);
}

.bg-dream .bg-glow-1 {
  background: radial-gradient(circle, rgba(255, 150, 200, 0.4) 0%, transparent 70%);
}

.bg-dream .bg-glow-2 {
  background: radial-gradient(circle, rgba(200, 120, 220, 0.35) 0%, transparent 70%);
}

.bg-dream .bg-glow-3 {
  background: radial-gradient(circle, rgba(220, 150, 255, 0.3) 0%, transparent 70%);
}

.bg-ocean .bg-gradient {
  background: linear-gradient(135deg, #E0F7FA 0%, #B2EBF2 25%, #80DEEA 50%, #4DD0E1 75%, #26C6DA 100%);
}

.bg-ocean .bg-glow-1 {
  background: radial-gradient(circle, rgba(100, 200, 255, 0.35) 0%, transparent 70%);
}

.bg-ocean .bg-glow-2 {
  background: radial-gradient(circle, rgba(50, 180, 220, 0.3) 0%, transparent 70%);
}

.bg-ocean .bg-glow-3 {
  background: radial-gradient(circle, rgba(150, 220, 255, 0.4) 0%, transparent 70%);
}

.bg-sunset .bg-gradient {
  background: linear-gradient(135deg, #FFFAF0 0%, #FFE4C4 25%, #FFB347 50%, #FFA07A 75%, #FFDAB9 100%);
}

.bg-sunset .bg-glow-1 {
  background: radial-gradient(circle, rgba(255, 120, 80, 0.35) 0%, transparent 70%);
}

.bg-sunset .bg-glow-2 {
  background: radial-gradient(circle, rgba(255, 150, 50, 0.3) 0%, transparent 70%);
}

.bg-sunset .bg-glow-3 {
  background: radial-gradient(circle, rgba(255, 180, 100, 0.25) 0%, transparent 70%);
}

.bg-forest .bg-gradient {
  background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 25%, #A5D6A7 50%, #66BB6A 75%, #81C784 100%);
}

.bg-forest .bg-glow-1 {
  background: radial-gradient(circle, rgba(80, 180, 120, 0.35) 0%, transparent 70%);
}

.bg-forest .bg-glow-2 {
  background: radial-gradient(circle, rgba(120, 200, 150, 0.3) 0%, transparent 70%);
}

.bg-forest .bg-glow-3 {
  background: radial-gradient(circle, rgba(150, 220, 180, 0.25) 0%, transparent 70%);
}

.bg-night .bg-gradient {
  background: linear-gradient(135deg, #FFF5F5 0%, #FFF0F5 25%, #FFE0EC 50%, #FFE8F0 75%, #FFF8FA 100%);
}

.bg-night .bg-glow-1 {
  background: radial-gradient(circle, rgba(255, 180, 200, 0.3) 0%, transparent 70%);
}

.bg-night .bg-glow-2 {
  background: radial-gradient(circle, rgba(255, 160, 180, 0.25) 0%, transparent 70%);
}

.bg-night .bg-glow-3 {
  background: radial-gradient(circle, rgba(255, 200, 210, 0.2) 0%, transparent 70%);
}
/* #endif */
</style>
