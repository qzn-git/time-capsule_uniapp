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

      <view class="form-section">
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
              <view class="toolbar-btn" @tap="formatText('bold')">
                <text class="toolbar-icon">B</text>
              </view>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="formatText('italic')">
                <text class="toolbar-icon italic">I</text>
              </view>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="formatText('underline')">
                <text class="toolbar-icon">U</text>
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
          <view class="toolbar-row">
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="formatText('alignLeft')">
                <text class="toolbar-icon">≡</text>
              </view>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="formatText('alignCenter')">
                <text class="toolbar-icon">≡</text>
              </view>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="formatText('alignRight')">
                <text class="toolbar-icon">≡</text>
              </view>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="insertImage">
                <text class="toolbar-icon">📷</text>
              </view>
            </view>
            <view class="toolbar-btn-wrapper">
              <view class="toolbar-btn" @tap="showPaperModal = true">
                <text class="toolbar-icon">📄</text>
              </view>
            </view>
          </view>
        </view>
        <view class="letter-paper" :class="['paper-' + selectedTemplate, 'line-' + selectedLine]">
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
        <view class="ai-polish-row" v-if="mode !== 'reply'">
          <view class="ai-polish-btn" @tap="openStyleSelect">
            <text class="ai-polish-icon">💡</text>
            <text>AI润色</text>
          </view>
        </view>
      </view>

      <view class="form-section" v-if="mode === 'create' || mode === 'edit'">
        <view class="form-label">解锁日期</view>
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
        <view class="date-hint">信件将在所选日期自动解锁</view>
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
        <view class="form-label">信戳选择</view>
        <view class="seal-selector">
          <view
            v-for="seal in seals"
            :key="seal.id"
            class="seal-option"
            :class="{ active: selectedSeal === seal.id }"
            @tap="selectedSeal = seal.id"
          >
            <view class="seal-option-circle" :class="'seal-' + seal.id">
              <text v-if="seal.icon" class="seal-option-icon">{{ seal.icon }}</text>
              <text v-else class="seal-option-empty">—</text>
            </view>
            <text class="seal-option-name">{{ seal.name }}</text>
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

    <view class="modal-mask" v-if="showPolishModal" @tap="closePolishModal">
      <view class="modal-content polish-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">AI润色结果</text>
          <text class="modal-close" @tap="closePolishModal">✕</text>
        </view>
        <view class="polish-style-bar">
          <text class="polish-style-label">当前风格：</text>
          <text class="polish-style-name">{{ currentStyleIcon }} {{ currentStyleName }}</text>
        </view>
        <view class="modal-body">
          <view v-if="polishLoading" style="text-align:center; padding: 40rpx 0;">
            <view class="polish-loading-text">正在润色中...</view>
          </view>
          <textarea
            v-else
            class="polish-textarea"
            v-model="polishedText"
            maxlength="2000"
            auto-height
          />
        </view>
        <view class="polish-actions">
          <view class="polish-action-btn" @tap="changeStyle">
            <text class="polish-action-icon">🎨</text>
            <text>换风格</text>
          </view>
          <view class="polish-action-btn" @tap="rePolish">
            <text class="polish-action-icon">🔄</text>
            <text>重新润色</text>
          </view>
        </view>
        <view class="modal-actions">
          <view class="modal-btn cancel" @tap="closePolishModal">取消</view>
          <view class="modal-btn confirm" @tap="applyPolish">使用润色结果</view>
        </view>
      </view>
    </view>

    <view class="modal-mask" v-if="showStyleModal" @tap="closeStyleModal">
      <view class="modal-content style-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">选择润色风格</text>
          <text class="modal-close" @tap="closeStyleModal">✕</text>
        </view>
        <view class="style-list">
          <view
            v-for="style in styleList"
            :key="style.key"
            class="style-item"
            :class="{ active: selectedPolishStyle === style.key }"
            @tap="selectStyle(style.key)"
          >
            <view class="style-icon">{{ style.icon }}</view>
            <view class="style-info">
              <view class="style-name">{{ style.name }}</view>
              <view class="style-desc">{{ style.desc }}</view>
            </view>
            <view class="style-check" v-if="selectedPolishStyle === style.key">✓</view>
          </view>
        </view>
        <view class="modal-actions">
          <view class="modal-btn cancel" @tap="closeStyleModal">取消</view>
          <view class="modal-btn confirm" @tap="confirmStyle">开始润色</view>
        </view>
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

    <view class="modal-mask" v-if="showPaperModal" @tap="showPaperModal = false">
      <view class="modal-content paper-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">选择信纸</text>
          <text class="modal-close" @tap="showPaperModal = false">✕</text>
        </view>
        <view class="paper-modal-body">
          <view class="paper-modal-section">
            <view class="paper-modal-label">背景颜色</view>
            <view class="paper-color-grid">
              <view
                v-for="tpl in templates"
                :key="tpl.id"
                class="paper-color-item"
                :style="{ backgroundColor: tpl.color }"
                :class="{ active: selectedTemplate === tpl.id }"
                @tap="selectTemplate(tpl.id)"
              >
                <text class="paper-color-check" v-if="selectedTemplate === tpl.id">✓</text>
              </view>
            </view>
          </view>
          <view class="paper-modal-section">
            <view class="paper-modal-label">线条样式</view>
            <view class="paper-line-grid">
              <view
                v-for="line in lines"
                :key="line.id"
                class="paper-line-item"
                :class="{ active: selectedLine === line.id }"
                @tap="selectLine(line.id)"
              >
                <view class="line-preview" :class="'preview-' + line.id">
                  <text class="line-preview-text">文</text>
                </view>
                <text class="line-check" v-if="selectedLine === line.id">✓</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 信笺预览弹窗 -->
    <view class="modal-mask" v-if="showPreview" @tap="closePreview">
      <view class="modal-content preview-modal" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">信笺预览</text>
          <text class="modal-close" @tap="closePreview">✕</text>
        </view>
        <view class="preview-body">
          <!-- 信笺内容 - 书信格式 -->
          <view class="preview-letter" :class="['paper-' + selectedTemplate, 'line-' + selectedLine]" :style="{ backgroundColor: previewTemplateColor }">
            <!-- 收信人称呼 -->
            <view class="preview-recipient">
              <text class="preview-recipient-label">致</text>
              <text class="preview-recipient-name">{{ previewRecipientText }}</text>
              <text>：</text>
            </view>

            <!-- 信笺正文 -->
            <view class="preview-content">
              <rich-text :nodes="previewContent"></rich-text>
            </view>

            <!-- 落款 + 信戳 -->
            <view class="preview-signature">
              <view class="preview-signature-row">
                <view v-if="selectedSeal !== 'none'" class="preview-seal-overlay" :class="'seal-color-' + selectedSeal">
                  <text class="preview-seal-icon">{{ getSealIcon(selectedSeal) }}</text>
                </view>
                <view class="preview-signature-name">{{ senderName }}</view>
              </view>
              <view class="preview-signature-date">写于 {{ createdDateStr }}<text v-if="selectedProvince"> · {{ selectedProvince }}</text></view>
              <view class="preview-signature-sendto">寄往 {{ deliveryDateStr }}</view>
            </view>
          </view>
        </view>
        <view class="modal-actions">
          <view class="modal-btn cancel" @tap="closePreview">关闭</view>
          <view class="modal-btn confirm" @tap="closePreview">确认</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { loadLetters, saveLetters, loadUser, addDraft, updateDraft, getDraftById, deleteDraft } from '@/utils/storage.js'
