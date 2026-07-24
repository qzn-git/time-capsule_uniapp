<template>
  <view class="page-container page-index">
    <DynamicBackground :theme="currentTheme" />

    <!-- PC端 Landing Page -->
    <view class="pc-landing">
      <PcNav
        current="index"
      ></PcNav>

      <!-- Hero 区域 -->
      <section class="pc-hero">
        <view class="pc-hero-bg"></view>
        <view class="pc-container">
          <view class="pc-badge">
            <view class="pc-badge-dot"></view>
            <text>给未来写一封信</text>
          </view>
          <h1 class="pc-hero-title">
            <span class="pc-gradient-text">时光信笺</span>
            <br>让文字穿越时间
          </h1>
          <view class="pc-hero-actions">
            <view class="pc-btn-primary" @click="goToCreate" v-if="!isAdmin">✎ 写一封信</view>
            <view class="pc-btn-secondary" @click="scrollToLetters">查看演示信笺</view>
          </view>
        </view>
      </section>

      <!-- 数据统计 -->
      <section class="pc-stats-bar">
        <view class="pc-container">
          <view class="pc-stats-total">
            <view class="pc-stats-ornament pc-stats-ornament--left"></view>
            <view class="pc-stats-body">
              <text class="pc-stats-label">时光信笺投递总计</text>
              <view class="pc-stats-counter">
                <text class="pc-stats-num">{{ letters.length }}</text>
                <text class="pc-stats-unit">封</text>
              </view>
              <view class="pc-stats-subtitle">每一封，都是穿越时间的思念</view>
            </view>
            <view class="pc-stats-ornament pc-stats-ornament--right"></view>
          </view>
        </view>
      </section>

      <!-- 功能特色 -->
      <section class="pc-section pc-features">
        <view class="pc-container">
          <view class="pc-section-header">
            <view class="pc-section-label">产品特色</view>
            <h2 class="pc-section-title">为什么选择时光信笺？</h2>
            <p class="pc-section-desc">以「时间的仪式感」为核心，围绕创建、等待、送达三个关键节点，打造完整的情感体验闭环。</p>
          </view>
          <view class="pc-feature-grid">
            <view class="pc-feature-card">
              <view class="pc-feature-icon">⏰</view>
              <h3>智能定时投递</h3>
              <p>设定精确送达日期，到期后系统自动将信笺推送给收信人，让心意准时抵达。</p>
            </view>
            <view class="pc-feature-card">
              <view class="pc-feature-icon">🎨</view>
              <h3>精美信纸模板</h3>
              <p>12种精心设计的信纸背景，搭配多种线条样式，为每封信注入独特的个人印记。</p>
            </view>
            <view class="pc-feature-card">
              <view class="pc-feature-icon">🤖</view>
              <h3>AI 智能润色</h3>
              <p>内置多种文风润色选项，温柔、文艺、幽默、励志、古风，让表达更加动人。</p>
            </view>
            <view class="pc-feature-card">
              <view class="pc-feature-icon">🔒</view>
              <h3>时光封印仪式</h3>
              <p>信笺创建后进入「封印」状态，带有精美的封印动画，还原拆信的仪式感。</p>
            </view>
          </view>
        </view>
      </section>

      <!-- 使用步骤 -->
      <section class="pc-section pc-steps-section">
        <view class="pc-container">
          <view class="pc-section-header">
            <view class="pc-section-label">使用流程</view>
            <h2 class="pc-section-title">四步开启时光之旅</h2>
          </view>
          <view class="pc-steps">
            <view class="pc-step">
              <view class="pc-step-num">01</view>
              <h4>写下心意</h4>
              <p>选择收信人，编辑文字内容，支持富文本排版与图片插入</p>
            </view>
            <view class="pc-step-arrow">→</view>
            <view class="pc-step">
              <view class="pc-step-num">02</view>
              <h4>设定时间</h4>
              <p>选择未来送达日期，可以是生日、纪念日或任何特殊时刻</p>
            </view>
            <view class="pc-step-arrow">→</view>
            <view class="pc-step">
              <view class="pc-step-num">03</view>
              <h4>封印信笺</h4>
              <p>选择心仪的信纸模板，完成封印仪式，等待时间流转</p>
            </view>
            <view class="pc-step-arrow">→</view>
            <view class="pc-step">
              <view class="pc-step-num">04</view>
              <h4>准时送达</h4>
              <p>到期自动通知收信人，拆开信封，感受穿越时光的温度</p>
            </view>
          </view>
        </view>
      </section>

      <!-- 演示信笺 -->
      <section class="pc-section pc-letters-section" id="pc-letters">
        <view class="pc-container">
          <view class="pc-section-header">
            <view class="pc-section-label">演示信笺</view>
            <h2 class="pc-section-title">来自时光的信</h2>
            <p class="pc-section-desc">预览所有演示信笺，感受时间的力量</p>
          </view>

          <!-- 信笺网格 -->
          <view class="pc-letter-grid" v-if="demoLetters.length > 0">
            <view
              v-for="letter in demoLetters"
              :key="letter._id"
              class="pc-letter-card"
              :class="'template-' + letter.templateId"
              @click="goToDetail(letter._id)"
            >
              <view class="pc-letter-card-top">
                <text class="pc-letter-title">{{ letter.title }}</text>
                <view class="pc-sealed-badges">
                  <text class="pc-status-tag" :class="letter.status">{{ getStatusText(letter.status) }}</text>
                </view>
              </view>
              <view class="pc-letter-preview">{{ getPreview(letter.content) }}</view>
              <view class="pc-letter-meta">
                <text class="pc-letter-date-range">{{ formatDateShort(letter.createdAt) }} → {{ formatDateShort(letter.deliveryTime) }}</text>
                <text v-if="letter.replies && letter.replies.length > 0" class="pc-reply-badge">{{ letter.replies.length }} 回信</text>
              </view>

            </view>
          </view>
        </view>
      </section>

      <!-- Footer -->
      <PcFooter></PcFooter>

      <!-- 信笺预览弹窗 -->
      <view class="letter-preview-mask" v-if="showPreviewModal && previewLetter" @click="closePreviewModal">
        <view class="letter-preview-modal" @click.stop>
          <view class="preview-modal-header">
            <text class="preview-modal-download" @click="saveLetterImage">⬇</text>
            <text class="preview-modal-close" @click="closePreviewModal">✕</text>
          </view>
          <view class="preview-modal-body">
            <view class="preview-letter-paper" ref="letterPaper" :class="'paper-' + (previewLetter.templateId || 'classic')">
              <view class="preview-recipient">
                <text class="preview-recipient-label">致</text>
                <text class="preview-recipient-name">{{ getRecipientName(previewLetter) }}</text>
                <text>：</text>
              </view>
              <view class="preview-content">
                <rich-text v-if="previewLetter.content" :nodes="previewLetter.content"></rich-text>
                <text v-else class="preview-empty">（信笺内容为空）</text>
              </view>
              <view class="preview-signature">
                <view class="preview-signature-row">
                  <view v-if="previewLetter.seal && previewLetter.seal !== 'none'" class="preview-seal-overlay" :class="'seal-color-' + previewLetter.seal">
                    <text class="preview-seal-icon">{{ getSealIcon(previewLetter.seal) }}</text>
                  </view>
                  <view class="preview-signature-name">{{ getSenderName(previewLetter) }}</view>
                </view>
                <view class="preview-signature-date">写于 {{ formatDateShort(previewLetter.createdAt) }}<text v-if="previewLetter.location"> · {{ previewLetter.location }}</text></view>
                <view class="preview-signature-sendto">寄往 {{ formatDateShort(previewLetter.deliveryTime) }}</view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { loadLetters, loadUser } from '@/utils/storage.js'
