<template>
  <view class="tip-mask" v-if="tipStore.visible" @tap="onMaskTap">
    <view class="tip-modal" @tap.stop>
      <!-- 头部 -->
      <view class="tip-header">
        <text class="tip-title">支持作者 ♥</text>
        <text class="tip-close" @tap="tipStore.close()">✕</text>
      </view>

      <!-- 步骤一：选择金额 -->
      <block v-if="step === 'select'">
        <view class="tip-sub">请选择打赏金额</view>
        <view class="tip-amounts">
          <view
            v-for="a in presets"
            :key="a"
            class="tip-amount"
            :class="{ active: !customMode && amount === a }"
            @tap="selectPreset(a)"
          >¥{{ a }}</view>
          <view
            class="tip-amount"
            :class="{ active: customMode }"
            @tap="enableCustom"
          >自定义</view>
        </view>

        <view v-if="customMode" class="tip-custom">
          <text class="tip-cur">¥</text>
          <input
            class="tip-custom-input"
            type="digit"
            v-model="customValue"
            placeholder="0.00"
            @input="onCustomInput"
          />
        </view>
        <view v-if="customError" class="tip-err">{{ customError }}</view>

        <!-- 支付方式 -->
        <view class="tip-label">支付方式</view>
        <view class="tip-platforms">
          <view class="tip-platform" :class="{ active: platform === 'wechat' }" @tap="platform = 'wechat'">微信</view>
          <view class="tip-platform" :class="{ active: platform === 'alipayPage' }" @tap="platform = 'alipayPage'">支付宝</view>
        </view>
        <view v-if="platform === 'alipayPage'" class="tip-channel-hint">将跳转支付宝官方收银台，金额自动带入，付款后自动返回并核对结果</view>

        <!-- 留言 -->
        <view class="tip-label">留言（选填）</view>
        <textarea
          class="tip-message"
          v-model="message"
          maxlength="50"
          placeholder="说点什么鼓励一下吧～"
        />

        <!-- 匿名 -->
        <view class="tip-anon" @tap="anonymous = !anonymous">
          <view class="tip-check" :class="{ checked: anonymous }">{{ anonymous ? '✓' : '' }}</view>
          <text>匿名打赏</text>
        </view>

        <view class="tip-actions">
          <view class="tip-btn ghost" @tap="tipStore.close()">取消</view>
          <view
            class="tip-btn primary"
            :class="{ disabled: !validAmount }"
            @tap="goPay"
          >{{ payButtonText }}</view>
        </view>
      </block>

      <!-- 步骤二 A：扫码支付（二维码通道） -->
      <block v-else-if="step === 'pay'">
        <view class="tip-pay-amt">¥{{ displayAmount }}</view>
        <view class="tip-pay-tip">请使用微信扫下方二维码支付</view>
        <image class="tip-qr" :src="qrSrc" mode="aspectFit" />
        <view class="tip-pay-note">支付时请手动输入金额 ¥{{ displayAmount }}</view>
        <view v-if="submitting" class="tip-btn primary disabled">提交中…</view>
        <view v-else class="tip-btn primary" @tap="confirmPaid">我已完成支付</view>
        <view class="tip-back" @tap="step = 'select'">‹ 返回修改</view>
      </block>

      <!-- 步骤二 B：支付宝网页收银台已打开 -->
      <block v-else-if="step === 'redirect'">
        <view class="tip-done-icon">💳</view>
        <view class="tip-done-title">已前往支付宝收银台</view>
        <view class="tip-done-sub">金额 ¥{{ displayAmount }} 已自动带入，完成付款后会返回本站</view>
        <view class="tip-order-no">订单号 {{ outTradeNo }}</view>
        <view v-if="submitting" class="tip-btn primary disabled">查询中…</view>
        <view v-else class="tip-btn primary" @tap="confirmAlipayPaid">我已完成支付，查询结果</view>
        <view class="tip-back" @tap="backToSelect">‹ 返回修改金额</view>
      </block>

      <!-- 步骤二 C：回跳后自动核对支付结果 -->
      <block v-else-if="step === 'verify'">
        <view class="tip-done-icon">⏳</view>
        <view class="tip-done-title">正在核对支付结果…</view>
        <view class="tip-done-sub">正在向服务端查询订单真实状态，请稍候</view>
        <view class="tip-order-no">订单号 {{ outTradeNo }}</view>
        <view class="tip-btn primary" @tap="tipStore.close()">稍后再说</view>
      </block>

      <!-- 步骤三：完成 -->
      <block v-else>
        <view class="tip-done-icon">🎉</view>
        <view class="tip-done-title">感谢你的支持！</view>
        <view class="tip-done-sub">你的打赏已记录，心意已收到</view>
        <view class="tip-btn primary" @tap="tipStore.close()">完成</view>
      </block>

      <!-- 感谢墙（支付中的步骤隐藏，保持专注） -->
      <view class="tip-wall" v-if="step === 'select' || step === 'done'">
        <view class="tip-wall-head">
          <text class="tip-wall-title">感谢墙</text>
          <text class="tip-wall-stat">已收 {{ summary.totalCount }} 笔 · 累计 ¥{{ summary.totalAmount }}</text>
        </view>
        <view v-if="summary.recent.length === 0" class="tip-wall-empty">成为第一个支持的人吧～</view>
        <view v-else class="tip-wall-list">
          <view v-for="t in summary.recent" :key="t._id" class="tip-wall-item">
            <view class="tip-wall-row">
              <text class="tip-wall-name">{{ t.nickName }}</text>
              <text class="tip-wall-amt">¥{{ t.amount }}</text>
            </view>
            <view v-if="t.message" class="tip-wall-msg">{{ t.message }}</view>
            <view class="tip-wall-time">{{ formatTime(t.createdAt) }}</view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { useTipStore } from '@/store/tip.js'