import { generateId, getDaysInMonth } from '@/utils/util.js'
import { polishWithDelay, getStyleList } from '@/utils/ai-polish.js'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'
import DynamicBackground from '@/components/DynamicBackground.vue'

const TEMPLATES = [
  { id: 'classic', name: '经典米白', color: '#FFFAF3' },
  { id: 'warm', name: '暖黄信纸', color: '#FFF7ED' },
  { id: 'pink', name: '淡粉信纸', color: '#FDF2F8' },
  { id: 'ocean', name: '海洋蓝信纸', color: '#E8F4F8' },
  { id: 'green', name: '薄荷绿信纸', color: '#E8F5E9' },
  { id: 'vintage', name: '复古牛皮纸', color: '#F5E6D3' },
  { id: 'starry', name: '星空信纸', color: '#5a5a8a' },
  { id: 'night', name: '夜色信纸', color: '#505080' },
  { id: 'lavender', name: '薰衣草紫', color: '#F3E8FF' },
  { id: 'sunset', name: '日落橙', color: '#FFEDD5' },
  { id: 'sakura', name: '樱花信纸', color: '#FFE4E6' },
  { id: 'autumn', name: '秋叶金黄', color: '#FEF3C7' }
]

const FONT_FAMILIES = [
  { name: '系统默认', value: '' },
  { name: '宋体', value: 'SimSun, serif' },
  { name: '微软雅黑', value: 'Microsoft YaHei, sans-serif' },
  { name: '楷体', value: 'KaiTi, serif' },
  { name: '黑体', value: 'SimHei, sans-serif' },
  { name: '仿宋', value: 'FangSong, serif' },
  { name: '思源宋体', value: '"Source Han Serif CN", "Noto Serif SC", serif' }
]

