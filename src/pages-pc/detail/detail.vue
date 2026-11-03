<template>
  <view class="page-container">
    <DynamicBackground :theme="currentTheme" />
    <PcNav current="letters"></PcNav>
    <view class="navbar">
      <view class="navbar-back" @tap="goBack">
        <text class="back-icon">‹</text>
        <text>返回</text>
      </view>
      <view class="navbar-title">信笺详情</view>
      <view class="navbar-right"></view>
    </view>

    <view class="detail-content" v-if="letter">
      <view class="detail-content">
        <view class="content-header">
          <text class="content-title">{{ letter.title }}</text>
          <view class="status-tag" :class="getStatusClass()">{{ getStatusText() }}</view>
        </view>

        <!-- 信笺内容 -->
        <view class="opened-paper" :class="['paper-' + letter.templateId, isDarkTemplate ? 'dark-paper' : '']">
          <view class="letter-title-area">
            <text class="letter-title">{{ letter.title }}</text>
          </view>
          <view class="letter-content-area">
            <view class="letter-greeting">
              <text class="greeting-label">致</text>
              <text class="greeting-name">{{ getRecipientName() }}</text>
              <text class="greeting-colon">：</text>
            </view>
            <view class="letter-body">
              <rich-text :nodes="letter.content"></rich-text>
            </view>
          </view>
          <view class="letter-signature">
            <view class="signature-name">{{ getSenderName() }}</view>
            <view class="signature-date">写于 {{ formatDate(letter.createdAt) }}</view>
            <view class="signature-delivery">寄往 {{ formatDate(letter.deliveryTime) }}</view>
          </view>
        </view>

        <view class="detail-info">
          <view class="info-row">
            <text class="info-label">创建时间</text>
            <text class="info-value">{{ formatDate(letter.createdAt) }}</text>
          </view>
          <view class="info-row">
            <text class="info-label">投递时间</text>
            <text class="info-value">{{ formatDate(letter.deliveryTime) }}</text>
          </view>
          <view class="info-row" v-if="letter.openedAt">
            <text class="info-label">拆封时间</text>
            <text class="info-value">{{ formatDate(letter.openedAt) }}</text>
          </view>
        </view>

        <view class="replies-section" v-if="letter.replies && letter.replies.length > 0">
          <view class="replies-title">回信 ({{ letter.replies.length }})</view>
          <view v-for="reply in letter.replies" :key="reply._id" class="reply-item">
            <view class="reply-bubble">
              <view class="reply-content">{{ reply.content }}</view>
              <view class="reply-time">{{ formatDateShort(reply.createdAt) }}</view>
            </view>
          </view>
        </view>

        <view class="action-bar" v-if="isOwner">
          <view
            class="action-btn public-toggle"
            :class="{ active: letter.isPublic }"
            @tap="togglePublic"
          >{{ letter.isPublic ? '公开' : '私密' }}</view>
          <view class="action-btn reply" @tap="writeReply">写回信</view>
          <view class="action-btn share" @tap="showPoster">分享海报</view>
          <view class="action-btn delete" @tap="deleteLetter">删除</view>
        </view>
      </view>
    </view>

    <view class="modal-mask" v-if="showPosterModal" @tap="closePosterModal">
      <view class="modal-content" @tap.stop style="max-width: 700rpx;">
        <view class="modal-header">
          <text class="modal-title">分享海报</text>
          <text class="modal-close" @tap="closePosterModal">✕</text>
        </view>
        <view class="modal-body poster-body">
          <canvas canvas-id="posterCanvas" :style="posterCanvasStyle"></canvas>
        </view>
        <view class="modal-actions">
          <view class="modal-btn confirm" @tap="savePoster">下载图片</view>
        </view>
      </view>
    </view>

    <view class="modal-mask" v-if="showSaveModal" @tap="closeSaveModal">
      <view class="modal-content" @tap.stop style="max-width: 640rpx;">
        <view class="modal-header">
          <text class="modal-title">长按保存图片</text>
          <text class="modal-close" @tap="closeSaveModal">✕</text>
        </view>
        <view class="modal-body" style="padding: 30rpx; text-align: center;">
          <image :src="posterImageData" mode="widthFix" style="width: 100%; border-radius: 16rpx;"></image>
          <view style="margin-top: 20rpx; color: #8B7355; font-size: 26rpx;">长按上方图片即可保存到相册</view>
        </view>
      </view>
    </view>

    <PcFooter></PcFooter>
  </view>
