<template>
  <view class="letter-preview-mask" v-if="visible && letter" @click="$emit('close')">
    <view class="preview-letter-card" @click.stop>
      <view class="preview-close-btn" @click="$emit('close')">✕</view>
      
      <view class="letter-card-bg"></view>
      
      <view class="letter-title-area">
        <text class="letter-title">{{ letter.title || '（标题）' }}</text>
      </view>
      
      <view class="letter-content-area">
        <view class="letter-greeting">
          <text class="greeting-label">致</text>
          <text class="greeting-name">{{ getRecipientName(letter) }}</text>
          <text class="greeting-colon">：</text>
        </view>
        <view class="letter-body">
          <rich-text :nodes="wrappedContent"></rich-text>
        </view>
      </view>
      
      <view class="letter-stamp-area">
        <view class="stamp-wrapper">
          <image src="/static/stamp.png" mode="aspectFit" class="stamp-image" />
          <view class="postmark-wrapper">
            <image src="/static/postmark.png" mode="aspectFit" class="postmark-image" />
          </view>
        </view>
      </view>
      
      <view class="letter-signature-area">
        <view class="signature-sender">{{ getSenderName() }}</view>
        <view class="signature-date">写于 {{ formatDateShort(letter.createdAt) }}</view>
        <view class="signature-delivery">寄往 {{ formatDateShort(letter.deliveryTime) }}</view>
      </view>
    </view>
  </view>
</template>

<script>
import { formatDateShort } from '@/utils/util.js'
import { loadUser } from '@/utils/storage.js'

export default {
  name: 'PcLetterPreview',
  props: {
    visible: { type: Boolean, default: false },
    letter: { type: Object, default: null },
    senderName: { type: String, default: '' }
  },
  computed: {
    wrappedContent() {
      if (!this.letter || !this.letter.content) return '<span style="color:#999;">（信笺内容为空）</span>'
      const style = 'word-break:break-all !important;overflow-wrap:break-word !important;white-space:pre-wrap;max-width:310px;width:310px;display:block;box-sizing:border-box;'
      const innerStyle = 'word-break:break-all !important;overflow-wrap:break-word !important;white-space:pre-wrap;max-width:310px !important;box-sizing:border-box;'
      return `<div style="${style}"><div style="${innerStyle}">${this.letter.content}</div></div>`
    },
    plainContent() {
      if (!this.letter || !this.letter.content || !String(this.letter.content).trim()) {
        return '（信笺内容为空）'
      }
      let text = String(this.letter.content)
      text = text.replace(/<br\s*\/?>/gi, '\n')
      text = text.replace(/<\/p>/gi, '\n')
      text = text.replace(/<\/div>/gi, '\n')
      text = text.replace(/<[^>]+>/g, '')
      text = text.replace(/&nbsp;/g, ' ')
      text = text.replace(/&amp;/g, '&')
      text = text.replace(/&lt;/g, '<')
      text = text.replace(/&gt;/g, '>')
      text = text.replace(/&quot;/g, '"')
      text = text.replace(/\n{3,}/g, '\n\n')
      return text
    }
  },
  methods: {
    getRecipientName(letter) {
      if (letter.recipient && letter.recipient.nickname) {
        return letter.recipient.nickname
      }
      if (letter.recipient && letter.recipient.type) {
        const typeMap = {
          future: '未来的自己',
          past: '过去的自己',
          self: '自己',
          friend: '朋友',
          family: '家人',
          lover: '爱人',
          stranger: '陌生人'
        }
        return typeMap[letter.recipient.type] || '未知'
      }
      return '未知'
    },
    getSenderName() {
      if (this.senderName) {
        return this.senderName
      }
      if (this.letter) {
        if (this.letter.sender && this.letter.sender.name) return this.letter.sender.name
        if (this.letter.senderName) return this.letter.senderName
      }
      const user = loadUser()
      return user?.nickname || '时光旅人'
    },
    formatDateShort
  }
}
</script>

<style scoped>
.letter-preview-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 24px;
  box-sizing: border-box;
}

.preview-letter-card {
  position: relative;
  width: 780px;
  max-width: 92vw;
  aspect-ratio: 1920 / 1272;
  height: auto;
  border-radius: 8rpx;
  overflow: hidden;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.2);
  background: #FDF5E6;
  border: 1px solid #E8DFD4;
}