import { formatDateShort, getCountdown, getStatusText } from '@/utils/util.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground
  },
  data() {
    return {
      letters: [],
      stats: {
        sealed: 0,
        delivered: 0
      },
      currentTheme: 'warm',
      showPreviewModal: false,
      previewLetter: null,
      isAdmin: false
    }
  },
  computed: {
    demoLetters() {
      return this.letters.filter(l => l._id && l._id.startsWith('mock_'))
    }
  },
  onShow() {
    this.loadUserStatus()
    this.refreshLetters()
  },
  mounted() {
    this.loadTheme()
    this._themeHandler = (theme) => {
      this.currentTheme = theme
    }
    uni.$on('global-theme-changed', this._themeHandler)
  },
  beforeUnmount() {
    if (this._themeHandler) {
      uni.$off('global-theme-changed', this._themeHandler)
    }
  },
  methods: {
    loadUserStatus() {
      const user = loadUser()
      this.isAdmin = user.isAdmin || false
    },
    refreshLetters() {
      this.letters = loadLetters()
      this.calculateStats()
    },
    calculateStats() {
      const demo = this.demoLetters
      const stats = { sealed: 0, delivered: 0 }
      demo.forEach(l => {
        if (stats[l.status] !== undefined) {
          stats[l.status]++
        }
      })
      this.stats = stats
    },
    loadTheme() {
      try {
        const savedTheme = uni.getStorageSync('time_capsule_theme')
        if (savedTheme) {
          this.currentTheme = savedTheme
        }
      } catch (e) {}
    },
    formatDateShort,
    getStatusText,
    getTimeInfo(letter) {
      if (letter.status === 'sealed') {
        return '还有' + getCountdown(letter.deliveryTime).replace('还有 ', '') + '解锁'
      } else if (letter.openedAt) {
        return '拆封于' + formatDateShort(letter.openedAt)
      } else {
        return '送达于' + formatDateShort(letter.deliveryTime)
      }
    },
    getPreview(content) {
      if (!content) return ''
      return content.substring(0, 60) + '...'
    },
    goToDetail(id) {
      const letter = this.letters.find(l => l._id === id)
      if (letter) {
        this.previewLetter = letter
        this.showPreviewModal = true
      }
    },
    closePreviewModal() {
      this.showPreviewModal = false
      this.previewLetter = null
    },
    getRecipientName(letter) {
      if (letter.recipient && letter.recipient.nickname) {
        return letter.recipient.nickname
      }
      if (letter.recipient && letter.recipient.type) {
        const map = { self: '未来的自己', family: '亲人', friend: '朋友', lover: '爱人' }
        return map[letter.recipient.type] || '未来的自己'
      }
      return '未来的自己'
    },
    getSenderName(letter) {
      if (letter.sender && letter.sender.name) return letter.sender.name
      if (letter.senderName) return letter.senderName
      const user = loadUser()
    },
    getSealIcon(sealId) {
      const map = {
        time: '⏳',
        wax: '🔥',
        heart: '💝',
        flower: '🌸',
        star: '⭐',
        butterfly: '🦋',
        feather: '🪶',
        leaf: '🍂'
      }
      return map[sealId] || ''
    },
    async saveLetterImage() {
      try {
        uni.showLoading({ title: '生成中...' })
        const html2canvas = await this.loadHtml2canvas()
        const el = this.$refs.letterPaper
        const element = (el && el.$el) || el || document.querySelector('.letter-preview-modal .preview-letter-paper')
        if (!element || !(element instanceof HTMLElement)) {
          uni.hideLoading()
          uni.showToast({ title: '元素未找到', icon: 'none' })
          return
        }
        const canvas = await html2canvas(element, {
          backgroundColor: null,
          scale: 2,
          useCORS: true,
          logging: false
        })
        const dataUrl = canvas.toDataURL('image/png')
        const link = document.createElement('a')
        link.download = `时光信笺_${new Date().getTime()}.png`
        link.href = dataUrl
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        uni.hideLoading()
        uni.showToast({ title: '保存成功', icon: 'success' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: '保存失败：' + (e.message || ''), icon: 'none', duration: 3000 })
        console.error('saveLetterImage error:', e)
      }
    },
    loadHtml2canvas() {
      if (window.html2canvas) return Promise.resolve(window.html2canvas)
      return new Promise((resolve, reject) => {
        const script = document.createElement('script')
        const cdnList = [
          'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
          'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js'
        ]
        let index = 0
        const tryLoad = () => {
          if (index >= cdnList.length) {
            uni.showToast({ title: '截图库加载失败，请检查网络', icon: 'none' })
            reject(new Error('html2canvas load failed'))
            return
          }
          script.src = cdnList[index]
          script.onload = () => { resolve(window.html2canvas) }
          script.onerror = () => { index++; tryLoad() }
          document.head.appendChild(script)
        }
        tryLoad()
      })
    },
    goToCreate() {
      const user = loadUser()
      if (user.isAdmin) {
        uni.showToast({ title: '管理员无法访问写信功能', icon: 'none' })
        return
      }
      if (!user.hasLogin) {
        uni.showModal({
          title: '提示',
          content: '请先登录后再写信',
          confirmText: '去登录',
          success: (res) => {
            if (res.confirm) {
              uni.redirectTo({
                url: '/pages-pc/mine/mine'
              })
            }
          }
        })
        return
      }
      uni.navigateTo({
        url: '/pages-pc/create/create'
      })
    },
    scrollToLetters() {
      const el = document.getElementById('pc-letters')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
      }
    },
  }
}
</script>

