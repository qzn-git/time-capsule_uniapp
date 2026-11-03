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
              <view class="pc-card-deco" aria-hidden="true">
                <svg class="pc-card-corner" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="40" cy="40" r="30" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 1.5" opacity="0.5" />
                  <circle cx="40" cy="40" r="22" fill="none" stroke="currentColor" stroke-width="0.8" />
                  <text x="40" y="32" text-anchor="middle" fill="currentColor" font-size="6" font-family="serif" letter-spacing="0.5">时光</text>
                  <text x="40" y="46" text-anchor="middle" fill="currentColor" font-size="11" font-family="serif">⏰</text>
                  <text x="40" y="58" text-anchor="middle" fill="currentColor" font-size="5" font-family="serif" letter-spacing="0.5">TIMING</text>
                </svg>
              </view>
              <view class="pc-card-spine"></view>
              <view class="pc-feature-icon">⏰</view>
              <h3>智能定时投递</h3>
              <p>设定精确送达日期，到期后系统自动将信笺推送给收信人，让心意准时抵达。</p>
            </view>
            <view class="pc-feature-card">
              <view class="pc-card-deco" aria-hidden="true">
                <svg class="pc-card-corner" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22 52 Q 12 52, 12 42 Q 12 33, 21 33 Q 23 22, 35 23 Q 41 14, 51 20 Q 61 18, 63 28 Q 72 30, 70 40 Q 72 50, 60 52 Z" fill="none" stroke="currentColor" stroke-width="1.2" />
                  <rect x="33" y="38" width="14" height="12" rx="1.8" fill="none" stroke="currentColor" stroke-width="1" />
                  <path d="M36 38 V 35 Q 36 31, 40 31 Q 44 31, 44 35 V 38" fill="none" stroke="currentColor" stroke-width="1" />
                  <circle cx="40" cy="44" r="1.3" fill="currentColor" />
                  <text x="40" y="64" text-anchor="middle" fill="currentColor" font-size="5" font-family="serif" letter-spacing="0.5">SYNC</text>
                </svg>
              </view>
              <view class="pc-card-spine"></view>
              <view class="pc-feature-icon">🔐</view>
              <h3>永久云端珍藏</h3>
              <p>信笺端到端加密，永久存档于云端，手机、电脑多端实时同步，多年后依然完好如初。</p>
            </view>
            <view class="pc-feature-card">
              <view class="pc-card-deco" aria-hidden="true">
                <svg class="pc-card-corner" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
                  <path d="M30 58 V 26 L 56 20 V 48" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
                  <ellipse cx="25" cy="58" rx="6.5" ry="4.8" fill="none" stroke="currentColor" stroke-width="1.2" />
                  <ellipse cx="51" cy="48" rx="6.5" ry="4.8" fill="none" stroke="currentColor" stroke-width="1.2" />
                  <path d="M56 20 L 56 16 Q 59 16, 61 18" fill="none" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" />
                  <text x="40" y="68" text-anchor="middle" fill="currentColor" font-size="5" font-family="serif" letter-spacing="0.5">MUSIC</text>
                </svg>
              </view>
              <view class="pc-card-spine"></view>
              <view class="pc-feature-icon">🎵</view>
              <h3>心情背景音乐</h3>
              <p>书写与开启时自动匹配专属背景音乐，让情绪随旋律流淌，时光的仪式感加倍。</p>
            </view>
            <view class="pc-feature-card">
              <view class="pc-card-deco" aria-hidden="true">
                <svg class="pc-card-corner" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="40" cy="40" r="26" fill="currentColor" opacity="0.18" />
                  <circle cx="40" cy="40" r="22" fill="none" stroke="currentColor" stroke-width="1" />
                  <path d="M40 28 L44 38 L54 38 L46 44 L49 54 L40 48 L31 54 L34 44 L26 38 L36 38 Z" fill="currentColor" opacity="0.45" />
                  <circle cx="40" cy="40" r="26" fill="none" stroke="currentColor" stroke-width="0.6" stroke-dasharray="1.5 1.5" />
                </svg>
              </view>
              <view class="pc-card-spine"></view>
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
              <view class="pc-card-deco" aria-hidden="true">
                <svg class="pc-card-corner" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
                  <rect x="10" y="18" width="36" height="24" rx="1.5" fill="none" stroke="currentColor" stroke-width="0.9" />
                  <path d="M10 18 L28 32 L46 18" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round" />
                  <path d="M14 21 L26 30" fill="none" stroke="currentColor" stroke-width="0.5" stroke-dasharray="1.5 1" />
                  <path d="M42 21 L30 30" fill="none" stroke="currentColor" stroke-width="0.5" stroke-dasharray="1.5 1" />
                </svg>
              </view>
              <view class="pc-step-num">01</view>
              <h4>写下心意</h4>
              <p>选择收信人，编辑文字内容，支持富文本排版与编辑</p>
            </view>
            <view class="pc-step-arrow">→</view>
            <view class="pc-step">
              <view class="pc-card-deco" aria-hidden="true">
                <svg class="pc-card-corner" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="30" cy="32" r="16" fill="none" stroke="currentColor" stroke-width="0.9" />
                  <line x1="30" y1="20" x2="30" y2="32" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" />
                  <line x1="30" y1="32" x2="38" y2="36" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" />
                  <line x1="30" y1="10" x2="30" y2="14" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" />
                  <line x1="30" y1="50" x2="30" y2="54" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" />
                  <line x1="8" y1="32" x2="12" y2="32" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" />
                  <line x1="48" y1="32" x2="52" y2="32" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" />
                </svg>
              </view>
              <view class="pc-step-num">02</view>
              <h4>设定时间</h4>
              <p>选择未来送达日期，可以是生日、纪念日或任何特殊时刻</p>
            </view>
            <view class="pc-step-arrow">→</view>
            <view class="pc-step">
              <view class="pc-card-deco" aria-hidden="true">
                <svg class="pc-card-corner" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="30" cy="30" r="18" fill="currentColor" opacity="0.22" />
                  <circle cx="30" cy="30" r="15" fill="none" stroke="currentColor" stroke-width="0.9" />
                  <path d="M30 21 L33 28 L40 28 L34 32 L36 39 L30 35 L24 39 L26 32 L20 28 L27 28 Z" fill="currentColor" opacity="0.5" />
                  <circle cx="30" cy="30" r="18" fill="none" stroke="currentColor" stroke-width="0.4" stroke-dasharray="1 1.2" />
                </svg>
              </view>
              <view class="pc-step-num">03</view>
              <h4>投递信笺</h4>
              <p>选择心仪的信纸模板，完成封印仪式，等待时间流转</p>
            </view>
            <view class="pc-step-arrow">→</view>
            <view class="pc-step">
              <view class="pc-card-deco" aria-hidden="true">
                <svg class="pc-card-corner" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 30 Q 22 22, 30 28 Q 38 22, 48 30" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" />
                  <path d="M30 28 L30 18" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" />
                  <path d="M27 16 L30 13 L33 16" fill="none" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" />
                  <path d="M14 38 Q 24 44, 32 38 Q 40 44, 48 38" fill="none" stroke="currentColor" stroke-width="0.6" stroke-linecap="round" />
                  <circle cx="30" cy="46" r="2" fill="currentColor" opacity="0.4" />
                </svg>
              </view>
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
            <PcEnvelopeCard
              v-for="letter in demoLetters"
              :key="letter._id"
              :letter="letter"
              :is-opening="showPreviewModal && previewLetter && previewLetter._id === letter._id"
              @open="onLetterOpen"
            />
          </view>
        </view>
      </section>

      <!-- Footer -->
      <PcFooter></PcFooter>

      <!-- 信笺预览弹窗 -->
      <PcLetterPreview 
        :visible="showPreviewModal" 
        :letter="previewLetter" 
        :sender-name="getSenderName()"
        @close="closePreviewModal" 
      />
    </view>
  </view>
