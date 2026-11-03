<template>
  <view 
    class="pc-letter-card"
    :class="{ 'is-sealed': letter.status === 'sealed', 'is-delivered': letter.status === 'delivered', 'is-opening': isOpeningLocal }"
    @click="onOpen"
  >
    <!-- 精选标志 -->
    <image 
      v-if="letter.isFeatured" 
      class="pc-featured-badge" 
      src="/static/Featured.png" 
      mode="aspectFit"
    />
    
    <!-- 信封顶部倒三角封口 -->
    <view class="pc-letter-flap" :class="{ 'flap-open': flapOpened }">
      <view class="pc-flap-triangle"></view>
      <!-- 火漆蜡封 -->
      <view class="pc-wax-seal">
        <view class="wax-seal-normal" :class="{ 'crack': sealCracked }"></view>
        <view class="wax-seal-crack" :class="{ 'show': sealCracked }"></view>
      </view>
    </view>

    <!-- 信封内容区域 -->
    <view class="pc-letter-content" :class="{ 'content-hide': flapOpened }">
      <!-- 中间：标题和日期区域 -->
      <view class="pc-letter-main">
        <text class="pc-letter-title">{{ letter.title }}</text>
        <view class="pc-letter-dates">
          <text class="pc-date-text">{{ formatDateCompact(letter.createdAt) }} → {{ formatDateCompact(letter.deliveryTime) }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { formatDateCompact } from '@/utils/util.js'

export default {
  name: 'PcEnvelopeCard',
  props: {
    letter: { type: Object, required: true },
    isOpening: { type: Boolean, default: false }
  },
  data() {
    return {
      internalOpening: false,
      sealCracked: false,
      flapOpened: false
    }
  },
  computed: {
    isOpeningLocal() {
      return this.isOpening || this.internalOpening
    }
  },
  watch: {
    isOpening(newVal) {
      if (!newVal) {
        this.internalOpening = false
        this.sealCracked = false
        this.flapOpened = false
      }
    }
  },
  methods: {
    onOpen() {
      if (this.isOpeningLocal) {
        this.internalOpening = false
        this.sealCracked = false
        this.flapOpened = false
        this.$emit('close', this.letter)
        return
      }

      this.internalOpening = true
      this.sealCracked = true
      setTimeout(() => {
        this.flapOpened = true
      }, 600)
      setTimeout(() => {
        this.$emit('open', this.letter)
      }, 1200)
    },
    formatDateCompact(date) {
      return formatDateCompact(date)
    }
  }
}
</script>

<style scoped>
/* 信封卡片 */
.pc-letter-card {
  position: relative;
  min-width: 280px;
  max-width: 400px;
  width: 100%;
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

/* 精选标志 */
.pc-featured-badge {
  position: absolute;
  top: 13px;
  right: 8px;
  width: 40px;
  height: 40px;
  z-index: 10;
}

/* 信封顶部封口 - 倒三角 */
.pc-letter-flap {
  position: relative;
  height: 55px;
  background: transparent;
  transform-origin: top center;
  transition: transform 0.8s cubic-bezier(0.55, 0.06, 0.68, 0.19), opacity 0.6s ease;
  z-index: 5;
  opacity: 1;
}

.pc-letter-flap.flap-open {
  transform: translateY(-100%) scaleY(0.3);
  opacity: 0;
  z-index: 0;
}

.pc-flap-triangle {
  position: absolute;
  top: 0;
  left: -2px;
  width: calc(100% + 4px);
  height: 42px;
  background: linear-gradient(180deg, #E8D5BC 0%, #D4C4B0 60%, #C9B896 100%);
  clip-path: polygon(0 0, 100% 0, 100% 65%, 50% 100%, 0 65%);
  z-index: 1;
  border-left: 1px solid #B8A888;
  border-right: 1px solid #C4B4A0;
  border-top: 1px solid #C4B4A0;
}

.pc-flap-triangle::after {
  content: '';
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 12px;
  height: 12px;
  background: radial-gradient(circle at 30% 30%, #EDE4D6, #C4B4A0 50%, #A89888 100%);
  border-radius: 50%;
  border: 1px solid #A89888;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  z-index: 2;
}

/* 火漆蜡封容器 */
.pc-wax-seal {
  position: absolute;
  bottom: -20px;
  left: 50%;
  transform: translateX(-50%);
  width: 58px;
  height: 58px;
  z-index: 3;
}

/* 正常火漆印 */
.wax-seal-normal {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: transparent;
  background-image: url('../../../static/wax-seal.png');
  background-repeat: no-repeat;
  background-position: center center;
  background-size: contain;
  transition: all 0.6s ease;
  z-index: 1;
}

.wax-seal-normal.crack {
  animation: sealCrack 0.8s ease forwards;
}

/* 裂开的火漆印 */
.wax-seal-crack {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: transparent;
  background-image: url('../../../static/wax-seal-crack.png');
  background-repeat: no-repeat;
  background-position: center center;
  background-size: contain;
  opacity: 0;
  transform: scale(1.1);
  transition: all 0.6s ease;
  z-index: 2;
}

.wax-seal-crack.show {
  opacity: 1;
  transform: scale(1);
  animation: crackAppear 0.8s ease forwards;
}

@keyframes sealCrack {
  0% { 
    transform: scale(1);
    opacity: 1;
  }
  50% { 
    transform: scale(1.1);
    opacity: 0.5;
  }
  100% { 
    transform: scale(0.9);
    opacity: 0;
  }
}

@keyframes crackAppear {
  0% { 
    transform: scale(1.2);
    opacity: 0;
    filter: blur(2px);
  }
  50% { 
    transform: scale(1.05);
    opacity: 0.8;
  }
  100% { 
    transform: scale(1);
    opacity: 1;
    filter: blur(0);
  }
}

/* 信封内容区域 */
.pc-letter-content {
  position: relative;
  padding: 28px 20px 20px;
  background: transparent;
  min-height: 115px;
  transition: opacity 0.4s ease;
}

.pc-letter-content.content-hide {
  opacity: 0;
}

/* 中间：标题和日期区域 - 居中显示 */
.pc-letter-main {
  position: absolute;
  top: 40%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.pc-letter-title {
  font-size: 15px;
  font-weight: 600;
  color: #3D2E1F;
  letter-spacing: 1.5px;
  line-height: 1.5;
  font-family: 'STKaiti', 'Kaiti SC', serif;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 220px;
}

/* 日期区域 */
.pc-letter-dates {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;
}

.pc-date-text {
  font-size: 12px;
  color: #5C4033;
  font-family: 'STKaiti', 'Kaiti SC', serif;
  letter-spacing: 1px;
}
</style>