<style scoped>
/* PC端 Landing Page 样式 */
.pc-landing {
  display: none;
}

@media (min-width: 769px) {
  .mobile-layout {
    display: none !important;
  }

  .page-container {
    padding-bottom: 0 !important;
  }

  .pc-landing {
    display: block;
    position: relative;
    min-height: 100vh;
    background: transparent;
    z-index: 10;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    -webkit-font-smoothing: antialiased;
  }

  .pc-container {
    max-width: 1100px;
    margin: 0 auto;
    padding: 0 2cm;
  }

  /* Hero */
  .pc-hero {
    position: relative;
    padding: 5rem 0 4rem;
    text-align: center;
    overflow: hidden;
    display: flex;
    justify-content: center;
  }

  .pc-hero .pc-container {
    max-width: 800px;
    margin: 0 auto;
    padding: 0 2rem;
    width: 100%;
    text-align: center;
  }

  .pc-hero-bg {
    position: absolute;
    inset: 0;
    background: transparent;
    z-index: 0;
  }

  .pc-hero-bg::before {
    content: '';
    position: absolute;
    top: -120px;
    right: -120px;
    width: 400px;
    height: 400px;
    background: radial-gradient(circle, rgba(212, 118, 60, 0.15) 0%, transparent 70%);
    border-radius: 50%;
  }

  .pc-hero-bg::after {
    content: '';
    position: absolute;
    bottom: -80px;
    left: -80px;
    width: 320px;
    height: 320px;
    background: radial-gradient(circle, rgba(196, 86, 74, 0.08) 0%, transparent 70%);
    border-radius: 50%;
  }

  .pc-hero .pc-container {
    position: relative;
    z-index: 1;
    padding: 3rem 2.5rem;
    background: rgba(255, 255, 255, 0.55);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border-radius: 28px;
    border: 1px solid rgba(255, 255, 255, 0.5);
    box-shadow: 0 8px 40px rgba(0, 0, 0, 0.1);
  }

  .pc-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    background: white;
    border: 1px solid #E8D5BF;
    border-radius: 100px;
    padding: 0.4rem 1.2rem;
    font-size: 0.85rem;
    color: #8B7355;
    margin-bottom: 1.5rem;
    box-shadow: 0 4px 24px rgba(45, 27, 14, 0.06);
  }

  .pc-badge-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #D4763C;
    animation: pulse 2s ease-in-out infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.5; transform: scale(1.3); }
  }

  .pc-hero-title {
    font-size: clamp(1.6rem, 4vw, 2.4rem);
    font-weight: 700;
    line-height: 1.2;
    color: #2D1B0E;
    margin-bottom: 1rem;
    letter-spacing: -0.02em;
    text-align: center;
    text-shadow: 0 2px 8px rgba(255, 255, 255, 0.6), 0 0 20px rgba(255, 255, 255, 0.3);
  }

  .pc-gradient-text {
    background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    filter: drop-shadow(0 2px 4px rgba(255, 255, 255, 0.4));
  }

  .pc-hero-sub {
    font-size: 1.05rem;
    color: #4A3A2A;
    max-width: 520px;
    margin: 0 auto 2rem;
    line-height: 1.8;
    font-weight: 500;
    text-shadow: 0 1px 6px rgba(255, 255, 255, 0.5), 0 0 15px rgba(255, 255, 255, 0.25);
  }

  .pc-hero-actions {
    display: flex;
    gap: 1rem;
    justify-content: center;
    flex-wrap: wrap;
  }

  .pc-btn-primary {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.9rem 2rem;
    background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
    color: white;
    border-radius: 12px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 8px 32px rgba(212, 118, 60, 0.3);
    transition: transform 0.2s, box-shadow 0.2s;
    border: none;
  }

  .pc-btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 40px rgba(212, 118, 60, 0.4);
  }

  .pc-btn-secondary {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.9rem 2rem;
    background: transparent;
    color: #D4763C;
    border-radius: 12px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    border: 2px solid #D4763C;
    transition: all 0.2s;
  }

  .pc-btn-secondary:hover {
    background: #D4763C;
    color: white;
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(212, 118, 60, 0.25);
  }

  /* 统计条 */
  .pc-stats-bar {
    padding: 3rem 0;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.6) 0%, rgba(255, 248, 240, 0.7) 50%, rgba(255, 255, 255, 0.6) 100%);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border-top: 1px solid rgba(232, 213, 191, 0.5);
    border-bottom: 1px solid rgba(232, 213, 191, 0.5);
    position: relative;
    overflow: hidden;
  }

  .pc-stats-bar::before {
    content: '';
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 200px;
    height: 100%;
    background: radial-gradient(ellipse at center, rgba(212, 118, 60, 0.06) 0%, transparent 70%);
    pointer-events: none;
  }

  .pc-stats-total {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2rem;
    padding: 1rem 0;
  }

  .pc-stats-body {
    text-align: center;
  }

  .pc-stats-label {
    display: block;
    font-size: 1rem;
    color: #8B7355;
    font-weight: 400;
    letter-spacing: 0.4em;
    text-transform: uppercase;
    margin-bottom: 0.75rem;
    text-shadow: 0 1px 2px rgba(255, 255, 255, 0.8);
  }

  .pc-stats-counter {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 0.3rem;
  }

  .pc-stats-num {
    font-size: 5rem;
    font-weight: 800;
    line-height: 1;
    background: linear-gradient(180deg, #E8A87C 0%, #D4763C 40%, #B8552A 100%);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 4px 12px rgba(212, 118, 60, 0.3));
    animation: statsPulse 3s ease-in-out infinite;
  }

  @keyframes statsPulse {
    0%, 100% { filter: drop-shadow(0 4px 12px rgba(212, 118, 60, 0.3)); }
    50% { filter: drop-shadow(0 4px 24px rgba(212, 118, 60, 0.5)); }
  }

  .pc-stats-unit {
    font-size: 1.4rem;
    font-weight: 600;
    color: #B8552A;
    letter-spacing: 0.2em;
    align-self: flex-end;
    padding-bottom: 0.6rem;
  }

  .pc-stats-subtitle {
    font-size: 0.85rem;
    color: #A8947A;
    font-weight: 400;
    margin-top: 0.5rem;
    letter-spacing: 0.2em;
    font-style: italic;
    text-shadow: 0 1px 3px rgba(255, 255, 255, 0.6);
  }

  .pc-stats-ornament {
    width: 80px;
    height: 1px;
    position: relative;
    flex-shrink: 0;
  }

  .pc-stats-ornament::before {
    content: '';
    position: absolute;
    top: 50%;
    width: 80px;
    height: 1px;
    background: linear-gradient(90deg, transparent, #D4A574, transparent);
  }

  .pc-stats-ornament::after {
    content: '◆';
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    font-size: 0.4rem;
    color: #D4A574;
  }

  .pc-stats-ornament--left::after {
    left: 0;
  }

  .pc-stats-ornament--right::after {
    right: 0;
  }

  /* Section通用 */
  .pc-section {
    padding: 4rem 0;
  }

  .pc-section-header {
    margin-bottom: 2rem;
    padding: 1.5rem 2rem;
    background: rgba(255, 255, 255, 0.65);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-radius: 16px;
    border: 1px solid rgba(255, 255, 255, 0.4);
    display: inline-block;
    max-width: 800px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
  }

  .pc-section-label {
    display: inline-block;
    font-size: 0.78rem;
    color: #D4763C;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    margin-bottom: 0.5rem;
    font-weight: 600;
  }

  .pc-section-title {
    font-size: clamp(1.5rem, 3vw, 2rem);
    font-weight: 700;
    line-height: 1.25;
    color: #2D1B0E;
    margin-bottom: 0.5rem;
  }

  .pc-section-desc {
    font-size: 1rem;
    color: #3D2E1F;
    line-height: 1.8;
    font-weight: 500;
    white-space: nowrap;
    margin-bottom: 0;
  }

  /* 功能特色 */
  .pc-features {
    background: transparent;
  }

  .pc-feature-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1.5rem;
  }

  .pc-feature-card {
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(232, 213, 191, 0.5);
    border-radius: 16px;
    padding: 1.8rem;
    transition: all 0.3s ease;
  }

  .pc-feature-card:hover {
    box-shadow: 0 8px 40px rgba(45, 27, 14, 0.08);
    transform: translateY(-4px);
    border-color: #D4763C;
  }

  .pc-feature-icon {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    background: rgba(212, 118, 60, 0.1);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 1rem;
    font-size: 1.5rem;
  }

  .pc-feature-card h3 {
    font-size: 1.05rem;
    font-weight: 700;
    margin-bottom: 0.5rem;
    color: #2D1B0E;
  }

  .pc-feature-card p {
    font-size: 0.88rem;
    color: #8B7355;
    line-height: 1.7;
  }

  /* 步骤 */
  .pc-steps-section {
    background: rgba(255, 255, 255, 0.4);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-top: 1px solid rgba(255, 255, 255, 0.3);
    border-bottom: 1px solid rgba(255, 255, 255, 0.3);
  }

  .pc-steps {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    margin-top: 2rem;
  }

  .pc-step {
    flex: 1;
    text-align: center;
    padding: 1.5rem 1rem;
    background: rgba(255, 250, 243, 0.9);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-radius: 16px;
    border: 1px solid rgba(232, 213, 191, 0.5);
    transform: translateZ(0);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  .pc-step-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
    color: white;
    font-size: 0.85rem;
    font-weight: 700;
    margin-bottom: 0.75rem;
  }

  .pc-step h4 {
    font-size: 1rem;
    font-weight: 700;
    margin-bottom: 0.4rem;
    color: #2D1B0E;
  }

  .pc-step p {
    font-size: 0.85rem;
    color: #8B7355;
    line-height: 1.6;
  }

  .pc-step-arrow {
    font-size: 1.5rem;
    color: #D4763C;
    align-self: center;
    font-weight: 700;
  }

  /* 信笺区域 */
  .pc-letters-section {
    background: transparent;
  }

  .pc-filter-bar {
    display: flex;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
    flex-wrap: wrap;
  }

  .pc-filter-tag {
    padding: 0.5rem 1.2rem;
    border-radius: 100px;
    font-size: 0.9rem;
    color: #8B7355;
    background: white;
    border: 1px solid #E8D5BF;
    cursor: pointer;
    transition: all 0.2s;
  }

  .pc-filter-tag:hover {
    border-color: #D4763C;
    color: #D4763C;
  }

  .pc-filter-tag.active {
    background: #D4763C;
    color: white;
    border-color: #D4763C;
  }

  .pc-letter-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 24rpx;
  }

  .pc-letter-card {
    background: white;
    border-radius: 20rpx;
    padding: 32rpx;
    position: relative;
    overflow: hidden;
    cursor: pointer;
    transition: all 0.3s;
    box-shadow: 0 4px 24px rgba(45, 27, 14, 0.06);
    border: 1px solid rgba(45, 27, 14, 0.06);
    min-height: 200px;
    display: flex;
    flex-direction: column;
  }

  .pc-letter-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 32px rgba(45, 27, 14, 0.12);
    border-color: rgba(212, 118, 60, 0.3);
  }

  .pc-letter-card.template-classic {
    background: linear-gradient(180deg, #FFFAF3 0%, #FFF3E4 100%);
    background-image: url("data:image/svg+xml,%3Csvg width='100' height='24' xmlns='http://www.w3.org/2000/svg'%3E%3Cline x1='0' y1='23' x2='100' y2='23' stroke='%23D4A574' stroke-width='0.5' opacity='0.12'/%3E%3C/svg%3E");
  }

  .pc-letter-card.template-warm {
    background: linear-gradient(180deg, #FFF7ED 0%, #FFEDD5 100%);
    background-image: url("data:image/svg+xml,%3Csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 20 Q10 12 20 20 T40 20' stroke='%23F59E0B' stroke-width='0.5' fill='none' opacity='0.1'/%3E%3C/svg%3E");
  }

  .pc-letter-card.template-pink {
    background: linear-gradient(180deg, #FDF2F8 0%, #FCE7F3 100%);
    background-image: url("data:image/svg+xml,%3Csvg width='24' height='24' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='12' cy='12' r='1.5' fill='%23EC4899' opacity='0.1'/%3E%3C/svg%3E");
  }

  .pc-letter-card.template-ocean {
    background: linear-gradient(135deg, #E8F4F8 0%, #D0E8F2 100%);
    background-image: url("data:image/svg+xml,%3Csvg width='60' height='30' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 15 Q15 5 30 15 T60 15' stroke='%2306B6D4' stroke-width='0.5' fill='none' opacity='0.12'/%3E%3C/svg%3E");
  }

  .pc-letter-card.template-green {
    background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%);
    background-image: url("data:image/svg+xml,%3Csvg width='30' height='30' xmlns='http://www.w3.org/2000/svg'%3E%3Cellipse cx='15' cy='15' rx='2' ry='5' fill='%2310B981' opacity='0.08' transform='rotate(45 15 15)'/%3E%3C/svg%3E");
  }

  .pc-letter-card.template-vintage {
    background: linear-gradient(135deg, #F5E6D3 0%, #E8D5BF 100%);
    background-image: url("data:image/svg+xml,%3Csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 0v40M0 20h40' stroke='%2392400E' stroke-width='0.3' opacity='0.06'/%3E%3C/svg%3E");
  }

  .pc-letter-card.template-starry {
    background: linear-gradient(135deg, #5a5a8a 0%, #6a6aaa 100%);
    background-image: url("data:image/svg+xml,%3Csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='30' cy='30' r='1' fill='%23FFF' opacity='0.25'/%3E%3Ccircle cx='10' cy='10' r='0.5' fill='%23FFF' opacity='0.2'/%3E%3Ccircle cx='50' cy='50' r='0.5' fill='%23FFF' opacity='0.2'/%3E%3C/svg%3E");
  }

  .pc-letter-card.template-night {
    background: linear-gradient(135deg, #505080 0%, #606090 100%);
    background-image: url("data:image/svg+xml,%3Csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='50' cy='10' r='3' fill='%23FFE44D' opacity='0.15'/%3E%3Ccircle cx='15' cy='45' r='0.8' fill='%23FFF' opacity='0.2'/%3E%3Ccircle cx='40' cy='50' r='0.6' fill='%23FFF' opacity='0.15'/%3E%3C/svg%3E");
  }

  .pc-letter-card-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 16rpx;
  }

  .pc-letter-title {
    font-size: 1.1rem;
    font-weight: 700;
    color: #2D1B0E;
    flex: 1;
    margin-right: 12rpx;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pc-status-tag {
    font-size: 0.75rem;
    padding: 4rpx 16rpx;
    border-radius: 20rpx;
    font-weight: 500;
    flex-shrink: 0;
  }

  .pc-status-tag.sealed {
    background: rgba(102, 126, 234, 0.1);
    color: #667EEA;
  }

  .pc-status-tag.delivered {
    background: #FFF7E0;
    color: #D4763C;
  }

  .pc-letter-meta {
    font-size: 0.78rem;
    color: #8B7355;
    margin-bottom: 8rpx;
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  .pc-letter-preview {
    font-size: 0.85rem;
    color: #6B5E52;
    line-height: 1.6;
    flex: 1;
    margin-bottom: 16rpx;
    overflow: hidden;
  }



  .pc-reply-badge {
    display: inline-block;
    padding: 2rpx 12rpx;
    color: #D4763C;
    font-size: 0.75rem;
    font-weight: 500;
    border-radius: 100px;
  }

  .pc-sealed-badges {
    display: flex;
    align-items: center;
    gap: 8rpx;
    flex-shrink: 0;
  }

  .pc-featured-badge {
    padding: 4rpx 16rpx;
    border-radius: 20rpx;
    font-size: 0.75rem;
    font-weight: 600;
    background: linear-gradient(135deg, #F6C445 0%, #E8A820 100%);
    color: #5C3D00;
  }

  /* 空状态 */
  .pc-empty-state {
    text-align: center;
    padding: 4rem 2rem;
    background: white;
    border-radius: 20px;
    border: 1px dashed #E8D5BF;
  }

  .pc-empty-icon {
    font-size: 3rem;
    margin-bottom: 1rem;
    opacity: 0.5;
  }

  .pc-empty-text {
    font-size: 1.1rem;
    color: #2D1B0E;
    margin-bottom: 0.5rem;
  }

  .pc-empty-sub {
    font-size: 0.9rem;
    color: #8B7355;
    margin-bottom: 1.5rem;
  }

  .pc-empty-btn {
    display: inline-flex;
  }

  /* 响应式 */
  @media (max-width: 1024px) {
    .pc-feature-grid {
      grid-template-columns: repeat(2, 1fr);
    }
    .pc-letter-grid {
      grid-template-columns: repeat(2, 1fr);
    }
    .pc-stats-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (max-width: 640px) {
    .pc-feature-grid {
      grid-template-columns: 1fr;
    }
    .pc-letter-grid {
      grid-template-columns: 1fr;
    }
    .pc-steps {
      flex-direction: column;
    }
    .pc-step-arrow {
      transform: rotate(90deg);
      padding: 0.5rem 0;
    }
    .pc-nav-links {
      display: none;
    }
  }

  /* 信笺预览弹窗 */
  .letter-preview-mask {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 200;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    box-sizing: border-box;
  }

  .letter-preview-modal {
    background: #FFFAF3;
    border-radius: 20px;
    width: 100%;
    max-width: 640px;
    max-height: 85vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  }

  .preview-modal-header {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    padding: 16px 24px;
    border-bottom: 1px solid rgba(45, 27, 14, 0.08);
    flex-shrink: 0;
  }

  .preview-modal-close {
    font-size: 1.3rem;
    color: #8B7355;
    cursor: pointer;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    transition: all 0.2s;
  }

  .preview-modal-download {
    font-size: 1.1rem;
    color: #8B7355;
    cursor: pointer;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    transition: all 0.2s;
    margin-right: 4px;
  }

  .preview-modal-download:hover {
    background: rgba(0, 0, 0, 0.06);
    color: #D4763C;
  }

  .preview-modal-close:hover {
    background: rgba(0, 0, 0, 0.06);
    color: #2D1B0E;
  }

  .preview-modal-body {
    overflow-y: auto;
    padding: 24px;
    flex: 1;
    min-height: 0;
  }

  .preview-letter-paper {
    padding: 32px 28px;
    border-radius: 16px;
    border: 1px solid #e8dfd4;
    font-size: 16px;
    line-height: 2;
    color: #333;
    background: linear-gradient(180deg, #FFFAF3 0%, #FFF3E4 100%);
  }

  .preview-letter-paper.paper-warm { background: linear-gradient(180deg, #FFF7ED 0%, #FFEDD5 100%); }
  .preview-letter-paper.paper-pink { background: linear-gradient(180deg, #FDF2F8 0%, #FCE7F3 100%); }
  .preview-letter-paper.paper-ocean { background: linear-gradient(135deg, #E8F4F8 0%, #D0E8F2 100%); }
  .preview-letter-paper.paper-green { background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%); }
  .preview-letter-paper.paper-vintage { background: linear-gradient(135deg, #F5E6D3 0%, #E8D5BF 100%); }
  .preview-letter-paper.paper-starry { background: linear-gradient(135deg, #5a5a8a 0%, #6a6aaa 100%); color: #fff; }
  .preview-letter-paper.paper-night { background: linear-gradient(135deg, #505080 0%, #606090 100%); color: #FFE44D; }
  .preview-letter-paper.paper-lavender { background: linear-gradient(135deg, #F3E8FF 0%, #E9D5FF 100%); }
  .preview-letter-paper.paper-sunset { background: linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%); }
  .preview-letter-paper.paper-sakura { background: linear-gradient(135deg, #FCE4EC 0%, #F8BBD0 100%); }
  .preview-letter-paper.paper-autumn { background: linear-gradient(135deg, #FFF8E1 0%, #FFECB3 100%); }

  .preview-letter-paper.paper-starry .preview-recipient,
  .preview-letter-paper.paper-night .preview-recipient {
    color: #fff;
  }

  .preview-letter-paper.paper-starry .preview-recipient-label,
  .preview-letter-paper.paper-night .preview-recipient-label {
    color: rgba(255,255,255,0.7);
  }

  .preview-letter-paper.paper-starry .preview-recipient-name,
  .preview-letter-paper.paper-night .preview-recipient-name {
    color: #FFE44D;
  }

  .preview-letter-paper.paper-starry .preview-signature,
  .preview-letter-paper.paper-night .preview-signature {
    border-top-color: rgba(255,255,255,0.3);
  }

  .preview-letter-paper.paper-starry .preview-signature-name,
  .preview-letter-paper.paper-night .preview-signature-name {
    color: #fff;
  }

  .preview-letter-paper.paper-starry .preview-signature-date,
  .preview-letter-paper.paper-starry .preview-signature-sendto,
  .preview-letter-paper.paper-night .preview-signature-date,
  .preview-letter-paper.paper-night .preview-signature-sendto {
    color: rgba(255,255,255,0.7);
  }

  .preview-recipient {
    font-size: 1rem;
    margin-bottom: 20px;
    color: #2D1B0E;
    font-weight: 500;
  }

  .preview-recipient-label {
    color: #8B7355;
  }

  .preview-recipient-name {
    font-weight: 600;
    color: #D4763C;
    font-size: 1.05rem;
  }

  .preview-content {
    min-height: 120px;
    margin-bottom: 28px;
    word-break: break-word;
  }

  .preview-empty {
    color: #999;
    font-style: italic;
  }

  .preview-signature {
    text-align: right;
    padding-top: 32rpx;
    border-top: 1px dashed #e8dfd4;
  }

  .preview-signature-row {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10rpx;
    margin-bottom: 6rpx;
  }

  .preview-signature-name {
    font-size: 1rem;
    font-weight: 600;
    color: #2D1B0E;
  }

  .preview-signature-date,
  .preview-signature-sendto {
    font-size: 0.85rem;
    color: #8B7355;
    margin-top: 4rpx;
  }

  .preview-seal-overlay {
    flex-shrink: 0;
    width: 113rpx;
    height: 113rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 3rpx solid;
    transform: rotate(-12deg);
    opacity: 0.65;
    pointer-events: none;
  }

  .preview-seal-icon {
    font-size: 56rpx;
    line-height: 1;
  }

  .preview-seal-overlay.seal-color-time   { border-color: #C97B56; color: #C97B56; }
  .preview-seal-overlay.seal-color-wax    { border-color: #D4352B; color: #D4352B; }
  .preview-seal-overlay.seal-color-heart  { border-color: #E8577C; color: #E8577C; }
  .preview-seal-overlay.seal-color-flower { border-color: #D4763C; color: #D4763C; }
  .preview-seal-overlay.seal-color-star   { border-color: #8B7355; color: #8B7355; }
  .preview-seal-overlay.seal-color-butterfly { border-color: #9B59B6; color: #9B59B6; }
  .preview-seal-overlay.seal-color-feather { border-color: #5DADE2; color: #5DADE2; }
  .preview-seal-overlay.seal-color-leaf   { border-color: #7D8B4A; color: #7D8B4A; }

  .preview-letter-paper.paper-starry .preview-seal-overlay,
  .preview-letter-paper.paper-night .preview-seal-overlay {
    opacity: 0.5;
  }

  @media (max-width: 768px) {
    .letter-preview-mask {
      padding: 0;
      align-items: flex-end;
    }

    .letter-preview-modal {
      max-width: 100%;
      max-height: 90vh;
      border-radius: 20px 20px 0 0;
    }
  }
}
</style>
