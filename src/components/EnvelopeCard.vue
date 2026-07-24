<template>
  <view :class="['envelope-card', variantClass, { 'is-sealed': isSealed }]" @click="onOpen">
    <view class="envelope-flap">
      <view class="seal-dot" v-if="letter.status === 'sealed' && !letter.isPublic"></view>
    </view>

    <view class="envelope-panel">
      <view class="envelope-header">
        <view class="envelope-icon">✉</view>
        <view class="envelope-state">
          <text class="state-label">{{ letter.isPublic ? '公开信封' : '私密信封' }}</text>
          <text class="state-badge" v-if="letter.status === 'sealed'">投递中</text>
          <text class="state-badge delivered" v-else>已送达</text>
        </view>
      </view>

      <view class="envelope-title-row">
        <text class="envelope-title">{{ letter.title }}</text>
        <text class="feature-tag" v-if="letter.isFeatured">精选</text>
      </view>

      <view class="envelope-content">
        <text class="envelope-hint">{{ hintText }}</text>
      </view>

      <view class="envelope-info-row">
        <text class="envelope-time">{{ formatDateShort(letter.createdAt) }}</text>
        <text class="envelope-reply" v-if="letter.replies && letter.replies.length > 0">{{ letter.replies.length }} 回信</text>
      </view>

      <view class="envelope-action">点击查看信笺内容</view>
    </view>

    <text v-if="showToggle" class="toggle-badge" @click.stop="onTogglePublic">{{ letter.isPublic ? '公开' : '私密' }}</text>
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
    hintText() {
      return (this.letter.status === 'delivered' || this.letter.isPublic) ? '点击打开信封查看内容' : '信封还未开启'
    },
    variantClass() {
      // Map templateId to a visual variant class
      const map = { wood: 'variant-wood', bamboo: 'variant-bamboo', scroll: 'variant-scroll', kraft: 'variant-kraft', translucent: 'variant-translucent' }
      return map[this.letter.templateId] || 'variant-kraft'
    }
  },
  methods: {
    onOpen() {
      this.$emit('open', this.letter)
    },
    onTogglePublic() {
      this.$emit('toggle-public', this.letter)
    },
    formatDateShort
  }
}
</script>

<style scoped>
.envelope-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 210px;
  border-radius: 18px;
  overflow: hidden;
  border: 1px solid rgba(157, 112, 65, 0.16);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: transform .2s ease, box-shadow .2s ease;
}

.envelope-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 24px 50px rgba(0, 0, 0, 0.1);
}

.envelope-flap {
  position: relative;
  height: 36px;
  background: rgba(255,255,255,0.95);
}

.envelope-flap::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -16px;
  height: 32px;
  background: inherit;
  transform: skewY(-4deg);
  border-bottom-left-radius: 18px;
  border-bottom-right-radius: 18px;
}

.envelope-card.is-sealed .envelope-flap::after {
  background: radial-gradient(circle at center top, rgba(255,255,255,0.9) 0%, rgba(255,245,230,0.6) 40%, transparent 60%);
}

.seal-dot {
  position: absolute;
  left: 50%;
  top: 8px;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  border-radius: 50%;
  background: #B95D22;
  box-shadow: 0 0 0 4px rgba(185,93,34,0.18);
}

.envelope-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 18px 16px;
  background: rgba(255,255,255,0.88);
  min-height: 170px;
}

.envelope-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.envelope-icon {
  width: 34px;
  height: 34px;
  line-height: 34px;
  text-align: center;
  border-radius: 10px;
  background: rgba(230, 205, 175, 0.35);
  color: #8B5A2B;
  font-size: 18px;
}

.envelope-state {
  display: flex;
  align-items: center;
  gap: 8px;
}

.state-label {
  color: #8D5E34;
  font-size: 12px;
}

.state-badge {
  padding: 2px 8px;
  border-radius: 12px;
  background: rgba(212, 118, 60, 0.12);
  color: #9D6F42;
  font-size: 12px;
}

.state-badge.delivered {
  background: rgba(95, 150, 90, 0.14);
  color: #5F965A;
}

.envelope-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.envelope-title {
  font-size: 18px;
  font-weight: 700;
  color: #2B170D;
  line-height: 1.3;
  flex: 1;
}

.feature-tag {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(217, 118, 63, 0.12);
  color: #D9763F;
  font-size: 12px;
}

.envelope-content {
  min-height: 44px;
}

.envelope-hint {
  display: block;
  color: #7F6B55;
  font-size: 13px;
  line-height: 1.6;
}

.envelope-info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #A68767;
  font-size: 12px;
}

.envelope-action {
  margin-top: 10px;
  padding: 10px 14px;
  border-radius: 999px;
  text-align: center;
  background: rgba(239, 157, 85, 0.12);
  color: #B15B22;
  font-size: 13px;
}

.toggle-badge {
  position: absolute;
  bottom: 16px;
  right: 16px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: #7A5233;
  background: rgba(255,255,255,0.8);
  border: 1px solid rgba(157, 112, 65, 0.16);
}

.envelope-card.is-sealed .toggle-badge {
  background: rgba(255, 239, 212, 0.95);
}

.envelope-card.is-sealed .envelope-panel {
  background: rgba(249, 240, 224, 0.95);
}

.envelope-card.is-sealed {
  border-color: rgba(156, 97, 33, 0.18);
}

/* Variants (visual approximations based on reference images) */
.variant-wood .envelope-panel {
  background: linear-gradient(180deg, #FCF7EE 0%, #F4E7D3 100%);
}

.variant-bamboo .envelope-panel {
  background: linear-gradient(180deg, #FCF9F1 0%, #F2EDE0 100%);
  background-image: repeating-linear-gradient(90deg, rgba(0,0,0,0.03) 0 1px, transparent 1px 10px);
}

.variant-scroll .envelope-panel {
  background: linear-gradient(180deg, #FFF7E6 0%, #FFEFDA 100%);
}

.variant-kraft .envelope-panel {
  background: linear-gradient(180deg, #F5E8D8 0%, #E9D1B8 100%);
}

.variant-translucent .envelope-panel {
  background: rgba(255,255,255,0.85);
  backdrop-filter: blur(8px);
}

</style>