.preview-close-btn {
  position: absolute;
  top: 16rpx;
  right: 16rpx;
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
  color: white;
  border-radius: 50%;
  font-size: 24rpx;
  cursor: pointer;
  z-index: 100;
  transition: all 0.2s;
}

.preview-close-btn:hover {
  background: rgba(0, 0, 0, 0.7);
  transform: scale(1.1);
}

.letter-card-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #FDF5E6;
  background-image: url('/static/lettercard.png');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.letter-title-area {
  position: absolute;
  top: 6%;
  left: 8%;
  z-index: 1;
}

.letter-title {
  font-size: 28rpx;
  color: #3D2E1F;
  font-weight: 600;
  font-family: 'STKaiti', 'Kaiti SC', serif;
  letter-spacing: 2rpx;
}

.letter-content-area {
  position: absolute;
  top: 15%;
  left: 8%;
  width: 310px;
  bottom: 13%;
  z-index: 1;
  overflow-y: auto;
  overflow-x: hidden;
  max-width: 310px;
  padding-bottom: 12px;
}

.letter-greeting {
  display: flex;
  align-items: baseline;
  margin-bottom: 20rpx;
}

.greeting-label {
  font-size: 28rpx;
  color: #3D2E1F;
  font-family: 'STKaiti', 'Kaiti SC', serif;
  margin-right: 8rpx;
}

.greeting-name {
  font-size: 28rpx;
  color: #3D2E1F;
  font-weight: 600;
  font-family: 'STKaiti', 'Kaiti SC', serif;
  letter-spacing: 2rpx;
}

.greeting-colon {
  font-size: 28rpx;
  color: #3D2E1F;
  font-family: 'STKaiti', 'Kaiti SC', serif;
}

.letter-body {
  font-size: 20px;
  color: #2D1B0E;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-all !important;
  overflow-wrap: break-word !important;
  max-width: 310px;
  width: 310px;
  display: block;
  box-sizing: border-box;
}

.letter-body-text {
  font-size: 20px;
  color: #2D1B0E;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-all;
  overflow-wrap: break-word;
  display: block;
  width: 310px;
  max-width: 310px;
  box-sizing: border-box;
}

.letter-empty {
  color: #999;
  font-style: italic;
}

.letter-stamp-area {
  position: absolute;
  top: 2%;
  right: 3%;
  z-index: 1;
}

.stamp-wrapper {
  position: relative;
  width: 252rpx;
  height: 252rpx;
}

.stamp-image {
  width: 100%;
  height: 100%;
}

.postmark-wrapper {
  position: absolute;
  bottom: -30px;
  left: -10px;
  width: 144rpx;
  height: 144rpx;
  z-index: 2;
}

.postmark-image {
  width: 100%;
  height: 100%;
  opacity: 0.85;
}

.letter-signature-area {
  position: absolute;
  bottom: 8%;
  right: 6%;
  width: 240rpx;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 4rpx;
  text-align: right;
}

.signature-sender {
  font-size: 29rpx;
  color: #3D2E1F;
  font-weight: 600;
  font-family: 'STKaiti', 'Kaiti SC', serif;
  letter-spacing: 2rpx;
}

.signature-date {
  font-size: 24rpx;
  color: #5C4033;
  font-family: 'STKaiti', 'Kaiti SC', serif;
}

.signature-delivery {
  font-size: 24rpx;
  color: #5C4033;
  font-family: 'STKaiti', 'Kaiti SC', serif;
}

@media (max-width: 768px) {
  .letter-preview-mask {
    padding: 0;
    align-items: flex-end;
  }
  
  .preview-letter-card {
    width: 100%;
    max-width: none;
    aspect-ratio: auto;
    max-height: 90vh;
    border-radius: 24px 24px 0 0;
    box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.15);
  }
}
</style>

<style>
.letter-body rich-text,
.letter-body rich-text *,
.preview-letter-card .letter-body rich-text,
.preview-letter-card .letter-body rich-text * {
  word-break: break-all !important;
  overflow-wrap: break-word !important;
  white-space: pre-wrap !important;
  max-width: 100% !important;
}
</style>