</template>

<script>
import { loadLetters, updateLetter, deleteLetter, openLetter } from '@/utils/storage.js'
import { formatDate, formatDateShort, getCountdown, getStatusText } from '@/utils/util.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'

const DARK_TEMPLATES = ['starry', 'night']

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground
  },
  data() {
    return {
      letter: null,
      letterId: '',
      countdown: '',
      showPosterModal: false,
      countdownTimer: null,
      posterWidth: 600,
      posterHeight: 1152,
      posterImageData: '',
      showSaveModal: false,
      currentTheme: 'warm'
    }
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
  computed: {
    isOwner() {
      return this.letter && this.letter._id && this.letter._id.startsWith('letter_')
    },
    isDarkTemplate() {
      return this.letter && DARK_TEMPLATES.indexOf(this.letter.templateId) !== -1
    },
    posterCanvasStyle() {
      return {
        width: this.posterWidth + 'px',
        height: this.posterHeight + 'px',
        borderRadius: '8px'
      }
    }
  },
  async onLoad(options) {
    this.letterId = options.id
    await this.loadLetter()
    this.startCountdown()
  },
  onUnload() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer)
    }
  },
  async onShow() {
    await this.loadLetter()
  },
  methods: {
    loadTheme() {
      try {
        const savedTheme = uni.getStorageSync('time_capsule_theme')
        if (savedTheme) {
          this.currentTheme = savedTheme
        }
      } catch (e) {}
    },
    async loadLetter() {
      const letters = await loadLetters()
      const letter = letters.find(l => l._id === this.letterId)
      if (letter) {
        if (letter.status === 'sealed' && new Date(letter.deliveryTime) <= new Date()) {
          try {
            const opened = await openLetter(letter._id)
            letter = opened || letter
          } catch (e) {
            // 邮箱未填等被服务端拦截：保持 sealed，不自动拆封，等待用户去补充邮箱
          }
        }
        this.letter = letter
        this.updateCountdown()
      }
    },
    startCountdown() {
      this.countdownTimer = setInterval(() => {
        this.updateCountdown()
      }, 60000)
    },
    updateCountdown() {
      if (this.letter && this.letter.status === 'sealed') {
        this.countdown = getCountdown(this.letter.deliveryTime)
      }
    },
    formatDate,
    formatDateShort,
    getStatusText,
    getRecipientName() {
      if (!this.letter) return ''
      const letter = this.letter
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
      if (!this.letter) return ''
      const letter = this.letter
      if (letter.sender && letter.sender.name) return letter.sender.name
      if (letter.senderName) return letter.senderName
      return '时光旅人'
    },
    getStatusClass() {
      if (!this.letter) return ''
      return this.letter.status
    },
    getStatusText() {
      if (!this.letter) return ''
      const statusMap = {
        sealed: '投递中',
        delivered: '已送达',
        opened: '已拆封'
      }
      return statusMap[this.letter.status] || '未知'
    },
    async togglePublic() {
      if (!this.letter) return
      if (this.letter.isFeatured && this.letter.isPublic) {
        uni.showToast({
          title: '精选信笺需保持公开，请先取消精选',
          icon: 'none',
          duration: 2500
        })
        return
      }
      const newPublic = !this.letter.isPublic
      await updateLetter(this.letterId, { isPublic: newPublic })
      this.letter.isPublic = newPublic
      uni.showToast({
        title: newPublic ? '已设为公开' : '已设为私密',
        icon: 'none'
      })
    },
    async triggerUnseal() {
      try {
        const opened = await openLetter(this.letterId)
        this.letter = opened || this.letter
        uni.showToast({
          title: '拆封成功',
          icon: 'success'
        })
        this.loadLetter()
      } catch (e) {
        uni.showToast({ title: (e && e.message) || '拆封失败，请重试', icon: 'none' })
      }
    },
    async deleteLetter() {
      uni.showModal({
        title: '确认删除',
        content: '确定要删除这封信笺吗？',
        success: async (res) => {
          if (res.confirm) {
            await deleteLetter(this.letterId)
            uni.showToast({
              title: '已删除',
              icon: 'success'
            })
            setTimeout(() => {
              uni.navigateBack()
            }, 500)
          }
        }
      })
    },
    writeReply() {
      uni.navigateTo({
        url: '/pages-pc/create/create?mode=reply&id=' + this.letterId
      })
    },
    showPoster() {
      this.showPosterModal = true
      this.$nextTick(() => {
        let screenW, screenH
        if (uni.getWindowInfo) {
          const windowInfo = uni.getWindowInfo()
          screenW = windowInfo.windowWidth
          screenH = windowInfo.windowHeight
        } else {
          const systemInfo = uni.getSystemInfoSync()
          screenW = systemInfo.windowWidth
          screenH = systemInfo.windowHeight
        }
        if (screenW > 480) {
          screenW = 480
        }
        const rpxToPx = screenW / 750
        const bodyPadding = 16 * rpxToPx
        const headerH = 104 * rpxToPx
        const actionsH = 148 * rpxToPx
        const safetyMargin = 8
        const maxModalW = 700 * rpxToPx
        const maxModalH = screenH * 0.9
        const maxW = Math.min(
          screenW - bodyPadding * 2,
          maxModalW - bodyPadding * 2
        ) - safetyMargin
        const maxH = Math.min(
          screenH - headerH - actionsH - bodyPadding * 2,
          maxModalH - headerH - actionsH - bodyPadding * 2
        ) - safetyMargin
        const aspect = 375 / 720
        let w = maxW
        let h = w / aspect
        if (h > maxH) {
          h = maxH
          w = h * aspect
        }
        this.posterWidth = Math.floor(w)
        this.posterHeight = Math.floor(h)
        this.$nextTick(() => {
          this.drawPoster()
        })
      })
    },
    closePosterModal() {
      this.showPosterModal = false
    },
    drawPoster() {
      const ctx = uni.createCanvasContext('posterCanvas', this)
      const W = this.posterWidth
      const H = this.posterHeight

      const TEMPLATES = {
        classic: { bg: ['#FFFAF3', '#FFF3E4'], border: '#E8D5BF', text: '#2D1B0E', accent: '#D4763C' },
        warm: { bg: ['#FFF7ED', '#FFEDD5'], border: '#FDBA74', text: '#431407', accent: '#EA580C' },
        pink: { bg: ['#FDF2F8', '#FCE7F3'], border: '#F9A8D4', text: '#831843', accent: '#DB2777' },
        ocean: { bg: ['#E8F4F8', '#D0E8F2'], border: '#7DD3FC', text: '#0C4A6E', accent: '#0EA5E9' },
        green: { bg: ['#E8F5E9', '#C8E6C9'], border: '#86EFAC', text: '#14532D', accent: '#22C55E' },
        vintage: { bg: ['#F5E6D3', '#E8D5BF'], border: '#B4A574', text: '#4A3728', accent: '#D97706' },
        starry: { bg: ['#5a5a8a', '#6a6aaa'], border: '#818CF8', text: '#FFFFFF', accent: '#C4B5FD' },
        night: { bg: ['#505080', '#606090'], border: '#FFE44D', text: '#FFE44D', accent: '#FFD700' }
      }

      const template = TEMPLATES[this.letter.templateId] || TEMPLATES.classic

      const ratio = W / 375

      const bgGrad = ctx.createLinearGradient(0, 0, 0, H)
      bgGrad.addColorStop(0, '#FFF8F0')
      bgGrad.addColorStop(0.5, '#FFFBF5')
      bgGrad.addColorStop(1, '#FDF5E8')
      ctx.setFillStyle(bgGrad)
      ctx.fillRect(0, 0, W, H)

      ctx.setStrokeStyle('#D4763C')
      ctx.setLineWidth(2 * ratio)
      ctx.beginPath()
      ctx.moveTo(30 * ratio, 55 * ratio)
      ctx.lineTo(W - 30 * ratio, 55 * ratio)
      ctx.stroke()

      ctx.setFillStyle('#2D1B0E')
      ctx.setFontSize(26 * ratio)
      ctx.setTextAlign('center')
      ctx.fillText('时光信笺', W / 2, 90 * ratio)

      ctx.setFillStyle('#8B7355')
      ctx.setFontSize(14 * ratio)
      ctx.fillText('一封穿越时间的信', W / 2, 115 * ratio)

      const cardX = 15 * ratio
      const cardY = 135 * ratio
      const cardW = W - 30 * ratio
      const cardH = 480 * ratio

      const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH)
      cardGrad.addColorStop(0, template.bg[0])
      cardGrad.addColorStop(1, template.bg[1])
      ctx.setFillStyle(cardGrad)
      this.roundRect(ctx, cardX, cardY, cardW, cardH, 12 * ratio)
      ctx.fill()

      ctx.setStrokeStyle(template.border)
      ctx.setLineWidth(1 * ratio)
      this.roundRect(ctx, cardX, cardY, cardW, cardH, 12 * ratio)
      ctx.stroke()

      this.roundRect(ctx, cardX + 8 * ratio, cardY + 8 * ratio, cardW - 16 * ratio, cardH - 16 * ratio, 8 * ratio)
      ctx.stroke()

      ctx.setFillStyle(template.text)
      ctx.setFontSize(20 * ratio)
      ctx.setTextAlign('left')
      ctx.fillText(this.letter.title || '无标题', cardX + 28 * ratio, cardY + 42 * ratio)

      ctx.setStrokeStyle(template.accent)
      ctx.setLineWidth(1.5 * ratio)
      ctx.beginPath()
      ctx.moveTo(cardX + 28 * ratio, cardY + 55 * ratio)
      ctx.lineTo(cardX + cardW - 28 * ratio, cardY + 55 * ratio)
      ctx.stroke()

      ctx.setFillStyle(template.text)
      const fontSize = 15 * ratio
      ctx.setFontSize(fontSize)
      const content = this.letter.content || ''
      const contentMaxWidth = cardW - 56 * ratio
      const contentStartY = cardY + 85 * ratio
      const lineHeight = 26 * ratio
      const lines = this.wrapText(content, contentMaxWidth, fontSize)
      const maxLines = Math.floor((cardY + cardH - 80 * ratio - contentStartY) / lineHeight)
      const displayLines = lines.slice(0, maxLines)
      if (lines.length > maxLines && displayLines[maxLines - 1]) {
        displayLines[maxLines - 1] = displayLines[maxLines - 1].substring(0, displayLines[maxLines - 1].length - 3) + '...'
      }
      for (let i = 0; i < displayLines.length; i++) {
        ctx.fillText(displayLines[i], cardX + 28 * ratio, contentStartY + i * lineHeight)
      }

      const bottomY = cardY + cardH - 45 * ratio
      const timeColor = (this.letter.templateId === 'starry' || this.letter.templateId === 'night') ? '#CCCCCC' : '#8B7355'
      ctx.setFillStyle(timeColor)
      ctx.setFontSize(12 * ratio)
      ctx.setTextAlign('left')
      if (this.letter.createdAt) {
        ctx.fillText('写于 ' + formatDate(this.letter.createdAt), cardX + 28 * ratio, bottomY)
      }
      ctx.setTextAlign('right')
      if (this.letter.openedAt) {
        ctx.fillText('拆封于 ' + formatDate(this.letter.openedAt), cardX + cardW - 28 * ratio, bottomY)
      }

      ctx.draw()
    },
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath()
      ctx.moveTo(x + r, y)
      ctx.lineTo(x + w - r, y)
      ctx.arcTo(x + w, y, x + w, y + r, r)
      ctx.lineTo(x + w, y + h - r)
      ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
      ctx.lineTo(x + r, y + h)
      ctx.arcTo(x, y + h, x, y + h - r, r)
      ctx.lineTo(x, y + r)
      ctx.arcTo(x, y, x + r, y, r)
      ctx.closePath()
    },
    wrapText(text, maxWidth, fontSize) {
      const fixedChars = Math.floor(maxWidth / (fontSize + 1))
      const lines = []
      const paragraphs = text.split('\n')
      for (let p = 0; p < paragraphs.length; p++) {
        const para = paragraphs[p]
        if (para.length === 0) {
          lines.push('')
          continue
        }
        for (let i = 0; i < para.length; i += fixedChars) {
          lines.push(para.substring(i, i + fixedChars))
        }
      }
      return lines
    },
    savePoster() {
      if (typeof uni.getSetting === 'function') {
        uni.canvasToTempFilePath({
          canvasId: 'posterCanvas',
          success: (res) => {
            this.saveToAlbum(res.tempFilePath)
          },
          fail: (err) => {
            console.error('canvasToTempFilePath fail', err)
            uni.showToast({
              title: '生成图片失败',
              icon: 'none'
            })
          }
        }, this)
      } else {
        this.savePosterH5()
      }
    },
    savePosterH5() {
      setTimeout(() => {
        const posterBody = document.querySelector('.poster-body')
        if (!posterBody) {
          uni.showToast({
            title: '保存失败',
            icon: 'none'
          })
          return
        }
        
        const allElements = posterBody.querySelectorAll('*')
        let actualCanvas = null
        
        for (let i = 0; i < allElements.length; i++) {
          if (typeof allElements[i].toDataURL === 'function') {
            actualCanvas = allElements[i]
            break
          }
        }
        
        if (!actualCanvas) {
          uni.showToast({
            title: '保存失败',
            icon: 'none'
          })
          return
        }
        
        const imgData = actualCanvas.toDataURL('image/png')
        this.downloadImageH5(imgData)
      }, 200)
    },
    downloadImageH5(dataUrl) {
      const fileName = '时光信笺海报_' + new Date().getTime() + '.png'
      
      const isMobile = window.innerWidth < 768 || 'ontouchstart' in window
      
      if (isMobile) {
        this.showSaveImageModal(dataUrl)
      } else if (window.showSaveFilePicker) {
        this.saveWithFilePicker(dataUrl, fileName)
      } else {
        this.saveWithAnchor(dataUrl, fileName)
      }
    },
    saveWithFilePicker(dataUrl, fileName) {
      const byteString = atob(dataUrl.split(',')[1])
      const mimeType = dataUrl.split(';')[0].split(':')[1]
      const ab = new ArrayBuffer(byteString.length)
      const ia = new Uint8Array(ab)
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i)
      }
      const blob = new Blob([ab], { type: mimeType })
      
      window.showSaveFilePicker({
        suggestedName: fileName,
        types: [
          {
            description: 'PNG图片',
            accept: { 'image/png': ['.png'] }
          }
        ]
      }).then((handle) => {
        return handle.createWritable().then((writable) => {
          return writable.write(blob).then(() => {
            return writable.close()
          })
        })
      }).then(() => {
        uni.showToast({
          title: '保存成功',
          icon: 'success'
        })
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('saveWithFilePicker fail', err)
          this.saveWithAnchor(dataUrl, fileName)
        }
      })
    },
    saveWithAnchor(dataUrl, fileName) {
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = fileName
      link.style.display = 'none'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      uni.showToast({
        title: '已开始下载',
        icon: 'none'
      })
    },
    showSaveImageModal(imgData) {
      this.posterImageData = imgData
      this.showSaveModal = true
    },
    closeSaveModal() {
      this.showSaveModal = false
    },
    saveToAlbum(filePath) {
      uni.getSetting({
        success: (res) => {
          const hasAuth = res.authSetting && res.authSetting['scope.writePhotosAlbum']
          if (hasAuth === true) {
            this.doSaveToAlbum(filePath)
          } else if (hasAuth === undefined) {
            uni.authorize({
              scope: 'scope.writePhotosAlbum',
              success: () => {
                this.doSaveToAlbum(filePath)
              },
              fail: (err) => {
                console.error('authorize fail', err)
                this.showPermissionModal()
              }
            })
          } else {
            this.showPermissionModal()
          }
        },
        fail: (err) => {
          console.error('getSetting fail', err)
          this.doSaveToAlbum(filePath)
        }
      })
    },
    doSaveToAlbum(filePath) {
      uni.saveImageToPhotosAlbum({
        filePath: filePath,
        success: () => {
          uni.showToast({
            title: '已保存到相册',
            icon: 'success'
          })
        },
        fail: (err) => {
          console.error('saveImageToPhotosAlbum fail', err)
          if (err.errMsg && err.errMsg.includes('auth deny')) {
            this.showPermissionModal()
          } else {
            uni.showToast({
              title: '保存失败',
              icon: 'none'
            })
          }
        }
      })
    },
    showPermissionModal() {
      uni.showModal({
        title: '需要相册权限',
        content: '请前往设置页面开启相册权限，以便保存海报',
        confirmText: '去设置',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            uni.openSetting({
              success: (settingRes) => {
                if (settingRes.authSetting && settingRes.authSetting['scope.writePhotosAlbum']) {
                  uni.showToast({
                    title: '权限已开启，请重新保存',
                    icon: 'none'
                  })
                }
              }
            })
          }
        }
      })
    },
    goBack() {
      uni.navigateBack()
    }
  }
}
</script>

