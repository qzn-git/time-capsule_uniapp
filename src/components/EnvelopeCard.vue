<template>
  <view :class="['envelope-card', { 'is-sealed': isSealed, 'is-delivered': isDelivered }]" @click="onOpen">
    <!-- 信封顶部倒三角封口 -->
    <view class="envelope-flap">
      <view class="flap-triangle"></view>
      <!-- 信戳 -->
      <view class="envelope-seal" v-if="letter.status === 'sealed' && !letter.isPublic">
        <view class="seal-inner" v-if="letter.seal && letter.seal !== 'none'">
          <text class="seal-icon">{{ getSealIcon(letter.seal) }}</text>
        </view>
        <view class="seal-inner seal-default" v-else></view>
      </view>
    </view>

    <!-- 信封内容区域 -->
    <view class="envelope-content">
      <!-- 状态标签 -->
      <view class="envelope-header">
        <text class="state-badge sealed" v-if="letter.status === 'sealed'">投递中</text>
        <text class="state-badge delivered" v-else>已送达</text>
      </view>

      <!-- 标题 -->
      <view class="envelope-title-row">
        <text class="envelope-title">{{ letter.title }}</text>
      </view>

      <!-- 内容预览 -->
      <view class="envelope-preview" v-if="letter.content">
        <text class="preview-text">{{ previewText }}</text>
      </view>

      <!-- 日期 -->
      <view class="envelope-date">
        <text class="date-text">{{ dateText }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import { formatDateShort } from '@/utils/util.js'

export default {
  name: 'EnvelopeCard',
  props: {
    letter: { type: Object, required: true },
    showToggle: { type: Boolean, default: false }
  },
  computed: {
    isSealed() {
      return this.letter.status === 'sealed' && !this.letter.isPublic
    },
    isDelivered() {
      return this.letter.status === 'delivered'
    },
    previewText() {
      if (!this.letter.content) return ''
      const text = this.letter.content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ')
      return text.length > 100 ? text.substring(0, 100) + '...' : text
    },
    dateText() {
      if (!this.letter.createTime || !this.letter.deliveryTime) return ''
      return `${formatDateShort(this.letter.createTime)} → ${formatDateShort(this.letter.deliveryTime)}`
    }
  },
  methods: {
    onOpen() {
      this.$emit('open', this.letter)
    },
    getSealIcon(sealId) {
      const sealMap = {
        none: '',
        time: '⏳',
        fire: '🔥',
        heart: '💗',
        flower: '🌸',
        star: '⭐',
        butterfly: '🦋',
        feather: '🪶',
        leaf: '🍂'
      }
      return sealMap[sealId] || ''
    }
  }
}
</script>

<style scoped>
.envelope-card {
  position: relative;
  min-height: 220px;
  background: #FFFFFF;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid #E8DFD4;
  box-shadow: 
    0 4px 16px rgba(45, 27, 14, 0.06),
    0 1px 3px rgba(139, 94, 52, 0.08);
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.envelope-card:hover {
  transform: translateY(-2px);
  box-shadow: 
    0 8px 24px rgba(45, 27, 14, 0.08),
    0 2px 8px rgba(139, 94, 52, 0.1);
}

/* 信封顶部倒三角封口 */
.envelope-flap {
  position: relative;
  height: 50px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 8px;
  background: #FFFFFF;
}

.flap-triangle {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 100px solid transparent;
  border-right: 100px solid transparent;
  border-bottom: 50px solid #FFF8F0;
  z-index: 1;
}

.flap-triangle::before {
  content: '';
  position: absolute;
  top: 2px;
  left: -97px;
  width: 0;
  height: 0;
  border-left: 97px solid transparent;
  border-right: 97px solid transparent;
  border-bottom: 48px solid #FFFFFF;
  z-index: 1;
}

.flap-triangle::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: -95px;
  width: 0;
  height: 0;
  border-left: 95px solid transparent;
  border-right: 95px solid transparent;
  border-bottom: 46px solid #E8DFD4;
  z-index: 0;
}

/* 信戳 */
.envelope-seal {
  position: relative;
  z-index: 10;
  margin-top: -15px;
}

.seal-inner {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, #C97B56 0%, #B95D22 50%, #9D4E1A 100%);
  box-shadow: 
    0 0 0 6px rgba(201, 123, 86, 0.2),
    0 2px 8px rgba(185, 93, 34, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: sealPulse 3s ease-in-out infinite;
}

.seal-inner.seal-default {
  background: linear-gradient(135deg, #C97B56 0%, #B95D22 50%, #9D4E1A 100%);
}

.seal-icon {
  font-size: 14px;
  color: white;
}

@keyframes sealPulse {
  0%, 100% { box-shadow: 0 0 0 6px rgba(201, 123, 86, 0.2), 0 2px 8px rgba(185, 93, 34, 0.3); }
  50% { box-shadow: 0 0 0 10px rgba(201, 123, 86, 0.15), 0 2px 12px rgba(185, 93, 34, 0.4); }
}

/* 信封内容区域 */
.envelope-content {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 24px 20px;
  background: #FFFFFF;
}

/* 状态标签 */
.envelope-header {
  display: flex;
  justify-content: flex-end;
}

.state-badge {
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  transition: all 0.3s;
}

.state-badge.sealed {
  background: linear-gradient(135deg, rgba(255, 193, 7, 0.2) 0%, rgba(255, 152, 0, 0.15) 100%);
  color: #E65100;
}

.state-badge.delivered {
  background: linear-gradient(135deg, rgba(76, 175, 80, 0.15) 0%, rgba(67, 160, 71, 0.12) 100%);
  color: #388E3C;
}

/* 标题区域 */
.envelope-title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.envelope-title {
  font-size: 18px;
  font-weight: 700;
  color: #2B170D;
  line-height: 1.4;
  flex: 1;
  letter-spacing: 0.3px;
}

/* 内容预览 */
.envelope-preview {
  margin-top: 4px;
}

.preview-text {
  font-size: 14px;
  color: #6B5344;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: pre-wrap;
}

/* 日期 */
.envelope-date {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px dashed #E8DFD4;
}

.date-text {
  font-size: 12px;
  color: #A08060;
  font-weight: 500;
}
</style>