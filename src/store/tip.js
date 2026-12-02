// ============================================================
// store/tip.js — 打赏弹窗全局状态
//
// 单一数据源：任何页面/组件想弹出打赏框，只需调用 tipStore.open(opts)，
// 由挂载在 PcFooter（PC 全站）或各页面内的 <TipModal /> 统一渲染。
// 这样避免在每个入口重复挂载弹窗组件。
// ============================================================
import { defineStore } from 'pinia'

export const useTipStore = defineStore('tip', {
  state: () => ({
    visible: false,
    // 关联信笺（在公开信笺页可为某封信打赏；留空表示支持整个项目）
    letterId: '',
    letterTitle: '',
    // 支付宝网页支付同步回跳带回的商户订单号：弹窗打开后自动查询真实支付结果
    pendingOutTradeNo: ''
  }),
  actions: {
    open(opts = {}) {
      this.letterId = opts.letterId || ''
      this.letterTitle = opts.letterTitle || ''
      if (opts.outTradeNo) this.pendingOutTradeNo = opts.outTradeNo
      this.visible = true
    },
    close() {
      this.visible = false
      this.pendingOutTradeNo = ''
    }
  }
})