<style scoped>
@media (min-width: 769px) {
  .page-container {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    background: #F5EFE6 !important;
    z-index: 100 !important;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    display: flex !important;
    flex-direction: column !important;
    min-height: 0 !important;
    padding-bottom: 0 !important;
    box-sizing: border-box !important;
  }

  .navbar {
    display: none;
  }

  .detail-content {
    flex: 1 0 auto;
    max-width: 700px;
    margin: 0 auto;
    padding: 40rpx;
    padding-bottom: 60rpx;
    width: 100%;
    box-sizing: border-box;
  }

  .detail-info {
    border-radius: 16px;
    box-shadow: 0 8px 32px rgba(45, 27, 14, 0.08);
  }

  .opened-paper {
    position: relative;
    width: 780rpx;
    height: 500rpx;
    border-radius: 8rpx;
    overflow: hidden;
    box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.2);
    background: #FDF5E6;
    border: 1px solid #E8DFD4;
    margin: 0 auto;
  }

  .action-btn {
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .action-btn:hover {
    opacity: 0.9;
    transform: translateY(-2px);
  }

  .modal-mask {
    max-width: none !important;
  }

  .modal-content {
    max-width: 520px;
    border-radius: 16px;
  }

  .modal-btn {
    cursor: pointer;
    transition: all 0.2s;
  }

  .modal-btn.confirm:hover {
    opacity: 0.9;
  }

  .modal-close {
    cursor: pointer;
  }
}

