<template>
  <!-- #ifdef H5 -->
  <footer class="pc-footer">
    <view class="pc-container">
      <view class="pc-footer-brand">
        <text class="pc-footer-logo">✉ 时光信笺</text>
        <p>让每一段值得被记住的情感<br>都能穿越时间，在最重要的时刻准时抵达。</p>
        <view class="pc-footer-tip" @click="openTip">
          <text class="pc-footer-tip-heart">♥</text> 支持作者
        </view>
      </view>
      <view class="pc-footer-meta">
        <text>时光信笺 · 给未来写一封信</text>
      </view>
    </view>
  </footer>
  <TipModal></TipModal>
  <!-- #endif -->
</template>

<script>
import { useTipStore } from '@/store/tip.js'
import TipModal from '@/components/TipModal.vue'

export default {
  name: 'PcFooter',
  components: {
    TipModal
  },
  data() {
    return {
      tipStore: useTipStore()
    }
  },
  methods: {
    openTip() {
      this.tipStore.open()
    }
  }
}
</script>

<style scoped>
/* #ifdef H5 */
.pc-footer {
  background: rgba(45, 27, 14, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  color: rgba(255, 255, 255, 0.7);
  padding: 3rem 0 1.5rem;
  text-align: center;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  margin-top: auto;
}

.pc-container {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 2rem;
  position: relative;
}

.pc-footer-brand {
  margin-bottom: 1.5rem;
}

.pc-footer-logo {
  display: block;
  font-size: 1.3rem;
  font-weight: 700;
  color: white;
  margin-bottom: 0.5rem;
}

.pc-footer-brand p {
  font-size: 0.9rem;
  max-width: 420px;
  margin: 0 auto;
  line-height: 1.7;
}

.pc-footer-tip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 18px;
  padding: 8px 22px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(212, 118, 60, 0.5);
  border-radius: 100px;
  font-size: 0.9rem;
  color: #fff;
  cursor: pointer;
  transition: all 0.3s ease;
}

.pc-footer-tip:hover {
  background: rgba(212, 118, 60, 0.25);
  border-color: rgba(212, 118, 60, 0.9);
}

.pc-footer-tip-heart {
  color: #FF8A80;
}

.pc-footer-qr {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
}

.qr-entry {
  position: relative;
  cursor: pointer;
}

.qr-entry-text {
  display: inline-block;
  padding: 8px 18px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 100px;
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.85);
  transition: all 0.3s ease;
}

.qr-entry:hover .qr-entry-text {
  background: rgba(212, 118, 60, 0.2);
  border-color: rgba(212, 118, 60, 0.5);
  color: white;
}

.qr-popup {
  position: absolute;
  bottom: calc(100% + 12px);
  right: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  opacity: 0;
  visibility: hidden;
  transform: translateY(8px);
  transition: all 0.3s ease;
  pointer-events: none;
}

.qr-entry:hover .qr-popup {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
  pointer-events: auto;
}

.qr-code {
  width: 200px;
  height: 200px;
  border-radius: 8px;
  background: white;
  display: block;
}

.qr-label {
  font-size: 0.78rem;
  color: #8B7355;
  white-space: nowrap;
}

.pc-footer-meta {
  padding-top: 1.5rem;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.4);
}

@media (max-width: 768px) {
  .pc-footer {
    display: none;
  }
}

@media (max-width: 900px) {
  .pc-footer-qr {
    position: static;
    transform: none;
    margin-top: 1.5rem;
  }
  
  .qr-popup {
    position: static;
    opacity: 1;
    visibility: visible;
    transform: none;
    pointer-events: auto;
    box-shadow: none;
    padding: 0;
    background: transparent;
  }
  
  .qr-entry-text {
    display: none;
  }
  
  .qr-label {
    color: rgba(255, 255, 255, 0.6);
  }
}
/* #endif */
</style>
