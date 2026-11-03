export function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hour = d.getHours()
  const minute = d.getMinutes().toString().padStart(2, '0')
  return year + '年' + month + '月' + day + '日 ' + hour + ':' + minute
}

export function formatDateShort(date) {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = d.getMonth() + 1
  const day = d.getDate()
  return year + '年' + month + '月' + day + '日'
}

export function formatDateCompact(date) {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = d.getMonth() + 1
  const day = d.getDate()
  return year + '.' + month + '.' + day
}

export function getCountdown(targetDate) {
  if (!targetDate) return ''
  const now = new Date()
  const target = new Date(targetDate)
  const diff = target - now
  if (diff <= 0) return '已到送达时间'
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  if (days > 365) {
    const years = Math.floor(days / 365)
    const remainDays = days % 365
    return '还有 ' + years + ' 年 ' + remainDays + ' 天'
  }
  if (days > 30) {
    const months = Math.floor(days / 30)
    const remainDays = days % 30
    return '还有 ' + months + ' 个月 ' + remainDays + ' 天'
  }
  if (days > 0) {
    return '还有 ' + days + ' 天 ' + hours + ' 小时'
  }
  return '还有 ' + hours + ' 小时'
}

export function generateId() {
  return 'letter_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
}

export function getStatusText(status) {
  const map = {
    sealed: '投递中',
    delivered: '已送达'
  }
  return map[status] || status
}

export function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate()
}