.dark-paper {
  color: #E0E0E0;
}

.poster-body {
  padding: 16rpx;
  text-align: center;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  overflow: hidden;
  flex: 1 1 auto;
  min-height: 0;
}

/* 内容头部 */
.content-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.content-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #2D1B0E;
}

/* 信笺标题区域 */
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

/* 信笺内容区域 */
.letter-content-area {
  position: absolute;
  top: 15%;
  left: 8%;
  right: 25%;
  bottom: 20%;
  z-index: 1;
  overflow-y: auto;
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
  font-size: 24rpx;
  color: #3D2E1F;
  line-height: 1.8;
  font-family: 'STKaiti', 'Kaiti SC', serif;
  white-space: pre-wrap;
  word-break: break-all;
}

/* 信笺签名区域 */
.letter-signature {
  position: absolute;
  bottom: 8%;
  right: 10%;
  z-index: 1;
  text-align: right;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.signature-name {
  font-size: 26rpx;
  color: #3D2E1F;
  font-weight: 600;
  font-family: 'STKaiti', 'Kaiti SC', serif;
}

.signature-date,
.signature-delivery {
  font-size: 20rpx;
  color: #8B7355;
  font-family: 'STKaiti', 'Kaiti SC', serif;
}

/* 深色模板样式 */
.dark-paper .letter-title,
.dark-paper .greeting-label,
.dark-paper .greeting-name,
.dark-paper .greeting-colon,
.dark-paper .letter-body,
.dark-paper .signature-name {
  color: #E0E0E0;
}

.dark-paper .signature-date,
.dark-paper .signature-delivery {
  color: #A0A0A0;
}
</style>