const LINES = [
  { id: 'none', name: '空白' },
  { id: 'ruled', name: '横线' },
  { id: 'dot', name: '点阵' }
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

const SEALS = [
  { id: 'none', name: '无', icon: '' },
  { id: 'time', name: '时光印', icon: '⏳' },
  { id: 'wax', name: '火漆印', icon: '🔥' },
  { id: 'heart', name: '心形印', icon: '💝' },
  { id: 'flower', name: '花押印', icon: '🌸' },
  { id: 'star', name: '星月印', icon: '⭐' },
  { id: 'butterfly', name: '蝴蝶印', icon: '🦋' },
  { id: 'feather', name: '羽毛印', icon: '🪶' },
  { id: 'leaf', name: '落叶印', icon: '🍂' }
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
      selectedTemplate: 'classic',
      letterTitle: '',
      letterContent: '',
      selectedYear: 0,
      selectedMonth: 0,
      selectedDay: 0,
      selectedHour: 0,
      selectedMinute: 0,
      templates: TEMPLATES,
      quickDates: QUICK_DATES,
      selectedRecipient: 'self',
      recipientTypes: RECIPIENT_TYPES,
      contactType: 'email',
      contactValue: '',
      lines: LINES,
      selectedLine: 'none',
      showPaperModal: false,
      tooltipText: '',
      recipientNickname: '',
      showSealAnimation: false,
      sealPhase: 0,
      showPolishModal: false,
      polishLoading: false,
      polishedText: '',
      showStyleModal: false,
      selectedPolishStyle: 'warm',
      styleList: [],
      originalDeliveryTime: '',
      titleInputFocus: false,
      editorCtx: null,
      fontSizeOptions: ['20px', '22px', '24px', '26px', '28px', '30px'],
      currentFontSize: '20px',
      colorList: ['#333333', '#666666', '#999999', '#c97b56', '#e74c3c', '#e67e22', '#f39c12', '#27ae60', '#3498db', '#9b59b6', '#1abc9c', '#e91e63'],
      currentColor: '#333333',
      showColorPicker: false,
      editorHeight: 400,
      showPreview: false,
      isPublic: false,
      selectedProvince: '',
      provinceList: PROVINCES,
      selectedSeal: 'none',
      seals: SEALS,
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
      return '封印信笺'
    },
    currentStyleName() {
      const style = this.styleList.find(s => s.key === this.selectedPolishStyle)
      return style ? style.name : '温暖治愈'
    },
    currentStyleIcon() {
      const style = this.styleList.find(s => s.key === this.selectedPolishStyle)
      return style ? style.icon : '☀️'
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
    previewDate() {
      return this.createdDateStr
    },
    createdDateStr() {
      const now = new Date()
      return now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日'
    },
    deliveryDateStr() {
      if (!this.selectedYear || !this.selectedMonth || !this.selectedDay) return '待选择'
      return this.selectedYear + '年' + this.selectedMonth + '月' + this.selectedDay + '日'
    },
    previewTemplateColor() {
      const tpl = this.templates.find(t => t.id === this.selectedTemplate)
      return tpl ? tpl.color : '#FFFAF3'
    }
  },
  onLoad(options) {
    if (this.checkAdminRedirect()) return
    this.styleList = getStyleList()
    if (options.mode === 'edit' && options.id) {
      this.mode = 'edit'
      this.editId = options.id
      this.loadLetterForEdit(options.id)
    } else if (options.mode === 'reply' && options.id) {
      this.mode = 'reply'
      this.replyTo = options.id
    } else if (options.draftId) {
      this.draftId = options.draftId
      this.loadDraftForEdit(options.draftId)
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
    loadLetterForEdit(id) {
      const letters = loadLetters()
      const letter = letters.find(l => l._id === id)
      if (letter) {
        this.selectedTemplate = letter.templateId || 'classic'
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
        this.selectedLine = letter.lineStyle || 'none'
        this.selectedProvince = letter.location || ''
      }
    },
    selectTemplate(tplId) {
      this.selectedTemplate = tplId
    },
    selectLine(lineId) {
      this.selectedLine = lineId
    },
    showTooltip(text, event) {
      this.tooltipText = text
    },
    hideTooltip() {
      this.tooltipText = ''
    },
    onTemplateChange(e) {
      const index = e.detail.value
      this.selectedTemplate = this.templates[index].id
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
    loadDraftForEdit(draftId) {
      const draft = getDraftById(draftId)
      if (draft) {
        this.letterTitle = draft.title || ''
        this.letterContent = draft.content || ''
        this.selectedTemplate = draft.templateId || 'classic'
        this.selectedLine = draft.lineStyle || 'none'
        this.isPublic = draft.isPublic || false
        this.selectedProvince = draft.location || ''
        this.selectedSeal = draft.seal || 'none'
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
    saveDraft() {
      const draftData = {
        title: this.letterTitle,
        content: this.letterContent,
        templateId: this.selectedTemplate,
        lineStyle: this.selectedLine,
        isPublic: this.isPublic,
        location: this.selectedProvince,
        seal: this.selectedSeal,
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
        updateDraft(draftData)
      } else {
        const draft = addDraft(draftData)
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
    onEditorReady() {
      uni.createSelectorQuery().select('#editor').context((res) => {
        this.editorCtx = res.context
        if (this.mode === 'edit' && this.editId) {
          const letters = loadLetters()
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
        case 'bold':
          this.editorCtx.format('bold')
          break
        case 'italic':
          this.editorCtx.format('italic')
          break
        case 'underline':
          this.editorCtx.format('underline')
          break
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
    insertImage() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const tempFilePath = res.tempFilePaths[0]
          if (this.editorCtx) {
            this.editorCtx.insertImage({
              src: tempFilePath,
              success: () => {
                uni.showToast({
                  title: '图片已插入',
                  icon: 'success'
                })
              }
            })
          }
        }
      })
    },
    openStyleSelect() {
      const content = this.letterContent.trim()
      if (!content || content.length < 10) {
        uni.showToast({
          title: '内容太短，无法润色',
          icon: 'none'
        })
        return
      }
      this.showStyleModal = true
    },
    selectStyle(key) {
      this.selectedPolishStyle = key
    },
    confirmStyle() {
      this.showStyleModal = false
      this.showPolishModal = true
      this.doAIPolish()
    },
    closeStyleModal() {
      this.showStyleModal = false
    },
    doAIPolish() {
      // 从HTML中提取纯文本进行润色
      const htmlContent = this.letterContent.trim()
      const plainText = htmlContent.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim()
      if (!plainText || plainText.length < 10) {
        uni.showToast({
          title: '内容太短，无法润色',
          icon: 'none'
        })
        return
      }
      this.polishLoading = true
      this.polishedText = ''
      polishWithDelay(plainText, this.selectedPolishStyle, (err, result) => {
        if (err) {
          uni.showToast({
            title: err,
            icon: 'none'
          })
          this.showPolishModal = false
          return
        }
        this.polishedText = result
        this.polishLoading = false
      })
    },
    changeStyle() {
      this.showStyleModal = true
    },
    rePolish() {
      this.doAIPolish()
    },
    closePolishModal() {
      this.showPolishModal = false
    },
    applyPolish() {
      // 将纯文本转为HTML并更新编辑器
      const html = '<p>' + this.polishedText.replace(/\n/g, '<br>') + '</p>'
      this.letterContent = html
      if (this.editorCtx) {
        this.editorCtx.setContents({ html: html })
      }
      this.showPolishModal = false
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
    saveLetter() {
      const letters = loadLetters()
      const title = this.letterTitle.trim()
      const content = this.letterContent.trim()
      let deliveryTime = ''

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
        }
        saveLetters(letters)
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
          letters[idx].templateId = this.selectedTemplate
          if (deliveryTime) letters[idx].deliveryTime = deliveryTime
          letters[idx].recipient = {
            type: this.selectedRecipient,
            contactType: this.contactType,
            contactValue: this.contactValue.trim(),
            nickname: this.recipientNickname.trim()
          }
          letters[idx].lineStyle = this.selectedLine
          letters[idx].isPublic = this.isPublic
          letters[idx].location = this.selectedProvince || ''
          letters[idx].seal = this.selectedSeal
          letters[idx].senderName = this.senderName
          letters[idx].userId = loadUser()._id
        }
        saveLetters(letters)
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
        templateId: this.selectedTemplate,
        lineStyle: this.selectedLine,
        isPublic: this.isPublic,
        location: this.selectedProvince || '',
        seal: this.selectedSeal,
        senderName: this.senderName,
        userId: user._id,
        recipient: recipientInfo,
        replies: []
      }
      letters.unshift(newLetter)
      saveLetters(letters)
      if (this.draftId) { deleteDraft(this.draftId) }
      uni.showToast({
        title: '信笺已封印！',
        icon: 'success'
      })
      setTimeout(() => {
        uni.redirectTo({
          url: '/pages-pc/letters/letters'
        })
      }, 500)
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
      if (this.editorHeight < 1200) {
        this.editorHeight += 100
      }
    },
    decreaseEditorHeight() {
      if (this.editorHeight > 200) {
        this.editorHeight -= 100
      }
    },
    getSealIcon(sealId) {
      const seal = this.seals.find(s => s.id === sealId)
      return seal ? seal.icon : ''
    },
    getSealName(sealId) {
      const seal = this.seals.find(s => s.id === sealId)
      return seal ? seal.name : ''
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

  .form-label {
    font-size: 1rem;
    margin-bottom: 20rpx;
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
  }

  .letter-editor {
    min-height: 400rpx;
    font-size: 0.95rem;
    resize: vertical;
    max-height: 800px;
  }

  .editor-resizer {
    display: none;
  }

  .word-count {
    font-size: 0.8rem;
  }

  .ai-polish-btn {
    padding: 10rpx 20rpx;
    border-radius: 30px;
    font-size: 0.85rem;
    cursor: pointer;
    transition: all 0.2s;
  }

  .ai-polish-btn:hover {
    background: rgba(212, 118, 60, 0.15);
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
    font-size: 16px;
    line-height: 2;
    color: #333;
  }

  .preview-recipient {
    font-size: 1rem;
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
    font-size: 1.05rem;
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
    font-size: 1rem;
    font-weight: 600;
    color: #2D1B0E;
  }

  .preview-signature-date {
    font-size: 0.85rem;
    color: #8B7355;
  }

  .preview-signature-sendto {
    font-size: 0.85rem;
    color: #8B7355;
    margin-top: 4rpx;
  }

  .preview-signature-loc {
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

  .preview-letter.paper-starry .preview-seal-overlay,
  .preview-letter.paper-night .preview-seal-overlay {
    opacity: 0.75;
  }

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
}

.polish-modal {
  max-height: 85vh;
}
.polish-style-bar {
  display: flex;
  align-items: center;
  padding: 0 30rpx 20rpx;
  border-bottom: 1rpx solid #f0e6d8;
}
.polish-style-label {
  font-size: 26rpx;
  color: #999;
}
.polish-style-name {
  font-size: 28rpx;
  color: #c97b56;
  font-weight: 500;
}
.polish-actions {
  display: flex;
  gap: 20rpx;
  padding: 20rpx 30rpx;
  border-top: 1rpx solid #f0e6d8;
}
.polish-action-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 16rpx 0;
  background: #faf6f0;
  border-radius: 12rpx;
  font-size: 26rpx;
  color: #8b6f5a;
}
.polish-action-btn:active {
  background: #f0e6d8;
}
.polish-action-icon {
  font-size: 32rpx;
}
.style-modal {
  max-height: 80vh;
}
.style-list {
  max-height: 60vh;
  overflow-y: auto;
  padding: 10rpx 0;
}
.style-item {
  display: flex;
  align-items: center;
  padding: 24rpx 30rpx;
  gap: 20rpx;
  border-bottom: 1rpx solid #f5f0e8;
}
.style-item:active {
  background: #faf6f0;
}
.style-item.active {
  background: #fff8f0;
}
.style-icon {
  font-size: 48rpx;
  width: 64rpx;
  text-align: center;
}
.style-info {
  flex: 1;
}
.style-name {
  font-size: 30rpx;
  color: #333;
  font-weight: 500;
  margin-bottom: 6rpx;
}
.style-desc {
  font-size: 24rpx;
  color: #999;
}
.style-check {
  font-size: 36rpx;
  color: #c97b56;
  font-weight: bold;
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
