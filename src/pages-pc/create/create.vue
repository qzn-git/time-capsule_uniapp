<template>
  <view class="page-container">
    <DynamicBackground :theme="currentTheme" />
    <PcNav current="create"></PcNav>
    <view class="navbar">
      <view class="navbar-back" @tap="goBack">
        <text class="back-icon">‹</text>
        <text>返回</text>
      </view>
      <view class="navbar-title">{{ pageTitle }}</view>
      <view class="navbar-right"></view>
    </view>

    <view class="create-form">
      <view class="form-section" v-if="mode === 'create' || mode === 'edit'">
        <view class="form-label">收信人</view>
        <view class="recipient-selector">
          <view
            v-for="r in recipientTypes"
            :key="r.key"
            class="recipient-type"
            :class="{ active: selectedRecipient === r.key }"
            @tap="selectRecipient(r.key)"
          >
            <text class="recipient-icon">{{ r.icon }}</text>
            <text class="recipient-name">{{ r.name }}</text>
          </view>
        </view>
        <view class="recipient-nickname" v-if="selectedRecipient && selectedRecipient !== 'self'">
          <input
            class="nickname-input"
            type="text"
            v-model="recipientNickname"
            placeholder="给收信人起个昵称（可选）"
            maxlength="20"
          />
        </view>
        <view class="recipient-contact" v-if="selectedRecipient && selectedRecipient !== 'self'">
          <view class="contact-tabs">
            <view
              class="contact-tab"
              :class="{ active: contactType === 'email' }"
              @tap="contactType = 'email'"
            >
              邮箱
            </view>
            <view
              class="contact-tab"
              :class="{ active: contactType === 'phone' }"
              @tap="contactType = 'phone'"
            >
              手机号
            </view>
          </view>
          <input
            class="contact-input"
            :type="contactType === 'email' ? 'text' : 'number'"
            v-model="contactValue"
            :placeholder="contactType === 'email' ? '请输入收信人邮箱' : '请输入收信人手机号'"
            maxlength="50"
          />
        </view>
      </view>

      <view class="form-section" v-if="mode === 'create' || mode === 'edit'">
        <view class="form-label">信笺标题</view>
        <input
          class="title-input"
          type="text"
          v-model="letterTitle"
          placeholder="给这封信起个名字"
          maxlength="30"
          :focus="titleInputFocus"
          @tap="onTitleTap"
          @blur="onTitleBlur"
        />
      </view>

      <view class="form-section editor-section">
        <view class="editor-deco-left">
          <view class="deco-quill">🪶</view>
          <view class="deco-line"></view>
          <view class="deco-stamp">✉</view>
        </view>
        <view class="editor-deco-right">
          <view class="deco-wax">🕯️</view>
          <view class="deco-line"></view>
          <view class="deco-heart">♡</view>
        </view>
        <view class="form-label">信笺内容</view>
        <view class="editor-toolbar">
          <view class="toolbar-row">
            <view class="toolbar-btn-wrapper">
              <picker mode="selector" :range="fontFamilyOptions" @change="onFontFamilyChange">
                <view class="toolbar-btn">
                  <text class="toolbar-icon" style="font-size: 22rpx;">Aa</text>
                </view>
              </picker>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="formatText('alignLeft')">
                <text class="toolbar-icon">⫷</text>
              </view>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="formatText('alignCenter')">
                <text class="toolbar-icon">≡</text>
              </view>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="formatText('alignRight')">
                <text class="toolbar-icon">⫸</text>
              </view>
            </view>
            <view class="toolbar-btn-wrapper">
              <picker mode="selector" :range="fontSizeOptions" @change="onFontSizeChange">
                <view class="toolbar-btn font-size-btn">
                  <text class="toolbar-icon font-size-text">{{ currentFontSize }}</text>
                </view>
              </picker>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn color-btn" @tap="showColorPicker = true">
                <view class="color-preview" :style="{ backgroundColor: currentColor }"></view>
              </view>
            </view>
          </view>
        </view>
        <view class="letter-paper">
          <editor
            id="editor"
            class="letter-editor"
            :style="{ height: editorHeight + 'rpx', minHeight: editorHeight + 'rpx' }"
            placeholder="写下你想对 Ta 说的话..."
            @ready="onEditorReady"
            @input="onEditorInput"
          />
          <view class="word-count">{{ contentLength }} / 2000</view>
        </view>
        <view class="editor-resizer">
          <view class="resizer-btn" @tap="decreaseEditorHeight">
            <text class="resizer-icon">−</text>
          </view>
          <text class="resizer-label">调节高度</text>
          <view class="resizer-btn" @tap="increaseEditorHeight">
            <text class="resizer-icon">+</text>
          </view>
        </view>
    </view>

    <view class="form-section" v-if="mode === 'create' || mode === 'edit'">
        <view class="form-label">送达时间</view>
        <view class="date-selector">
          <view class="date-date-row">
            <picker mode="selector" :range="yearOptions" @change="onYearChange">
              <view class="date-select-box">
                <text class="date-select-value">{{ selectedYear }}</text>
                <text class="date-select-arrow">▼</text>
              </view>
            </picker>
            <text class="date-unit">年</text>
            <picker mode="selector" :range="monthOptions" @change="onMonthChange">
              <view class="date-select-box">
                <text class="date-select-value">{{ selectedMonth }}</text>
                <text class="date-select-arrow">▼</text>
              </view>
            </picker>
            <text class="date-unit">月</text>
            <picker mode="selector" :range="dayOptions" @change="onDayChange">
              <view class="date-select-box">
                <text class="date-select-value">{{ selectedDay }}</text>
                <text class="date-select-arrow">▼</text>
              </view>
            </picker>
            <text class="date-unit">日</text>
          </view>
          <view class="date-time-row">
            <picker mode="selector" :range="hourOptions" @change="onHourChange">
              <view class="date-select-box">
                <text class="date-select-value">{{ String(selectedHour).padStart(2, '0') }}</text>
                <text class="date-select-arrow">▼</text>
              </view>
            </picker>
            <text class="date-unit">时</text>
            <picker mode="selector" :range="minuteOptions" @change="onMinuteChange">
              <view class="date-select-box">
                <text class="date-select-value">{{ String(selectedMinute).padStart(2, '0') }}</text>
                <text class="date-select-arrow">▼</text>
              </view>
            </picker>
            <text class="date-unit">分</text>
          </view>
        </view>
        <view class="date-hint">信件将在所选时间自动送达</view>
        <view class="date-quick">
          <view class="date-quick-btn" v-for="days in quickDates" :key="days.value" @tap="setQuickDate(days.value)">
            {{ days.label }}
          </view>
        </view>
      </view>

      <view class="form-section" v-if="mode === 'create' || mode === 'edit'">
        <view class="form-label">书写地点（选填）</view>
        <view class="province-row">
          <picker mode="selector" :range="provinceList" @change="onProvinceChange">
            <view class="province-select-box">
              <text class="province-select-value" :class="{ placeholder: !selectedProvince }">{{ selectedProvince || '请选择省份' }}</text>
              <text class="date-select-arrow">▼</text>
            </view>
          </picker>
          <view class="province-clear" v-if="selectedProvince" @tap.stop="clearProvince">
            <text>✕</text>
          </view>
        </view>
      </view>

      <view class="form-section" v-if="mode === 'create' || mode === 'edit'">
        <view class="form-label">信笺可见性</view>
        <view class="public-toggle-row" @tap="isPublic = !isPublic">
          <view class="public-toggle-info">
            <text class="public-toggle-title">设为公开信笺</text>
            <text class="public-toggle-desc">公开后可能被官方审核并作为精选信笺展示</text>
          </view>
          <view class="public-toggle-switch" :class="{ active: isPublic }">
            <view class="public-toggle-knob"></view>
          </view>
        </view>
      </view>

      <view class="seal-section">
        <view class="preview-btn" @tap="openPreview">
          <text class="preview-icon">👁</text>
          <text>预览信笺</text>
        </view>
        <view class="draft-btn" @tap="saveDraft">
          <text class="draft-btn-icon">💾</text>
          <text>保存草稿</text>
        </view>
        <view class="btn-primary" :class="{ disabled: !canSeal }" @tap="startSeal">
          {{ sealButtonText }}
        </view>
      </view>
    </view>

    <PcFooter></PcFooter>

    <view class="seal-animation" v-if="showSealAnimation">
      <view class="seal-phase" v-if="sealPhase >= 1">
        <view class="seal-icon">✉️</view>
        <view class="seal-text">正在封印这封信...</view>
      </view>
      <view class="seal-phase" v-if="sealPhase >= 2">
        <view class="seal-icon">🔒</view>
        <view class="seal-text">时光之锁已扣上</view>
      </view>
      <view class="seal-phase" v-if="sealPhase >= 3">
        <view class="seal-icon">⏳</view>
        <view class="seal-text">时间正在流动...</view>
      </view>
      <view class="seal-phase" v-if="sealPhase >= 4">
        <view class="seal-icon">✨</view>
        <view class="seal-text">信笺已存入时光胶囊</view>
      </view>
      <view class="seal-phase" v-if="sealPhase >= 5">
        <view class="seal-icon">🏆</view>
        <view class="seal-text">封印完成！</view>
      </view>
    </view>

    <view class="modal-mask" v-if="showColorPicker" @tap="showColorPicker = false">
      <view class="modal-content color-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">选择文字颜色</text>
          <text class="modal-close" @tap="showColorPicker = false">✕</text>
        </view>
        <view class="color-grid">
          <view
            v-for="color in colorList"
            :key="color"
            class="color-item"
            :style="{ backgroundColor: color }"
            :class="{ active: currentColor === color }"
            @tap="selectColor(color)"
          >
            <text class="color-check" v-if="currentColor === color">✓</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 信笺预览弹窗 -->
    <view class="modal-mask" v-if="showPreview" @tap="closePreview">
      <view class="preview-letter-card" @tap.stop>
        <!-- 关闭按钮 -->
        <view class="preview-close-btn" @tap="closePreview">✕</view>
        
        <!-- 信笺背景 -->
        <view class="letter-card-bg"></view>
        
        <!-- 左上角：标题 -->
        <view class="letter-title-area">
          <text class="letter-title" v-if="letterTitle">{{ letterTitle }}</text>
          <text class="letter-title-placeholder" v-else>（标题）</text>
        </view>
        
        <!-- 左边区域：正文 -->
        <view class="letter-content-area">
          <!-- 称呼 -->
          <view class="letter-greeting">
            <text class="greeting-label">致</text>
            <text class="greeting-name">{{ previewRecipientText }}</text>
            <text class="greeting-colon">：</text>
          </view>
          <!-- 正文内容 -->
          <view class="letter-body">
            <rich-text :nodes="wrappedPreviewContent"></rich-text>
          </view>
        </view>
        
        <!-- 右上角：邮票和邮戳 -->
        <view class="letter-stamp-area">
          <view class="stamp-wrapper">
            <image src="/static/stamp.png" mode="aspectFit" class="stamp-image" />
            <!-- 邮戳放在邮票左下角1/4位置 -->
            <view class="postmark-wrapper">
              <image src="/static/postmark.png" mode="aspectFit" class="postmark-image" />
            </view>
          </view>
        </view>
        
        <!-- 右下角：落款区域 -->
        <view class="letter-signature-area">
          <view class="signature-sender">{{ senderName }}</view>
          <view class="signature-date">写于 {{ createdDateStr }}</view>
          <view class="signature-delivery">寄往 {{ deliveryDateStr }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { loadLetters, loadUser, addDraft, updateDraft, getDraftById, deleteDraft, createLetter, updateLetter } from '@/utils/storage.js'
import { generateId, getDaysInMonth } from '@/utils/util.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'

const FONT_FAMILIES = [
  { name: '系统默认', value: '' },
  { name: '宋体', value: 'SimSun, serif' },
  { name: '微软雅黑', value: 'Microsoft YaHei, sans-serif' },
  { name: '楷体', value: 'KaiTi, serif' },
  { name: '黑体', value: 'SimHei, sans-serif' },
  { name: '仿宋', value: 'FangSong, serif' },
  { name: '思源宋体', value: '"Source Han Serif CN", "Noto Serif SC", serif' }
]

const QUICK_DATES = [
  { label: '一周后', value: 7 },
  { label: '一个月后', value: 30 },
  { label: '三个月后', value: 90 },
  { label: '半年后', value: 183 },
  { label: '一年后', value: 365 },
  { label: '三年后', value: 1095 },
  { label: '五年后', value: 1825 },
  { label: '十年后', value: 3650 }
]

const RECIPIENT_TYPES = [
  { key: 'self', icon: '👤', name: '自己' },
  { key: 'family', icon: '👨‍👩‍👧‍👦', name: '亲人' },
  { key: 'friend', icon: '🤝', name: '朋友' },
  { key: 'lover', icon: '💕', name: '爱人' }
]

const PROVINCES = [
  '北京', '天津', '河北', '山西', '内蒙古',
  '辽宁', '吉林', '黑龙江',
  '上海', '江苏', '浙江', '安徽', '福建', '江西', '山东',
  '河南', '湖北', '湖南', '广东', '广西', '海南',
  '重庆', '四川', '贵州', '云南', '西藏',
  '陕西', '甘肃', '青海', '宁夏', '新疆',
  '香港', '澳门', '台湾'
]

export default {
  components: {
    PcNav,
    PcFooter,
    DynamicBackground
  },
  data() {
    return {
      mode: 'create',
      editId: '',
      replyTo: '',
      letterTitle: '',
      letterContent: '',
      selectedYear: 0,
      selectedMonth: 0,
      selectedDay: 0,
      selectedHour: 0,
      selectedMinute: 0,
      quickDates: QUICK_DATES,
      selectedRecipient: 'self',
      recipientTypes: RECIPIENT_TYPES,
      contactType: 'email',
      contactValue: '',
      tooltipText: '',
      recipientNickname: '',
      showSealAnimation: false,
      sealPhase: 0,
      originalDeliveryTime: '',
      titleInputFocus: false,
      editorCtx: null,
      fontSizeOptions: ['14px', '16px', '18px', '20px', '22px', '24px', '25px'],
      currentFontSize: '20px',
      colorList: ['#333333', '#666666', '#999999', '#c97b56', '#e74c3c', '#e67e22', '#f39c12', '#27ae60', '#3498db', '#9b59b6', '#1abc9c', '#e91e63'],
      currentColor: '#333333',
      showColorPicker: false,
      editorHeight: 800,
      showPreview: false,
      isPublic: false,
      selectedProvince: '',
      provinceList: PROVINCES,
      draftId: '',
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
    contentLength() {
      return this.letterContent.length
    },
    canSeal() {
      const needTitle = this.mode !== 'reply'
      const needDate = this.mode !== 'reply'
      let can = true
      if (needTitle && !this.letterTitle.trim()) can = false
      if (this.letterContent.trim().length < 10) can = false
      if (needDate && (!this.selectedYear || !this.selectedMonth || !this.selectedDay)) can = false
      return can
    },
    pageTitle() {
      if (this.mode === 'edit') return '编辑信笺'
      if (this.mode === 'reply') return '写回信'
      return '写信笺'
    },
    sealButtonText() {
      if (this.mode === 'edit') return '保存修改'
      if (this.mode === 'reply') return '发送回信'
      return '投递信笺'
    },
    yearOptions() {
      const currentYear = new Date().getFullYear()
      const years = []
      for (let i = 0; i < 50; i++) {
        years.push(String(currentYear + i))
      }
      return years
    },
    monthOptions() {
      const months = []
      for (let i = 1; i <= 12; i++) {
        months.push(String(i))
      }
      return months
    },
    dayOptions() {
      const days = []
      const maxDays = getDaysInMonth(this.selectedYear, this.selectedMonth)
      for (let i = 1; i <= maxDays; i++) {
        days.push(String(i))
      }
      return days
    },
    hourOptions() {
      const hours = []
      for (let i = 0; i <= 23; i++) {
        hours.push(String(i).padStart(2, '0'))
      }
      return hours
    },
    minuteOptions() {
      const minutes = []
      for (let i = 0; i <= 59; i++) {
        minutes.push(String(i).padStart(2, '0'))
      }
      return minutes
    },
    templateNames() {
      return this.templates.map(t => t.name)
    },
    fontFamilyOptions() {
      return FONT_FAMILIES.map(f => f.name)
    },
    senderName() {
      const user = loadUser()
      return (user && user.nickName) || '时光旅人'
    },
    previewRecipientText() {
      if (!this.selectedRecipient) return ''
      const type = RECIPIENT_TYPES.find(r => r.key === this.selectedRecipient)
      const typeName = type ? type.name : ''
      if (this.selectedRecipient === 'self') {
        return '未来的自己'
      }
      if (this.recipientNickname.trim()) {
        return this.recipientNickname.trim() + '（' + typeName + '）'
      }
      return typeName
    },
    previewContent() {
      return this.letterContent || '<span style="color:#999;">（信笺内容为空）</span>'
    },
    wrappedPreviewContent() {
      const content = this.letterContent || '<span style="color:#999;">（信笺内容为空）</span>'
      const style = 'word-break:break-all !important;overflow-wrap:break-word !important;white-space:pre-wrap;max-width:310px;width:310px;display:block;box-sizing:border-box;'
      const innerStyle = 'word-break:break-all !important;overflow-wrap:break-word !important;white-space:pre-wrap;max-width:310px !important;box-sizing:border-box;'
      return `<div style="${style}"><div style="${innerStyle}">${content}</div></div>`
    },
    previewContentPlain() {
      if (!this.letterContent || !this.letterContent.trim()) {
        return '（信笺内容为空）'
      }
      let text = this.letterContent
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
    },
    previewDate() {
      return this.createdDateStr
    },
    createdDateStr() {
      const now = new Date()
      const date = now.getFullYear() + '.' + (now.getMonth() + 1) + '.' + now.getDate()
      if (this.selectedProvince) {
        return date + ' · ' + this.selectedProvince
      }
      return date
    },
    deliveryDateStr() {
      if (!this.selectedYear || !this.selectedMonth || !this.selectedDay) return '待选择'
      return this.selectedYear + '.' + this.selectedMonth + '.' + this.selectedDay
    }
  },
  async onLoad(options) {
    if (this.checkAdminRedirect()) return
    if (this.checkEmailGate()) return
    if (options.mode === 'edit' && options.id) {
      this.mode = 'edit'
      this.editId = options.id
      await this.loadLetterForEdit(options.id)
    } else if (options.mode === 'reply' && options.id) {
      this.mode = 'reply'
      this.replyTo = options.id
    } else if (options.draftId) {
      this.draftId = options.draftId
      await this.loadDraftForEdit(options.draftId)
    } else {
      this.initDefaultDate()
    }
  },
  methods: {
    checkAdminRedirect() {
      const user = loadUser()
      if (user.isAdmin) {
        uni.showToast({ title: '管理员无法访问写信功能', icon: 'none' })
        setTimeout(() => {
          uni.redirectTo({ url: '/pages-pc/index/index' })
        }, 800)
        return true
      }
      return false
    },
    // 邮箱是首发信笺的重要凭证：已登录但未补充邮箱时，先去补充邮箱
    checkEmailGate() {
      const user = loadUser()
      if (user.hasLogin && !user.email) {
        uni.showModal({
          title: '请先补充邮箱',
          content: '邮箱是首发信笺的重要凭证，请先在「我的」页补充邮箱后再写信',
          confirmText: '去补充',
          showCancel: false,
          success: () => {
            uni.redirectTo({ url: '/pages-pc/mine/mine' })
          }
        })
        return true
      }
      return false
    },
    loadTheme() {
      try {
        const savedTheme = uni.getStorageSync('time_capsule_theme')
        if (savedTheme) {
          this.currentTheme = savedTheme
        }
      } catch (e) {}
    },
    onTitleTap() {
      this.titleInputFocus = true
    },
    onTitleBlur() {
      this.titleInputFocus = false
    },
    initDefaultDate() {
      const today = new Date()
      this.selectedYear = today.getFullYear()
      this.selectedMonth = today.getMonth() + 1
      this.selectedDay = today.getDate()
      this.selectedHour = today.getHours()
      this.selectedMinute = today.getMinutes()
    },
    async loadLetterForEdit(id) {
      const letters = await loadLetters()
      const letter = letters.find(l => l._id === id)
      if (letter) {
        this.letterTitle = letter.title || ''
        this.letterContent = letter.content || ''
        this.originalDeliveryTime = letter.deliveryTime || ''
        if (letter.deliveryTime) {
          const d = new Date(letter.deliveryTime)
          this.selectedYear = d.getFullYear()
          this.selectedMonth = d.getMonth() + 1
          this.selectedDay = d.getDate()
          this.selectedHour = d.getHours()
          this.selectedMinute = d.getMinutes()
        }
        if (letter.recipient) {
          this.selectedRecipient = letter.recipient.type || 'self'
          this.contactType = letter.recipient.contactType || 'email'
          this.contactValue = letter.recipient.contactValue || ''
          this.recipientNickname = letter.recipient.nickname || ''
        }
        this.selectedProvince = letter.location || ''
      }
    },
    showTooltip(text, event) {
      this.tooltipText = text
    },
    hideTooltip() {
      this.tooltipText = ''
    },
    onContentInput() {
      this.checkCanSeal()
    },
    checkCanSeal() {
    },
    onYearChange(e) {
      this.selectedYear = parseInt(this.yearOptions[e.detail.value])
      this.adjustDay()
    },
    onMonthChange(e) {
      this.selectedMonth = parseInt(this.monthOptions[e.detail.value])
      this.adjustDay()
    },
    onDayChange(e) {
      this.selectedDay = parseInt(this.dayOptions[e.detail.value])
    },
    onHourChange(e) {
      this.selectedHour = parseInt(this.hourOptions[e.detail.value])
    },
    onMinuteChange(e) {
      this.selectedMinute = parseInt(this.minuteOptions[e.detail.value])
    },
    onProvinceChange(e) {
      this.selectedProvince = this.provinceList[e.detail.value]
    },
    clearProvince() {
      this.selectedProvince = ''
    },
    async loadDraftForEdit(draftId) {
      const draft = await getDraftById(draftId)
      if (draft) {
        this.letterTitle = draft.title || ''
        this.letterContent = draft.content || ''
        this.isPublic = draft.isPublic || false
        this.selectedProvince = draft.location || ''
        if (draft.recipient) {
          this.selectedRecipient = draft.recipient.type || 'self'
          this.contactType = draft.recipient.contactType || 'email'
          this.contactValue = draft.recipient.contactValue || ''
          this.recipientNickname = draft.recipient.nickname || ''
        }
        if (draft.deliveryYear) {
          this.selectedYear = draft.deliveryYear
          this.selectedMonth = draft.deliveryMonth
          this.selectedDay = draft.deliveryDay
          this.selectedHour = draft.deliveryHour
          this.selectedMinute = draft.deliveryMinute
        } else {
          this.initDefaultDate()
        }
      }
    },
    async saveDraft() {
      const draftData = {
        title: this.letterTitle,
        content: this.letterContent,
        isPublic: this.isPublic,
        location: this.selectedProvince,
        deliveryYear: this.selectedYear,
        deliveryMonth: this.selectedMonth,
        deliveryDay: this.selectedDay,
        deliveryHour: this.selectedHour,
        deliveryMinute: this.selectedMinute
      }
      if (this.selectedRecipient) {
        draftData.recipient = {
          type: this.selectedRecipient,
          contactType: this.contactType,
          contactValue: this.contactValue,
          nickname: this.recipientNickname
        }
      }
      if (this.draftId) {
        draftData._id = this.draftId
        await updateDraft(draftData)
      } else {
        const draft = await addDraft(draftData)
        this.draftId = draft._id
      }
      uni.showToast({ title: '草稿已保存', icon: 'success' })
    },
    adjustDay() {
      const maxDays = getDaysInMonth(this.selectedYear, this.selectedMonth)
      if (this.selectedDay > maxDays) {
        this.selectedDay = maxDays
      }
    },
    setQuickDate(days) {
      const d = new Date()
      d.setDate(d.getDate() + days)
      this.selectedYear = d.getFullYear()
      this.selectedMonth = d.getMonth() + 1
      this.selectedDay = d.getDate()
    },
    selectRecipient(key) {
      this.selectedRecipient = key
      this.contactValue = ''
    },
    async onEditorReady() {
      uni.createSelectorQuery().select('#editor').context(async (res) => {
        this.editorCtx = res.context
        if (this.mode === 'edit' && this.editId) {
          const letters = await loadLetters()
          const letter = letters.find(l => l._id === this.editId)
          if (letter && letter.content) {
            this.editorCtx.setContents({
              html: letter.content
            })
          }
        }
      }).exec()
    },
    onEditorInput(e) {
      this.letterContent = e.detail.html || ''
    },
    formatText(type) {
      if (!this.editorCtx) return
      switch (type) {
        case 'alignLeft':
          this.editorCtx.format('align', 'left')
          break
        case 'alignCenter':
          this.editorCtx.format('align', 'center')
          break
        case 'alignRight':
          this.editorCtx.format('align', 'right')
          break
      }
    },
    onFontSizeChange(e) {
      const size = this.fontSizeOptions[e.detail.value]
      this.currentFontSize = size
      if (this.editorCtx) {
        this.editorCtx.format('fontSize', size)
      }
    },
    onFontFamilyChange(e) {
      const font = FONT_FAMILIES[e.detail.value]
      if (this.editorCtx && font.value) {
        this.editorCtx.format('fontFamily', font.value)
      }
    },
    selectColor(color) {
      this.currentColor = color
      this.showColorPicker = false
      if (this.editorCtx) {
        this.editorCtx.format('color', color)
      }
    },
    startSeal() {
      if (!this.canSeal) {
        uni.showToast({
          title: '请填写完整信息',
          icon: 'none'
        })
        return
      }
      if (this.mode === 'reply') {
        this.saveLetter()
        return
      }
      this.showSealAnimation = true
      this.sealPhase = 0
      const phases = [300, 800, 1300, 1800, 2300]
      phases.forEach((delay, index) => {
        setTimeout(() => {
          this.sealPhase = index + 1
        }, delay)
      })
      setTimeout(() => {
        this.showSealAnimation = false
        this.sealPhase = 0
        this.saveLetter()
      }, 3300)
    },
    async saveLetter() {
      const letters = await loadLetters()
      const title = this.letterTitle.trim()
      const content = this.letterContent.trim()
      let deliveryTime = ''
      try {

      if (this.mode !== 'reply') {
        const year = this.selectedYear
        const month = String(this.selectedMonth).padStart(2, '0')
        const day = String(this.selectedDay).padStart(2, '0')
        const hours = String(this.selectedHour).padStart(2, '0')
        const minutes = String(this.selectedMinute).padStart(2, '0')
        deliveryTime = year + '-' + month + '-' + day + 'T' + hours + ':' + minutes + ':00Z'
      }

      if (this.mode === 'reply') {
        const reply = {
          _id: generateId(),
          content: content,
          createdAt: new Date().toISOString()
        }
        const idx = letters.findIndex(l => l._id === this.replyTo)
        if (idx !== -1) {
          if (!letters[idx].replies) letters[idx].replies = []
          letters[idx].replies.push(reply)
          await updateLetter(letters[idx]._id, letters[idx])
        }
        uni.showToast({
          title: '回信已发送',
          icon: 'success'
        })
        setTimeout(() => {
          uni.navigateBack()
        }, 500)
        return
      }

      if (this.mode === 'edit') {
        const idx = letters.findIndex(l => l._id === this.editId)
        if (idx !== -1) {
          letters[idx].title = title
          letters[idx].content = content
          if (deliveryTime) letters[idx].deliveryTime = deliveryTime
          letters[idx].recipient = {
            type: this.selectedRecipient,
            contactType: this.contactType,
            contactValue: this.contactValue.trim(),
            nickname: this.recipientNickname.trim()
          }
          letters[idx].isPublic = this.isPublic
          letters[idx].location = this.selectedProvince || ''
          letters[idx].senderName = this.senderName
          letters[idx].userId = loadUser()._id
          await updateLetter(letters[idx]._id, letters[idx])
        }
        uni.showToast({
          title: '修改已保存',
          icon: 'success'
        })
        setTimeout(() => {
          uni.navigateBack()
        }, 500)
        return
      }

      const recipientInfo = {
        type: this.selectedRecipient,
        contactType: this.contactType,
        contactValue: this.contactValue.trim(),
        nickname: this.recipientNickname.trim()
      }

      const user = loadUser()
      const newLetter = {
        _id: generateId(),
        title: title || '未命名信笺',
        content: content,
        deliveryTime: deliveryTime,
        status: 'sealed',
        createdAt: new Date().toISOString(),
        openedAt: null,
        isPublic: this.isPublic,
        location: this.selectedProvince || '',
        senderName: this.senderName,
        userId: user._id,
        recipient: recipientInfo,
        replies: []
      }
      await createLetter(newLetter)
      if (this.draftId) { await deleteDraft(this.draftId) }
      uni.showToast({
        title: '信笺已封印！',
        icon: 'success'
      })
      setTimeout(() => {
        uni.redirectTo({
          url: '/pages-pc/letters/letters'
        })
      }, 500)
      } catch (e) {
        uni.showToast({ title: (e && e.message) || '操作失败，请重试', icon: 'none' })
      }
    },
    goBack() {
      uni.navigateBack()
    },
    openPreview() {
      this.showPreview = true
    },
    closePreview() {
      this.showPreview = false
    },
    increaseEditorHeight() {
      if (this.editorHeight < 1600) {
        this.editorHeight += 100
      }
    },
    decreaseEditorHeight() {
      if (this.editorHeight > 200) {
        this.editorHeight -= 100
      }
    },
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

  .create-form {
    flex: 1 0 auto;
    max-width: 800px;
    margin: 0 auto;
    padding: 40rpx;
    padding-bottom: 60rpx;
    width: 100%;
    box-sizing: border-box;
    position: relative;
    z-index: 1;
  }

  .form-section {
    background: white;
    border-radius: 20rpx;
    padding: 32rpx;
    margin-bottom: 32rpx;
    box-shadow: 0 4px 24px rgba(45, 27, 14, 0.06);
  }

  .editor-section {
    position: relative;
    overflow: hidden;
    background:
      radial-gradient(ellipse at 10% 15%, rgba(255, 182, 193, 0.25) 0%, transparent 45%),
      radial-gradient(ellipse at 90% 20%, rgba(200, 162, 255, 0.22) 0%, transparent 45%),
      radial-gradient(ellipse at 20% 85%, rgba(186, 230, 253, 0.25) 0%, transparent 45%),
      radial-gradient(ellipse at 85% 80%, rgba(255, 218, 185, 0.2) 0%, transparent 45%),
      radial-gradient(ellipse at 50% 50%, rgba(255, 240, 245, 0.15) 0%, transparent 60%),
      linear-gradient(135deg, #FFF5F8 0%, #F8F0FF 25%, #F0F8FF 50%, #FFF8F0 75%, #FFF5F8 100%);
    background-size: 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 200% 200%;
    animation: dreamyBgShift 20s ease-in-out infinite;
    border: 1px solid rgba(255, 182, 193, 0.3);
    box-shadow: 0 4px 30px rgba(200, 162, 255, 0.1), 0 4px 24px rgba(45, 27, 14, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  }

  @keyframes dreamyBgShift {
    0%, 100% { background-position: 0 0, 0 0, 0 0, 0 0, 0 0, 0% 50%; }
    50% { background-position: 0 0, 0 0, 0 0, 0 0, 0 0, 100% 50%; }
  }



  .editor-deco-left,
  .editor-deco-right {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    z-index: 2;
    pointer-events: none;
  }

  .editor-deco-left {
    left: 30px;
  }

  .editor-deco-right {
    right: 30px;
  }

  .deco-quill,
  .deco-stamp,
  .deco-wax,
  .deco-heart {
    font-size: 32px;
    opacity: 0.5;
    filter: drop-shadow(0 2px 8px rgba(200, 162, 255, 0.4));
  }

  .deco-quill {
    animation: floatDeco 4s ease-in-out infinite;
  }

  .deco-stamp {
    animation: floatDeco 4s ease-in-out infinite 1s;
  }

  .deco-wax {
    animation: floatDeco 4s ease-in-out infinite 0.5s;
  }

  .deco-heart {
    animation: floatDeco 4s ease-in-out infinite 1.5s;
  }

  @keyframes floatDeco {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-6px); }
  }

  .deco-line {
    width: 2px;
    height: 60px;
    background: linear-gradient(180deg, transparent, rgba(200, 162, 255, 0.4), transparent);
    border-radius: 2px;
    box-shadow: 0 0 8px rgba(200, 162, 255, 0.3);
  }

  .form-label {
    font-size: 1rem;
    margin-bottom: 20rpx;
    position: relative;
    z-index: 3;
  }

  .recipient-selector {
    gap: 12rpx;
  }

  .recipient-type {
    padding: 12rpx 20rpx;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .recipient-type:hover {
    background: #faf6f0;
  }

  .recipient-type.active:hover {
    background: #fff8f0;
  }

  .nickname-input,
  .contact-input,
  .title-input {
    padding: 16rpx 20rpx;
    border-radius: 10px;
    font-size: 0.9rem;
    cursor: text;
  }

  .contact-tabs {
    gap: 12rpx;
    margin-bottom: 12rpx;
  }

  .contact-tab {
    padding: 10rpx 24rpx;
    border-radius: 6px;
    font-size: 0.8rem;
    cursor: pointer;
    transition: all 0.2s;
  }

  .editor-toolbar {
    flex-direction: row !important;
    flex-wrap: nowrap !important;
    border-radius: 12px 12px 0 0;
    padding: 12rpx 16rpx;
    gap: 16rpx !important;
    overflow-x: auto;
    white-space: nowrap;
    width: 310px;
    max-width: 310px;
    box-sizing: border-box;
    margin: 0 auto;
    background: linear-gradient(180deg, #FAF3EB 0%, #F5EDE3 100%);
    border: 1px solid rgba(201, 123, 86, 0.2);
    border-bottom: none;
    position: relative;
    z-index: 3;
  }

  .toolbar-row {
    display: contents !important;
  }

  .toolbar-btn {
    width: 48rpx;
    height: 48rpx;
    border-radius: 6px;
    cursor: pointer;
  }

  .letter-paper {
    border-radius: 0 0 12px 12px;
    padding: 32rpx;
    width: 310px;
    max-width: 310px;
    box-sizing: border-box;
    margin: 0 auto;
    background: #FFFFFF;
    border: 1px solid rgba(201, 123, 86, 0.2);
    border-top: none;
    box-shadow: 0 2px 8px rgba(201, 123, 86, 0.06);
    position: relative;
    z-index: 3;
  }

  .letter-editor {
    min-height: 400rpx;
    font-size: 0.95rem;
    resize: vertical;
    max-height: 800px;
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
  }

  .editor-resizer {
    display: none;
  }

  .word-count {
    font-size: 0.8rem;
  }

  .date-selector {
    display: flex;
    align-items: center;
    gap: 8rpx;
  }

  .date-date-row,
  .date-time-row {
    display: flex;
    align-items: center;
    gap: 8rpx;
  }

  .date-time-row {
    margin-left: 16rpx;
    padding-left: 16rpx;
    border-left: 2rpx solid #e8dfd4;
  }

  .date-select-box {
    padding: 16rpx 20rpx;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .date-select-box:hover {
    border-color: #c97b56;
  }

  .date-unit {
    font-size: 0.9rem;
    padding: 0 8rpx;
  }

  .province-row {
    display: flex;
    align-items: center;
    gap: 12rpx;
  }

  .province-select-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16rpx 20rpx;
    border: 2rpx solid #E8D5BF;
    border-radius: 12rpx;
    background: white;
    cursor: pointer;
    transition: all 0.2s;
    max-width: 280rpx;
  }

  .province-select-box:hover {
    border-color: #c97b56;
  }

  .province-select-value {
    font-size: 0.9rem;
    color: #2D1B0E;
  }

  .province-select-value.placeholder {
    color: #999;
  }

  .province-clear {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48rpx;
    height: 48rpx;
    border-radius: 50%;
    background: #f5f0e8;
    color: #999;
    font-size: 26rpx;
    cursor: pointer;
    transition: all 0.2s;
    flex-shrink: 0;
  }

  .province-clear:hover {
    background: #e8dfd4;
    color: #666;
  }

  .seal-selector {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
  }

  .seal-option {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
    padding: 12rpx 8rpx;
    border-radius: 12rpx;
    cursor: pointer;
    transition: all 0.2s;
    border: 2rpx solid transparent;
    min-width: 80rpx;
  }

  .seal-option:hover {
    background: #faf6f0;
  }

  .seal-option.active {
    background: #fff8f0;
    border-color: #D4763C;
  }

  .seal-option-circle {
    width: 56rpx;
    height: 56rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2rpx dashed #d4c5b0;
    background: #faf6f0;
  }

  .seal-option.active .seal-option-circle {
    border-color: #D4763C;
    border-style: solid;
    background: #fff0e5;
  }

  .seal-option-icon {
    font-size: 28rpx;
  }

  .seal-option-empty {
    font-size: 20rpx;
    color: #bbb;
  }

  .seal-option-name {
    font-size: 22rpx;
    color: #8B7355;
    white-space: nowrap;
  }

  .date-hint {
    font-size: 0.8rem;
  }

  .date-quick-btn {
    padding: 10rpx 24rpx;
    border-radius: 30px;
    font-size: 0.8rem;
    cursor: pointer;
    transition: all 0.2s;
  }

  .date-quick-btn:active {
    background: #f0e6d8;
  }

  .public-toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16rpx 0;
    cursor: pointer;
  }

  .public-toggle-info {
    display: flex;
    flex-direction: column;
    gap: 4rpx;
  }

  .public-toggle-title {
    font-size: 0.95rem;
    font-weight: 600;
    color: #2D1B0E;
  }

  .public-toggle-desc {
    font-size: 0.75rem;
    color: #8B7355;
  }

  .public-toggle-switch {
    width: 52px;
    height: 28px;
    border-radius: 14px;
    background: #ddd;
    position: relative;
    transition: background 0.3s;
    flex-shrink: 0;
  }

  .public-toggle-switch.active {
    background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  }

  .public-toggle-knob {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: white;
    position: absolute;
    top: 3px;
    left: 3px;
    transition: all 0.3s;
    box-shadow: 0 1px 4px rgba(0,0,0,0.15);
  }

  .public-toggle-switch.active .public-toggle-knob {
    left: 27px;
  }

  .seal-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.seal-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 8rpx;
  border-radius: 12rpx;
  border: 2rpx solid transparent;
  min-width: 80rpx;
}

.seal-option.active {
  background: #fff8f0;
  border-color: #D4763C;
}

.seal-option-circle {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx dashed #d4c5b0;
  background: #faf6f0;
}

.seal-option.active .seal-option-circle {
  border-color: #D4763C;
  border-style: solid;
  background: #fff0e5;
}

.seal-option-icon {
  font-size: 28rpx;
}

.seal-option-empty {
  font-size: 20rpx;
  color: #bbb;
}

.seal-option-name {
  font-size: 22rpx;
  color: #8B7355;
  white-space: nowrap;
}

.seal-section {
    padding-top: 20rpx;
    padding-bottom: 40rpx;
    display: flex;
    flex-direction: column;
    gap: 16rpx;
  }

  .preview-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8rpx;
    padding: 18rpx 24rpx;
    border-radius: 12px;
    font-size: 0.95rem;
    color: #8B7355;
    background: white;
    border: 2rpx solid #E8D5BF;
    cursor: pointer;
    transition: all 0.2s;
  }

  .preview-btn:hover {
    border-color: #D4763C;
    color: #D4763C;
    background: #fff8f0;
  }

  .draft-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8rpx;
    padding: 18rpx 24rpx;
    border-radius: 12px;
    font-size: 0.95rem;
    color: #8B7355;
    background: #faf6f0;
    border: 2rpx solid #e8dfd4;
    cursor: pointer;
    transition: all 0.2s;
  }

  .draft-btn:hover {
    border-color: #8B7355;
    color: #5C4A3A;
    background: #f0e6d8;
  }

  .draft-btn-icon {
    font-size: 1rem;
  }

  .preview-icon {
    font-size: 1.1rem;
  }

  .btn-primary {
    padding: 24rpx;
    border-radius: 12px;
    font-size: 1rem;
    cursor: pointer;
    transition: all 0.2s;
    border: none;
  }

  .btn-primary:not(.disabled):hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 40px rgba(212, 118, 60, 0.4);
  }

  .btn-primary.disabled {
    cursor: not-allowed;
  }

  .navbar-back {
    cursor: pointer;
    transition: opacity 0.2s;
  }

  .navbar-back:hover {
    opacity: 0.7;
  }

  .modal-mask {
    max-width: none !important;
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.6);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20rpx;
    box-sizing: border-box;
  }

  .modal-content {
    max-width: 520px;
    border-radius: 16px;
  }

  .modal-header {
    padding: 24rpx 32rpx;
  }

  .modal-title {
    font-size: 1rem;
  }

  .modal-close {
    font-size: 1.2rem;
    cursor: pointer;
  }

  .modal-body {
    padding: 32rpx;
  }

  .modal-actions {
    padding: 24rpx 32rpx;
    gap: 16rpx;
  }

  .modal-btn {
    padding: 20rpx;
    border-radius: 10px;
    font-size: 0.9rem;
    cursor: pointer;
    transition: all 0.2s;
  }

  .modal-btn.confirm:hover {
    opacity: 0.9;
  }

  .preview-modal {
    max-width: 800px;
    max-height: 90vh;
  }

  .preview-body {
    padding: 24rpx;
    overflow-y: auto;
    max-height: 75vh;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  /* 信笺卡片容器 */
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

  /* 关闭按钮 */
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

  /* 信笺背景图片 */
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

  /* 左上角：标题区域 */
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

  .letter-title-placeholder {
    font-size: 24rpx;
    color: #9B8B7A;
    font-family: 'STKaiti', 'Kaiti SC', serif;
    font-style: italic;
  }

  /* 左边区域：正文 */
  .letter-content-area {
    position: absolute;
    top: 12%;
    left: 7%;
    width: 330px;
    bottom: 7%;
    z-index: 1;
    overflow-y: auto;
    overflow-x: hidden;
    max-width: 330px;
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
    font-size: 17px;
    color: #2D1B0E;
    line-height: 1.65;
    white-space: pre-wrap;
    word-break: break-all !important;
    overflow-wrap: break-word !important;
    max-width: 330px;
    width: 330px;
    display: block;
    box-sizing: border-box;
  }

  .letter-body-text {
    font-size: 17px;
    color: #2D1B0E;
    line-height: 1.65;
    white-space: pre-wrap;
    word-break: break-all;
    overflow-wrap: break-word;
    display: block;
    width: 330px;
    max-width: 330px;
    box-sizing: border-box;
  }

  .letter-body /deep/ * {
    word-break: break-all !important;
    overflow-wrap: break-word !important;
    max-width: 100% !important;
    white-space: pre-wrap !important;
  }

  /* 右上角：邮票区域 */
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

  /* 邮戳放在邮票左下角1/4位置 */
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

  /* 右下角：落款区域 */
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
}