import { callFunction } from '@/utils/cloud.js'

export default {
  name: 'TipModal',
  data() {
    return {
      tipStore: useTipStore(),
      step: 'select',
      presets: [6.6, 16.6, 66, 99],
      amount: 6.6,
      customMode: false,
      customValue: '',
      customError: '',
      platform: 'wechat',
      message: '',
      anonymous: false,
      submitting: false,
      outTradeNo: '',
      summary: { totalAmount: 0, totalCount: 0, recent: [] }
    }
  },
  computed: {
    displayAmount() {
      return this.customMode ? (Number(this.customValue) || 0) : this.amount
    },
    validAmount() {
      const v = this.displayAmount
      return v > 0 && v <= 100000
    },
    qrSrc() {
      // 扫码通道仅保留微信（支付宝走官方网页收银台），不再引用占位图
      return '/static/qr-wechat.png'
    },
    payButtonText() {
      return this.platform === 'alipayPage'
        ? '前往支付宝支付 ¥' + this.displayAmount
        : '去支付 ¥' + this.displayAmount
    }
  },
  mounted() {
    // 同步回跳：结果页把 out_trade_no 透传为 tip_out_trade_no。
    // 回跳参数本身不作为付款成功依据，必须由服务端交易查询确认。
    if (typeof window === 'undefined') return
    const m = /[?&]tip_out_trade_no=([^&]+)/.exec(window.location.search || '')
    if (!m) return
    const no = decodeURIComponent(m[1])
    if (!no) return
    try {
      const url = new URL(window.location.href)
      url.searchParams.delete('tip_out_trade_no')
      window.history.replaceState({}, '', url.pathname + url.search + url.hash)
    } catch (e) { /* ignore */ }
    this.tipStore.open({ outTradeNo: no })
  },
  watch: {
    'tipStore.visible'(v) {
      if (v) this.onOpen()
    }
  },
  methods: {
    onOpen() {
      this.step = 'select'
      this.customMode = false
      this.amount = this.presets[0]
      this.customValue = ''
      this.customError = ''
      this.message = ''
      this.anonymous = false
      this.platform = 'wechat'
      this.outTradeNo = ''
      // 支付宝网页支付回跳：直接向服务端查询订单真实状态
      const pending = this.tipStore.pendingOutTradeNo
      if (pending) {
        this.outTradeNo = pending
        this.step = 'verify'
        this.verifyReturn()
        return
      }
      this.loadSummary()
    },
    selectPreset(a) {
      this.customMode = false
      this.amount = a
      this.customError = ''
    },
    enableCustom() {
      this.customMode = true
      this.customValue = ''
      this.customError = ''
    },
    onCustomInput() {
      const v = this.customValue
      if (v === '') {
        this.customError = ''
        return
      }
      const n = Number(v)
      if (isNaN(n) || n <= 0) {
        this.customError = '金额必须大于 0'
        return
      }
      if (n > 100000) {
        this.customError = '单笔最多 ¥100000'
        return
      }
      const parts = String(v).split('.')
      if (parts[1] && parts[1].length > 2) {
        this.customError = '最多保留两位小数'
        return
      }
      this.customError = ''
    },
    goPay() {
      if (!this.validAmount) {
        uni.showToast({ title: this.customError || '请输入有效金额', icon: 'none' })
        return
      }
      if (this.platform === 'alipayPage') {
        this.startAlipayPagePay()
        return
      }
      this.step = 'pay'
    },
    // 支付宝网页支付：下单 → 拿到 SDK 生成的 POST 表单 → 浏览器渲染并自动提交，跳转官方收银台
    async startAlipayPagePay() {
      if (this.submitting) return
      this.submitting = true
      try {
        const res = await callFunction('createAlipayOrder', {
          amount: this.displayAmount,
          message: this.message.trim(),
          anonymous: this.anonymous,
          letterId: this.tipStore.letterId || ''
        })
        this.outTradeNo = (res && res.outTradeNo) || ''
        const html = (res && res.paymentHtml) || ''
        if (!html) throw new Error('未获取到支付表单')
        // 本地 mock 模式：不跳真实收银台，直接模拟付款成功
        if ((res && res.mock) || html.indexOf('data-mock-pay') !== -1) {
          await callFunction('alipayNotify', { outTradeNo: this.outTradeNo })
          this.step = 'done'
          this.loadSummary()
          return
        }
        if (typeof document === 'undefined') {
          uni.showToast({ title: '请在浏览器中打开以完成支付', icon: 'none' })
          return
        }
        const holder = document.createElement('div')
        holder.style.display = 'none'
        holder.innerHTML = html
        const form = holder.querySelector('form')
        if (!form) throw new Error('支付表单解析失败')
        document.body.appendChild(holder)
        this.step = 'redirect'
        form.submit()
      } catch (e) {
        uni.showToast({ title: (e && e.message) || '下单失败', icon: 'none' })
      } finally {
        this.submitting = false
      }
    },
    // 主动查询支付结果（未收到异步通知或结果未知时的补偿查询）
    async confirmAlipayPaid() {
      if (this.submitting || !this.outTradeNo) return
      this.submitting = true
      try {
        const res = await callFunction('queryAlipayOrder', { outTradeNo: this.outTradeNo })
        if (res && res.paid) {
          this.step = 'done'
          this.loadSummary()
        } else {
          uni.showToast({ title: '尚未查询到支付结果，请完成付款后重试', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: (e && e.message) || '查询失败', icon: 'none' })
      } finally {
        this.submitting = false
      }
    },
    // 同步回跳后自动验单：结果与手动查询一致，回跳参数本身不作为付款成功依据
    async verifyReturn() {
      if (!this.outTradeNo) { this.step = 'select'; return }
      try {
        const res = await callFunction('queryAlipayOrder', { outTradeNo: this.outTradeNo })
        if (res && res.paid) {
          this.step = 'done'
          this.loadSummary()
        } else {
          this.step = 'redirect'
          uni.showToast({ title: '暂未确认到支付结果，可稍后重试', icon: 'none' })
        }
      } catch (e) {
        this.step = 'redirect'
        uni.showToast({ title: (e && e.message) || '结果查询失败', icon: 'none' })
      }
    },
    backToSelect() {
      this.step = 'select'
      this.outTradeNo = ''
      this.tipStore.pendingOutTradeNo = ''
      this.loadSummary()
    },
    async confirmPaid() {
      if (this.submitting) return
      this.submitting = true
      try {
        await callFunction('createTip', {
          amount: this.displayAmount,
          message: this.message.trim(),
          anonymous: this.anonymous,
          letterId: this.tipStore.letterId || '',
          platform: this.platform
        })
        this.step = 'done'
        this.loadSummary()
      } catch (e) {
        uni.showToast({ title: (e && e.message) || '提交失败', icon: 'none' })
      } finally {
        this.submitting = false
      }
    },
    async loadSummary() {
      try {
        const res = await callFunction('getTipSummary', {})
        if (res) {
          this.summary = {
            totalAmount: res.totalAmount || 0,
            totalCount: res.totalCount || 0,
            recent: res.recent || []
          }
        }
      } catch (e) {
        // 感谢墙加载失败不影响主流程
        console.warn('[tip] 加载感谢墙失败:', e && e.message)
      }
    },
    onMaskTap() {
      // 仅点击遮罩空白处关闭；点击弹窗内部由 @tap.stop 拦截
      this.tipStore.close()
    },
    formatTime(iso) {
      if (!iso) return ''
      const d = new Date(iso)
      const diff = (Date.now() - d.getTime()) / 1000
      if (diff < 60) return '刚刚'
      if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前'
      if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前'
      if (diff < 86400 * 30) return Math.floor(diff / 86400) + ' 天前'
      try { return d.toLocaleDateString('zh-CN') } catch (e) { return '' }
    }
  }
}
</script>

<style scoped>
.tip-mask {
  position: fixed;
  inset: 0;
  background: rgba(20, 18, 15, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24rpx;
  z-index: 999;
}

.tip-modal {
  width: min(92vw, 720rpx);
  max-height: 88vh;
  overflow-y: auto;
  background: #fffdf8;
  border-radius: 28rpx;
  padding: 40rpx 36rpx 36rpx;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.25);
}

.tip-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.tip-title {
  font-size: 38rpx;
  font-weight: 800;
  color: #2D1B0E;
}

.tip-close {
  font-size: 40rpx;
  color: #8B7355;
  padding: 0 8rpx;
}

.tip-sub {
  font-size: 28rpx;
  color: #8B7355;
  margin-bottom: 20rpx;
}

.tip-amounts {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
  margin-bottom: 8rpx;
}

.tip-amount {
  text-align: center;
  padding: 24rpx 0;
  border-radius: 16rpx;
  background: #fff;
  border: 2rpx solid rgba(212, 118, 60, 0.25);
  color: #2D1B0E;
  font-size: 30rpx;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.tip-amount.active {
  background: linear-gradient(135deg, #D4763C, #C4564A);
  color: #fff;
  border-color: transparent;
  box-shadow: 0 6rpx 18rpx rgba(212, 118, 60, 0.35);
}

.tip-custom {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin: 20rpx 0 8rpx;
  padding: 20rpx 24rpx;
  background: #fff;
  border: 2rpx solid rgba(212, 118, 60, 0.25);
  border-radius: 16rpx;
}

.tip-cur {
  font-size: 34rpx;
  font-weight: 700;
  color: #D4763C;
}

.tip-custom-input {
  flex: 1;
  font-size: 34rpx;
  color: #2D1B0E;
}

.tip-err {
  color: #C4564A;
  font-size: 24rpx;
  margin: 8rpx 4rpx 0;
}

.tip-label {
  font-size: 28rpx;
  color: #2D1B0E;
  font-weight: 600;
  margin: 28rpx 0 14rpx;
}

.tip-platforms {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16rpx;
}

.tip-platform {
  text-align: center;
  padding: 18rpx 8rpx;
  border-radius: 14rpx;
  background: #fff;
  border: 2rpx solid rgba(212, 118, 60, 0.25);
  color: #8B7355;
  font-size: 28rpx;
  cursor: pointer;
}

.tip-platform.active {
  background: linear-gradient(135deg, #D4763C, #C4564A);
  color: #fff;
  border-color: transparent;
}

.tip-channel-hint {
  margin-top: 12rpx;
  font-size: 22rpx;
  color: #8B7355;
  line-height: 1.6;
}

.tip-message {
  width: 100%;
  box-sizing: border-box;
  min-height: 110rpx;
  padding: 18rpx 20rpx;
  background: #fff;
  border: 2rpx solid rgba(212, 118, 60, 0.18);
  border-radius: 14rpx;
  font-size: 28rpx;
  color: #2D1B0E;
}

.tip-anon {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-top: 20rpx;
  font-size: 26rpx;
  color: #8B7355;
  cursor: pointer;
}

.tip-check {
  width: 36rpx;
  height: 36rpx;
  border-radius: 8rpx;
  border: 2rpx solid rgba(139, 115, 85, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24rpx;
}

.tip-check.checked {
  background: #D4763C;
  border-color: #D4763C;
}

.tip-actions {
  display: flex;
  gap: 16rpx;
  margin-top: 32rpx;
}

.tip-btn {
  flex: 1;
  text-align: center;
  padding: 24rpx 0;
  border-radius: 100rpx;
  font-size: 30rpx;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.tip-btn.ghost {
  background: #f3ece0;
  color: #8B7355;
}

.tip-btn.primary {
  background: linear-gradient(135deg, #D4763C, #C4564A);
  color: #fff;
  box-shadow: 0 6rpx 18rpx rgba(212, 118, 60, 0.35);
}

.tip-btn.primary.disabled {
  opacity: 0.5;
}

/* 支付步骤 */
.tip-pay-amt {
  text-align: center;
  font-size: 56rpx;
  font-weight: 800;
  color: #2D1B0E;
  margin: 16rpx 0 8rpx;
}

.tip-pay-tip {
  text-align: center;
  font-size: 26rpx;
  color: #8B7355;
  margin-bottom: 24rpx;
}

.tip-qr {
  display: block;
  width: 360rpx;
  height: 360rpx;
  margin: 0 auto;
  border-radius: 16rpx;
  background: #fff;
  border: 2rpx solid rgba(45, 27, 14, 0.08);
}

.tip-pay-note {
  text-align: center;
  font-size: 24rpx;
  color: #B0A091;
  margin: 16rpx 0 28rpx;
}

.tip-back {
  text-align: center;
  font-size: 26rpx;
  color: #8B7355;
  margin-top: 20rpx;
  cursor: pointer;
}

/* 完成步骤 */
.tip-done-icon {
  text-align: center;
  font-size: 96rpx;
  margin: 24rpx 0 8rpx;
}

.tip-done-title {
  text-align: center;
  font-size: 38rpx;
  font-weight: 800;
  color: #2D1B0E;
}

.tip-done-sub {
  text-align: center;
  font-size: 26rpx;
  color: #8B7355;
  margin: 12rpx 0 32rpx;
  line-height: 1.6;
}

.tip-order-no {
  text-align: center;
  font-size: 22rpx;
  color: #B0A091;
  word-break: break-all;
  margin: -16rpx 0 28rpx;
}

/* 感谢墙 */
.tip-wall {
  margin-top: 36rpx;
  border-top: 1rpx solid rgba(45, 27, 14, 0.08);
  padding-top: 24rpx;
}

.tip-wall-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.tip-wall-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #2D1B0E;
}

.tip-wall-stat {
  font-size: 22rpx;
  color: #B0A091;
}

.tip-wall-empty {
  text-align: center;
  font-size: 26rpx;
  color: #B0A091;
  padding: 24rpx 0;
}

.tip-wall-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  max-height: 320rpx;
  overflow-y: auto;
}

.tip-wall-item {
  background: #faf6ee;
  border-radius: 14rpx;
  padding: 16rpx 20rpx;
}

.tip-wall-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.tip-wall-name {
  font-size: 26rpx;
  font-weight: 600;
  color: #2D1B0E;
}

.tip-wall-amt {
  font-size: 26rpx;
  font-weight: 700;
  color: #D4763C;
}

.tip-wall-msg {
  font-size: 24rpx;
  color: #6B5E52;
  margin-top: 6rpx;
  line-height: 1.5;
}

.tip-wall-time {
  font-size: 20rpx;
  color: #B0A091;
  margin-top: 6rpx;
}
</style>