</template>

<script>
import { loadLetters, loadUser } from '@/utils/storage.js'
import { formatDateShort, getCountdown, getStatusText } from '@/utils/util.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'
import PcEnvelopeCard from '@/components/PcEnvelopeCard.vue'
import PcLetterPreview from '@/components/PcLetterPreview.vue'

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground,
    PcEnvelopeCard,
    PcLetterPreview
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
  async onShow() {
    this.loadUserStatus()
    await this.refreshLetters()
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
    async refreshLetters() {
      this.letters = await loadLetters()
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
    formatDateCompact(dateStr) {
      if (!dateStr) return ''
      const d = new Date(dateStr)
      return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
    },
    getStatusText,
    getTimeInfo(letter) {
      if (letter.status === 'sealed') {
        return '还有' + getCountdown(letter.deliveryTime).replace('还有 ', '') + '送达'
      } else if (letter.openedAt) {
        return '拆封于' + formatDateShort(letter.openedAt)
      } else {
        return '送达于' + formatDateShort(letter.deliveryTime)
      }
    },
    getPreview(content) {
      if (!content) return ''
      const text = content.replace(/<[^>]+>/g, '')
      return text.substring(0, 80) + (text.length > 80 ? '...' : '')
    },
    getSealIcon(sealId) {
      const map = {
        none: '',
        time: '⏳',
        wax: '🔥',
        heart: '💗',
        flower: '🌸',
        star: '⭐',
        butterfly: '🦋',
        feather: '🪶',
        leaf: '🍂'
      }
      return map[sealId] || ''
    },
    goToDetail(id) {
      const letter = this.letters.find(l => l._id === id)
      if (letter) {
        this.previewLetter = letter
        this.showPreviewModal = true
      }
    },
    onLetterOpen(letter) {
      this.previewLetter = letter
      this.showPreviewModal = true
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
    getSenderName() {
      const user = loadUser()
      return user?.nickname || '时光旅人'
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
    padding: 3rem 0 2rem;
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
    position: relative;
    padding: 4rem 0;
  }

  .pc-section-header {
    margin-bottom: 2rem;
    padding: 1.5rem 0;
    display: inline-block;
    max-width: 800px;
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
    position: relative;
    overflow: hidden;
    background:
      linear-gradient(160deg,
        rgba(255, 252, 245, 0.97) 0%,
        rgba(255, 247, 235, 0.95) 50%,
        rgba(252, 240, 222, 0.97) 100%);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(212, 165, 116, 0.28);
    border-radius: 14px;
    padding: 1.8rem 1.6rem 1.6rem 1.9rem;
    transition: all 0.35s ease;
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.9) inset,
      0 2px 6px rgba(139, 94, 52, 0.05),
      0 8px 22px rgba(139, 94, 52, 0.06);
  }

  /* 卡片通用装饰层 */
  .pc-card-deco {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 0;
    overflow: hidden;
  }

  /* 信纸横线纹（仅在描述文字区） */
  .pc-feature-card::before,
  .pc-step::before {
    content: "";
    position: absolute;
    left: 1.6rem;
    right: 1rem;
    bottom: 1.2rem;
    height: 38%;
    background-image: repeating-linear-gradient(
      to bottom,
      transparent 0,
      transparent 22px,
      rgba(196, 154, 108, 0.18) 22px,
      rgba(196, 154, 108, 0.18) 23px
    );
    pointer-events: none;
    z-index: 0;
    opacity: 0.6;
  }

  /* 左侧信纸装订线 */
  .pc-card-spine {
    position: absolute;
    left: 1.1rem;
    top: 0.9rem;
    bottom: 0.9rem;
    width: 1px;
    background: linear-gradient(
      to bottom,
      transparent 0%,
      rgba(196, 86, 74, 0.45) 18%,
      rgba(196, 86, 74, 0.45) 82%,
      transparent 100%);
    pointer-events: none;
    z-index: 1;
  }

  /* 右上角信笺装饰 */
  .pc-card-corner {
    position: absolute;
    top: 0.7rem;
    right: 0.7rem;
    width: 54px;
    height: 54px;
    color: #B8552A;
    opacity: 0.32;
    pointer-events: none;
    z-index: 1;
  }

  /* 让卡片内部内容在装饰层之上 */
  .pc-feature-card > .pc-feature-icon,
  .pc-feature-card > h3,
  .pc-feature-card > p,
  .pc-step > .pc-step-num,
  .pc-step > h4,
  .pc-step > p {
    position: relative;
    z-index: 2;
  }

  .pc-feature-card:hover {
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.9) inset,
      0 6px 14px rgba(139, 94, 52, 0.08),
      0 14px 32px rgba(212, 118, 60, 0.14);
    transform: translateY(-4px);
    border-color: #D4763C;
  }

  .pc-feature-icon {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: linear-gradient(135deg, #FBEFD9 0%, #F4D8B0 100%);
    border: 1.5px solid rgba(212, 118, 60, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 1rem;
    font-size: 1.5rem;
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.9) inset,
      0 2px 4px rgba(139, 94, 52, 0.1);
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
    position: relative;
    overflow: hidden;
    flex: 1;
    text-align: center;
    padding: 1.6rem 1rem 1.4rem;
    background:
      linear-gradient(170deg,
        rgba(255, 252, 245, 0.97) 0%,
        rgba(255, 245, 230, 0.95) 50%,
        rgba(252, 238, 218, 0.97) 100%);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-radius: 14px;
    border: 1px solid rgba(212, 165, 116, 0.28);
    transform: translateZ(0);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.9) inset,
      0 2px 6px rgba(139, 94, 52, 0.05),
      0 8px 22px rgba(139, 94, 52, 0.06);
  }

  /* 步骤卡：横线更窄 */
  .pc-step::before {
    height: 28%;
    bottom: 1rem;
    opacity: 0.55;
  }

  .pc-step-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    background:
      radial-gradient(circle at 30% 30%, #E08A4A 0%, #C4564A 70%, #9E3F36 100%);
    color: #FFF8EE;
    font-size: 0.9rem;
    font-weight: 700;
    margin-bottom: 0.75rem;
    border: 1.5px solid #B8552A;
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.35) inset,
      0 -2px 4px rgba(106, 38, 26, 0.35) inset,
      0 3px 6px rgba(139, 94, 52, 0.25);
    text-shadow: 0 1px 1px rgba(106, 38, 26, 0.4);
    letter-spacing: 0.5px;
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

  /* 信封卡片 */
  .pc-letter-card {
    position: relative;
    min-height: 160px;
    background: linear-gradient(180deg, #F5E6D3 0%, #E8D5BC 50%, #F0E2D0 100%);
    border-radius: 4px;
    overflow: hidden;
    border: 1px solid #C9B896;
    box-shadow: 
      0 4px 12px rgba(139, 94, 52, 0.08),
      0 1px 3px rgba(139, 94, 52, 0.1);
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .pc-letter-card:hover {
    transform: translateY(-4px);
    box-shadow: 
      0 12px 32px rgba(45, 27, 14, 0.12),
      0 4px 12px rgba(212, 118, 60, 0.15);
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
    .pc-stats-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (max-width: 640px) {
    .pc-feature-grid {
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
}
</style>