/* 信封选择器 - 与信戳样式一致 */
.envelope-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.envelope-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 8rpx;
  border-radius: 12rpx;
  border: 2rpx solid transparent;
  min-width: 80rpx;
  cursor: pointer;
  transition: all 0.2s;
}

.envelope-option:hover {
  background: #faf6f0;
}

.envelope-option.active {
  background: #fff8f0;
  border-color: #D4763C;
}

.envelope-option-preview {
  width: 56rpx;
  height: 42rpx;
  border-radius: 6rpx;
  overflow: hidden;
}

.env-preview-inner {
  width: 100%;
  height: 100%;
  position: relative;
}

.env-flap {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 28rpx solid transparent;
  border-right: 28rpx solid transparent;
  border-top: 16rpx solid;
}

.env-body {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 28rpx;
  border-radius: 0 0 6rpx 6rpx;
}

.env-seal {
  position: absolute;
  top: -8rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
  background: #C97B56;
  border: 1rpx solid #8B5A3C;
  display: flex;
  align-items: center;
  justify-content: center;
}

.env-seal-icon {
  font-size: 10rpx;
  color: white;
}

.env-seal-empty {
  width: 14rpx;
  height: 14rpx;
  top: -6rpx;
}

/* 信封样式变体 */
.env-preview-bamboo .env-flap { border-top-color: #8B7355; }
.env-preview-bamboo .env-body { background: #D4C5B0; }
.env-preview-bamboo .env-seal { background: #6B8E6B; border-color: #4A6A4A; }

.env-preview-paper .env-flap { border-top-color: #C97B56; }
.env-preview-paper .env-body { background: #F5E6D3; }
.env-preview-paper .env-seal { background: #C4564A; border-color: #8B3A3A; }

.env-preview-scroll .env-flap { border-top-color: #D4A574; }
.env-preview-scroll .env-body { background: #E8D5BF; }
.env-preview-scroll .env-seal { background: #C97B56; border-color: #8B5A3C; }

.env-preview-wooden .env-flap { border-top-color: #6B4423; }
.env-preview-wooden .env-body { background: #8B7355; }
.env-preview-wooden .env-seal { background: #A0C49D; border-color: #5A7A58; }

.env-preview-kraft .env-flap { border-top-color: #C97B56; }
.env-preview-kraft .env-body { background: #D4B896; }
.env-preview-kraft .env-seal { background: #8B4513; border-color: #5D2E0C; }

.env-preview-chinese .env-flap { border-top-color: #8B4513; }
.env-preview-chinese .env-body { background: #FDF5E6; }
.env-preview-chinese .env-seal { background: #C41E3A; border-color: #8B0000; }

.env-preview-translucent .env-flap { border-top-color: rgba(212, 184, 150, 0.6); }
.env-preview-translucent .env-body { background: rgba(255, 255, 255, 0.7); border: 1px solid rgba(212, 184, 150, 0.4); }
.env-preview-translucent .env-seal { background: rgba(201, 123, 86, 0.7); border-color: rgba(139, 90, 60, 0.7); }

.env-preview-pocket .env-flap { border-top-color: #D4C5B0; }
.env-preview-pocket .env-body { background: #FFFAF3; border: 1rpx solid #E8DFD4; }
.env-preview-pocket .env-seal { background: #8B7355; border-color: #5C4A3A; }

.envelope-option-name {
  font-size: 22rpx;
  color: #8B7355;
  white-space: nowrap;
}

.recipient-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 20rpx;
}
.recipient-type {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 24rpx;
  background: #faf6f0;
  border-radius: 12rpx;
  border: 2rpx solid transparent;
}
.recipient-type.active {
  background: #fff8f0;
  border-color: #c97b56;
}
.recipient-icon {
  font-size: 32rpx;
}
.recipient-name {
  font-size: 28rpx;
  color: #666;
}
.recipient-type.active .recipient-name {
  color: #c97b56;
  font-weight: 500;
}
.recipient-nickname {
  margin-top: 16rpx;
}
.nickname-input {
  width: 100%;
  padding: 20rpx 24rpx;
  background: #faf6f0;
  border-radius: 12rpx;
  font-size: 28rpx;
  border: 2rpx solid #e8dfd4;
}
.nickname-input:focus {
  border-color: #c97b56;
}
.recipient-contact {
  margin-top: 16rpx;
}
.contact-tabs {
  display: flex;
  gap: 16rpx;
  margin-bottom: 16rpx;
}
.contact-tab {
  padding: 12rpx 32rpx;
  background: #f5f0e8;
  border-radius: 8rpx;
  font-size: 26rpx;
  color: #999;
}
.contact-tab.active {
  background: #c97b56;
  color: #fff;
}
.contact-input {
  width: 100%;
  padding: 20rpx 24rpx;
  background: #faf6f0;
  border-radius: 12rpx;
  font-size: 28rpx;
  border: 2rpx solid #e8dfd4;
}
.contact-input:focus {
  border-color: #c97b56;
}
.editor-toolbar {
  display: flex;
  flex-direction: column;
  padding: 12rpx 16rpx;
  background: #faf6f0;
  border-radius: 12rpx 12rpx 0 0;
  border-bottom: 1rpx solid #e8dfd4;
  gap: 12rpx;
}
.toolbar-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  overflow-x: auto;
  white-space: nowrap;
}
.align-group {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex-shrink: 0;
}
.font-size-text {
  font-size: 20rpx;
  white-space: nowrap;
}
.font-size-btn {
  width: auto !important;
  min-width: 56rpx;
  padding: 0 8rpx;
}
@media (max-width: 768px) {
  .toolbar-row {
    flex-wrap: wrap;
    overflow-x: visible;
    white-space: normal;
    gap: 12rpx;
    justify-content: space-between;
  }
  .toolbar-divider {
    display: none;
  }
  .editor-resizer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24rpx;
    height: 60rpx;
    background: #f5f0e8;
    border-radius: 0 0 12rpx 12rpx;
    margin-top: -2rpx;
  }
  .resizer-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48rpx;
    height: 48rpx;
    background: #fff;
    border-radius: 8rpx;
    border: 2rpx solid #e8dfd4;
    cursor: pointer;
  }
  .resizer-btn:active {
    background: #f0e6d8;
  }
  .resizer-icon {
    font-size: 32rpx;
    color: #666;
    font-weight: bold;
    line-height: 1;
  }
  .resizer-label {
    font-size: 24rpx;
    color: #999;
  }
}
.toolbar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  background: #fff;
  border-radius: 8rpx;
  flex-shrink: 0;
}
.toolbar-btn:active {
  background: #f0e6d8;
}
.toolbar-icon {
  font-size: 32rpx;
  color: #666;
  font-weight: bold;
}
.toolbar-icon.italic {
  font-style: italic;
}
.toolbar-divider {
  width: 1rpx;
  height: 40rpx;
  background: #e0d5c8;
  margin: 0 8rpx;
  flex-shrink: 0;
}
.color-btn {
  position: relative;
}
.color-preview {
  width: 32rpx;
  height: 32rpx;
  border-radius: 4rpx;
  border: 2rpx solid #ccc;
}
.letter-editor {
  width: 100%;
  min-height: 300rpx;
  padding: 24rpx;
  font-size: 20px;
  line-height: 1.8;
  box-sizing: border-box;
}
.toolbar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  background: #fff;
  border-radius: 8rpx;
  flex-shrink: 0;
  position: relative;
  cursor: pointer;
}
.line-ruled .letter-editor {
  background-image: repeating-linear-gradient(
    transparent,
    transparent 47rpx,
    #d0c8bc 47rpx,
    #d0c8bc 48rpx
  );
  background-size: 100% 48rpx;
  background-attachment: local;
}
.line-dot .letter-editor {
  background-image: radial-gradient(#d0c8bc 1.5rpx, transparent 1.5rpx);
  background-size: 24rpx 24rpx;
  background-attachment: local;
}
.line-column .letter-editor {
  background-image: repeating-linear-gradient(
    90deg,
    transparent,
    transparent 119rpx,
    #d0c8bc 119rpx,
    #d0c8bc 120rpx
  );
  background-size: 120rpx 100%;
  background-attachment: local;
}
.line-cross .letter-editor {
  background-image:
    repeating-linear-gradient(
      transparent,
      transparent 23rpx,
      #e0d5c8 23rpx,
      #e0d5c8 24rpx
    ),
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent 23rpx,
      #e0d5c8 23rpx,
      #e0d5c8 24rpx
    );
  background-size: 100% 24rpx, 24rpx 100%;
  background-attachment: local;
}
.line-dashed .letter-editor {
  background-image: repeating-linear-gradient(
    transparent,
    transparent 31rpx,
    #d0c8bc 31rpx,
    #d0c8bc 32rpx
  );
  background-size: 100% 32rpx;
  background-attachment: local;
}
/* 预览信笺线条样式 */
.preview-letter.line-ruled {
  background-image: repeating-linear-gradient(
    transparent,
    transparent 47rpx,
    rgba(208,200,188,0.5) 47rpx,
    rgba(208,200,188,0.5) 48rpx
  );
  background-size: 100% 48rpx;
}
.preview-letter.line-dot {
  background-image: radial-gradient(rgba(208,200,188,0.5) 1.5rpx, transparent 1.5rpx);
  background-size: 24rpx 24rpx;
}
.preview-letter.line-column {
  background-image: repeating-linear-gradient(
    90deg,
    transparent,
    transparent 119rpx,
    rgba(208,200,188,0.5) 119rpx,
    rgba(208,200,188,0.5) 120rpx
  );
  background-size: 120rpx 100%;
}
.preview-letter.line-cross {
  background-image:
    repeating-linear-gradient(
      transparent,
      transparent 23rpx,
      rgba(224,213,200,0.5) 23rpx,
      rgba(224,213,200,0.5) 24rpx
    ),
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent 23rpx,
      rgba(224,213,200,0.5) 23rpx,
      rgba(224,213,200,0.5) 24rpx
    );
  background-size: 100% 24rpx, 24rpx 100%;
}
.preview-letter.line-dashed {
  background-image: repeating-linear-gradient(
    transparent,
    transparent 31rpx,
    rgba(208,200,188,0.5) 31rpx,
    rgba(208,200,188,0.5) 32rpx
  );
  background-size: 100% 32rpx;
}
.template-picker-btn {
  position: relative;
}
.template-picker-btn::after {
  content: '';
  position: absolute;
  right: 2rpx;
  bottom: 2rpx;
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: var(--paper-color, #c97b56);
  border: 2rpx solid #fff;
}
.color-modal {
  max-width: 600rpx;
}
.color-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  padding: 30rpx;
}
.color-item {
  width: 72rpx;
  height: 72rpx;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3rpx solid transparent;
}
.color-item.active {
  border-color: #c97b56;
}
.color-check {
  font-size: 36rpx;
  color: #fff;
  text-shadow: 0 1rpx 2rpx rgba(0,0,0,0.3);
}
.paper-modal {
  max-width: 600rpx;
}
.paper-modal-body {
  padding: 20rpx 30rpx 30rpx;
}
.paper-modal-section {
  margin-bottom: 30rpx;
}
.paper-modal-label {
  font-size: 26rpx;
  color: #999;
  margin-bottom: 16rpx;
}
.paper-color-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.paper-color-item {
  width: 72rpx;
  height: 72rpx;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3rpx solid transparent;
}
.paper-color-item.active {
  border-color: #c97b56;
}
.paper-color-check {
  font-size: 36rpx;
  color: #fff;
  text-shadow: 0 1rpx 2rpx rgba(0,0,0,0.3);
}
.paper-line-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.paper-line-item {
  width: 72rpx;
  height: 72rpx;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3rpx solid transparent;
  background: #fff;
  position: relative;
}
.paper-line-item.active {
  border-color: #c97b56;
}
.line-preview {
  width: 52rpx;
  height: 52rpx;
  border-radius: 6rpx;
  background: #fff;
  border: 1rpx solid #ddd;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}
.line-preview-text {
  font-size: 22rpx;
  color: #666;
  z-index: 2;
  position: relative;
}
.preview-ruled {
  background-image: repeating-linear-gradient(
    transparent,
    transparent 14rpx,
    #999 14rpx,
    #999 15rpx
  );
  background-color: #fff;
}
.preview-dot {
  background-image: radial-gradient(#999 2rpx, transparent 2rpx);
  background-size: 10rpx 10rpx;
  background-color: #fff;
}
.preview-column {
  background-image: repeating-linear-gradient(
    90deg,
    transparent,
    transparent 11rpx,
    #999 11rpx,
    #999 12rpx
  );
  background-color: #fff;
}
.preview-cross {
  background-image:
    repeating-linear-gradient(
      transparent,
      transparent 10rpx,
      #ccc 10rpx,
      #ccc 11rpx
    ),
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent 10rpx,
      #ccc 10rpx,
      #ccc 11rpx
    );
  background-color: #fff;
}
.preview-dashed {
  background-image: repeating-linear-gradient(
    transparent,
    transparent 10rpx,
    #999 10rpx,
    #999 11rpx
  );
  background-color: #fff;
}
.line-check {
  font-size: 36rpx;
  color: #fff;
  text-shadow: 0 1rpx 2rpx rgba(0,0,0,0.3);
  position: absolute;
}
.toolbar-btn-wrapper {
  position: relative;
}
.toolbar-tip {
  position: absolute;
  top: -52rpx;
  left: 50%;
  transform: translateX(-50%);
  padding: 8rpx 16rpx;
  background: rgba(0, 0, 0, 0.8);
  color: #fff;
  font-size: 20rpx;
  border-radius: 8rpx;
  white-space: nowrap;
  z-index: 100;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.2s;
}
.toolbar-btn-wrapper:hover .toolbar-tip {
  opacity: 1;
}
.toolbar-tip::before {
  content: '';
  position: absolute;
  bottom: -8rpx;
  left: 50%;
  transform: translateX(-50%);
  border-left: 8rpx solid transparent;
  border-right: 8rpx solid transparent;
  border-top: 8rpx solid rgba(0, 0, 0, 0.8);
}

/* 预览按钮 - 通用样式 */
.seal-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.seal-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 8rpx;
  border-radius: 12rpx;
  border: 2rpx solid transparent;
  min-width: 80rpx;
}

.seal-option.active {
  background: #fff8f0;
  border-color: #D4763C;
}

.seal-option-circle {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx dashed #d4c5b0;
  background: #faf6f0;
}

.seal-option.active .seal-option-circle {
  border-color: #D4763C;
  border-style: solid;
  background: #fff0e5;
}

.seal-option-icon {
  font-size: 28rpx;
}

.seal-option-empty {
  font-size: 20rpx;
  color: #bbb;
}

.seal-option-name {
  font-size: 22rpx;
  color: #8B7355;
  white-space: nowrap;
}

.seal-section {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.preview-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 18rpx 24rpx;
  border-radius: 12px;
  font-size: 28rpx;
  color: #8B7355;
  background: white;
  border: 2rpx solid #E8D5BF;
}

.preview-btn:active {
  background: #faf6f0;
  border-color: #D4763C;
}

.draft-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 18rpx 24rpx;
  border-radius: 12px;
  font-size: 28rpx;
  color: #8B7355;
  background: #faf6f0;
  border: 2rpx solid #e8dfd4;
}

.draft-btn:active {
  background: #f0e6d8;
  border-color: #8B7355;
}

.draft-btn-icon {
  font-size: 30rpx;
}

.preview-icon {
  font-size: 30rpx;
}

/* 预览弹窗 - 通用样式 */
.preview-modal {
  max-width: 640px;
  max-height: 85vh;
}

.preview-body {
  padding: 24rpx 32rpx;
  overflow-y: auto;
  max-height: 60vh;
}

.preview-letter {
  padding: 48rpx 40rpx;
  border-radius: 12px;
  border: 1px solid #e8dfd4;
  font-size: 28rpx;
  line-height: 2;
  color: #333;
}

.preview-recipient {
  font-size: 28rpx;
  margin-bottom: 24rpx;
  color: #2D1B0E;
  font-weight: 500;
}

.preview-recipient-label {
  color: #8B7355;
}

.preview-recipient-name {
  font-weight: 600;
  color: #D4763C;
  font-size: 30rpx;
}

.preview-content {
  min-height: 120rpx;
  margin-bottom: 32rpx;
  word-break: break-word;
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
  font-size: 28rpx;
  font-weight: 600;
  color: #2D1B0E;
}

.preview-signature-date {
  font-size: 24rpx;
  color: #8B7355;
}

.preview-signature-sendto {
  font-size: 24rpx;
  color: #8B7355;
  margin-top: 4rpx;
}

.preview-signature-loc {
  font-size: 24rpx;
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

.preview-letter.paper-starry .preview-seal-overlay,
.preview-letter.paper-night .preview-seal-overlay {
  opacity: 0.75;
}

/* 暗色模板文字适配 */
.preview-letter.paper-starry,
.preview-letter.paper-night {
  color: #fff;
}

.preview-letter.paper-starry .preview-recipient,
.preview-letter.paper-night .preview-recipient {
  color: #fff;
}

.preview-letter.paper-starry .preview-recipient-label,
.preview-letter.paper-night .preview-recipient-label {
  color: rgba(255,255,255,0.7);
}

.preview-letter.paper-starry .preview-recipient-name,
.preview-letter.paper-night .preview-recipient-name {
  color: #FFE44D;
}

.preview-letter.paper-starry .preview-signature,
.preview-letter.paper-night .preview-signature {
  border-top-color: rgba(255,255,255,0.3);
}

.preview-letter.paper-starry .preview-signature-name,
.preview-letter.paper-night .preview-signature-name {
  color: #fff;
}

.preview-letter.paper-starry .preview-signature-date,
.preview-letter.paper-night .preview-signature-date {
  color: rgba(255,255,255,0.7);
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