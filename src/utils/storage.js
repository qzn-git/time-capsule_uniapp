// ============================================================
// storage.js — 数据访问层（异步云接入壳）
//
// 迁移说明（Phase 2）：
//  - 所有「表数据」函数（信笺/用户/草稿）现在都是 async，
//    内部统一走 cloud.js（DEV_USE_MOCK=true 时路由到本地 mockBackend，
//    保证页面不连云端也能跑通）。页面调用点加 await 即可。
//  - 废除 saveLetters(arr)/saveUsers(arr)/saveDrafts(arr) 这类「整列读写」
//    （并发覆盖炸弹），改为单文档 CRUD（createLetter/updateLetter/...）。
//  - 删除 checkAdmin/verifyAdmin/ADMIN_PASSWORD（前端不可信的假鉴权）。
//  - loadUser()/saveUser() 是「当前登录用户」的本地会话对象（单条，非表数据，
//    无并发覆盖风险），保持【同步】，由页面直接读。Phase 4 登录重写后
//    真实资料来自 user store，这里仅作会话兜底。
// ============================================================

import { callFunction, __tcDebug } from './cloud.js'

// 仅当前用户 session 仍用本地存储（其余表数据走云端）
const STORAGE_KEYS = {
  USER: 'time_capsule_user'
}

// ============================================================
// 演示种子数据（mockBackend 与部分管理页仍引用）
// ============================================================
export const MOCK_LETTERS = [
  {
    _id: 'mock_1',
    userId: 'user_demo',
    title: '给三年后的自己',
    content: '现在的你正在为一个叫"时光信笺"的项目熬夜写代码，窗外的星星很亮，电脑屏幕映照着你疲惫却坚定的脸庞。不知道三年后的你是否还在做这件事，是否已经把它变成了一个真实的产品，被很多人使用和喜爱。不管怎样，此刻的你很充实，也很幸福。希望三年后的你，依然保持着这份对生活的热诚，眼里依然有光。',
    deliveryTime: '2029-07-14T08:00:00Z',
    status: 'sealed',
    createdAt: '2026-07-14T08:00:00Z',
    openedAt: null,
    templateId: 'classic',
    isPublic: true,
    replies: []
  },
  {
    _id: 'mock_4',
    userId: 'user_demo',
    title: '结婚十周年快乐',
    content: '亲爱的，今晚在婚礼上你哭得像个孩子，我笑着帮你擦眼泪，心里却也酸酸的。十年后的今天，希望我们还是现在这个样子——吵吵闹闹却又离不开彼此。那时候我们的孩子应该已经上小学了吧，希望我们依然能抽出时间单独旅行，重温恋爱时的美好。',
    recipient: { type: 'lover' },
    deliveryTime: '2036-07-14T20:00:00Z',
    status: 'sealed',
    createdAt: '2026-07-14T20:00:00Z',
    openedAt: null,
    templateId: 'warm',
    isPublic: true,
    replies: []
  },
  {
    _id: 'mock_2',
    userId: 'user_demo',
    title: '写给宝宝的三岁生日',
    content: '亲爱的宝贝，写这封信的时候你刚刚来到这个世界，小小的、暖暖的，躺在我的怀里睡得很香。三年过去了，你现在会跑会跳，会叫妈妈了。妈妈不奢望你以后有多大的出息，只希望你健康、快乐，拥有一个无忧无虑的童年。爸爸妈妈永远爱你。',
    recipient: { nickname: '宝宝' },
    deliveryTime: '2026-07-14T08:00:00Z',
    status: 'delivered',
    createdAt: '2023-07-14T08:00:00Z',
    openedAt: null,
    templateId: 'pink',
    isPublic: true,
    replies: []
  },
  {
    _id: 'mock_5',
    userId: 'user_demo',
    title: '考研前一天晚上',
    content: '明天就要考研了。今晚翻来覆去睡不着，索性起来写封信。这一年来，你放弃了很多娱乐，每天早出晚归，图书馆的座位见证了你的努力。不管结果如何，你已经很棒了。给一年后的自己——加油，你可以的！',
    recipient: { type: 'self' },
    deliveryTime: '2026-07-14T23:30:00Z',
    status: 'delivered',
    createdAt: '2025-12-25T23:30:00Z',
    openedAt: null,
    templateId: 'ocean',
    isPublic: true,
    replies: []
  },
  {
    _id: 'mock_3',
    userId: 'user_demo',
    title: '毕业那天的未说出口的话',
    content: '老王，毕业那天我其实想跟你说很多话，但当时忙乱又感伤，什么都没说出口。四年的大学时光，我们一起逃课、一起熬夜复习、一起追过同一个女孩。那些日子真的很美好。有空聚聚吧，我请客，老地方见。',
    recipient: { nickname: '老王' },
    deliveryTime: '2024-06-28T22:00:00Z',
    status: 'delivered',
    createdAt: '2023-06-28T22:00:00Z',
    openedAt: '2024-06-28T22:15:00Z',
    templateId: 'green',
    isPublic: true,
    isFeatured: true,
    replies: []
  },
  {
    _id: 'mock_6',
    userId: 'user_demo',
    title: '离家前一天写给爸妈',
    content: '爸妈，明天我就要坐火车去深圳了。有些话当面说不出口，就写在这里吧。这些年你们辛苦了，把我养大，供我读书。到了那边我会照顾好自己的，每周都会给家里打电话。你们也要保重身体，不要太辛苦了。',
    recipient: { nickname: '爸妈' },
    deliveryTime: '2024-03-01T01:20:00Z',
    status: 'delivered',
    createdAt: '2023-08-30T01:20:00Z',
    openedAt: '2024-03-01T01:50:00Z',
    templateId: 'vintage',
    isPublic: true,
    isFeatured: true,
    replies: []
  }
]

export const MOCK_USERS = [
  {
    _id: 'user_001',
    account: 'admin',
    password: '123456',
    nickName: '管理员',
    avatarUrl: '👑',
    phone: '13900000000',
    email: 'admin@timecapsule.com',
    isAdmin: true,
    role: 'super_admin',
    status: 'active',
    createdAt: '2025-01-01T00:00:00Z',
    lastLoginAt: '2026-07-23T08:00:00Z',
    lettersCount: 5,
    draftsCount: 0
  },
  {
    _id: 'user_demo',
    account: 'demo',
    password: '12345',
    nickName: 'demo',
    avatarUrl: '👤',
    phone: '13900000012',
    email: 'demo@test.com',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: '2025-01-01T00:00:00Z',
    lastLoginAt: '2026-07-23T08:00:00Z',
    lettersCount: 6,
    draftsCount: 0
  },
  {
    _id: 'user_test1',
    account: 'test1',
    password: '123456',
    nickName: 'test1',
    avatarUrl: '🧪',
    phone: '13900000013',
    email: 'test1@test.com',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: '2025-01-01T00:00:00Z',
    lastLoginAt: '2026-07-23T08:00:00Z',
    lettersCount: 0,
    draftsCount: 0
  },
  {
    _id: 'user_002',
    account: 'traveler',
    password: '123456',
    nickName: '时光旅人',
    avatarUrl: '⭐',
    phone: '13900000001',
    email: 'traveler@test.com',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: '2025-03-15T10:30:00Z',
    lastLoginAt: '2026-07-20T14:22:00Z',
    lettersCount: 12,
    draftsCount: 3
  },
  {
    _id: 'user_003',
    account: 'star',
    password: '123456',
    nickName: '星海漫步',
    avatarUrl: '🌟',
    phone: '13900000002',
    email: 'star@test.com',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: '2025-06-20T09:15:00Z',
    lastLoginAt: '2026-07-22T19:45:00Z',
    lettersCount: 8,
    draftsCount: 1
  },
  {
    _id: 'user_004',
    account: 'collector',
    password: '123456',
    nickName: '回忆收藏家',
    avatarUrl: '💝',
    phone: '13900000003',
    email: 'collector@test.com',
    isAdmin: false,
    role: 'user',
    status: 'disabled',
    createdAt: '2025-04-10T16:00:00Z',
    lastLoginAt: '2026-05-01T10:00:00Z',
    lettersCount: 3,
    draftsCount: 0
  },
  {
    _id: 'user_005',
    account: 'future',
    password: '123456',
    nickName: '未来使者',
    avatarUrl: '🚀',
    phone: '13900000004',
    email: 'future@test.com',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: '2026-01-05T11:20:00Z',
    lastLoginAt: '2026-07-23T07:30:00Z',
    lettersCount: 15,
    draftsCount: 5
  },
  {
    _id: 'user_006',
    account: 'sunshine',
    password: '123456',
    nickName: '暖阳微光',
    avatarUrl: '🌻',
    phone: '13900000005',
    email: 'sunshine@test.com',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: '2026-02-14T08:00:00Z',
    lastLoginAt: '2026-07-21T22:10:00Z',
    lettersCount: 6,
    draftsCount: 2
  },
  {
    _id: 'user_007',
    account: 'dream',
    password: '123456',
    nickName: '梦雨轻尘',
    avatarUrl: '🌸',
    phone: '13900000006',
    email: 'dream@test.com',
    isAdmin: false,
    role: 'user',
    status: 'disabled',
    createdAt: '2025-09-01T13:45:00Z',
    lastLoginAt: '2026-03-10T18:00:00Z',
    lettersCount: 2,
    draftsCount: 0
  },
  {
    _id: 'user_008',
    account: 'moderator',
    password: '123456',
    nickName: '内容审核员',
    avatarUrl: '🛡️',
    phone: '13900000007',
    email: 'moderator@timecapsule.com',
    isAdmin: true,
    role: 'moderator',
    status: 'active',
    createdAt: '2025-07-01T09:00:00Z',
    lastLoginAt: '2026-07-23T06:30:00Z',
    lettersCount: 4,
    draftsCount: 0
  },
  {
    _id: 'user_009',
    account: 'writer',
    password: '123456',
    nickName: '时光记录者',
    avatarUrl: '📝',
    phone: '13900000008',
    email: 'writer@test.com',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: '2026-04-18T15:30:00Z',
    lastLoginAt: '2026-07-19T20:15:00Z',
    lettersCount: 9,
    draftsCount: 4
  },
  {
    _id: 'user_010',
    account: 'ocean',
    password: '123456',
    nickName: '深海听涛',
    avatarUrl: '🌊',
    phone: '13900000009',
    email: 'ocean@test.com',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: '2026-05-20T12:00:00Z',
    lastLoginAt: '2026-07-22T16:45:00Z',
    lettersCount: 7,
    draftsCount: 1
  },
  {
    _id: 'user_011',
    account: 'breeze',
    password: '123456',
    nickName: '清风徐来',
    avatarUrl: '🍃',
    phone: '13900000010',
    email: 'breeze@test.com',
    isAdmin: false,
    role: 'user',
    status: 'active',
    createdAt: '2026-06-01T08:30:00Z',
    lastLoginAt: '2026-07-23T10:00:00Z',
    lettersCount: 11,
    draftsCount: 2
  },
  {
    _id: 'user_012',
    account: 'flower',
    password: '123456',
    nickName: '花落知多少',
    avatarUrl: '🌺',
    phone: '13900000011',
    email: 'flower@test.com',
    isAdmin: false,
    role: 'user',
    status: 'disabled',
    createdAt: '2025-11-11T11:11:00Z',
    lastLoginAt: '2026-02-14T14:14:00Z',
    lettersCount: 1,
    draftsCount: 1
  }
]

const ROLE_LABELS = {
  super_admin: '超级管理员',
  admin: '管理员',
  moderator: '内容审核员',
  user: '普通用户'
}

export const ROLE_OPTIONS = [
  { value: 'super_admin', label: '超级管理员' },
  { value: 'admin', label: '管理员' },
  { value: 'moderator', label: '内容审核员' },
  { value: 'user', label: '普通用户' }
]

export function getRoleLabel(role) {
  return ROLE_LABELS[role] || '未知'
}

// ============================================================
// 当前用户 session（本地，同步，保留签名）
// ============================================================
export function loadUser() {
  try {
    const data = uni.getStorageSync(STORAGE_KEYS.USER)
    if (!data) {
      const defaultUser = {
        _id: 'user_' + Date.now(),
        nickName: '',
        avatarUrl: '',
        hasLogin: false,
        isAdmin: false,
        role: 'user',
        phone: '',
        email: ''
      }
      saveUser(defaultUser)
      return defaultUser
    }
    const user = JSON.parse(data)
    if (typeof user.isAdmin !== 'boolean') {
      user.isAdmin = user.role === 'super_admin' || user.role === 'admin'
    }
    if (typeof user.hasLogin !== 'boolean') user.hasLogin = false
    if (!user.phone) user.phone = ''
    if (!user.email) user.email = ''
    if (!user._id) {
      user._id = 'user_' + Date.now()
      saveUser(user)
    }
    if (!user.role) {
      user.role = user.isAdmin ? 'admin' : 'user'
    }
    return user
  } catch (e) {
    console.error('loadUser error:', e)
    return {
      _id: 'user_' + Date.now(),
      nickName: '',
      avatarUrl: '',
      hasLogin: false,
      isAdmin: false,
      role: 'user',
      phone: '',
      email: ''
    }
  }
}

export function saveUser(user) {
  try {
    const data = {
      ...user,
      isAdmin: user.role === 'super_admin' || user.role === 'admin',
      phone: user.phone || '',
      email: user.email || ''
    }
    uni.setStorageSync(STORAGE_KEYS.USER, JSON.stringify(data))
  } catch (e) {
    console.error('saveUser error:', e)
  }
}

// 取当前 session 的 uid（用于草稿/写信的归属）。未登录返回 'guest'。
function currentUid() {
  try {
    const u = loadUser()
    return u && u._id ? u._id : 'guest'
  } catch (e) {
    return 'guest'
  }
}

// ============================================================
// 信笺（异步，走 cloud）
// ============================================================
export async function loadLetters() {
  const res = await callFunction('listAllLetters', {})
  return res.letters || []
}

export async function getCurrentUserLetters(userId) {
  const all = await loadLetters()
  return all.filter(letter => letter.userId === userId)
}

// 单文档写：替代 saveLetters(arr) 整列写法
export async function createLetter(letter) {
  const uid = letter && letter.userId ? letter.userId : currentUid()
  const res = await callFunction('createLetter', { uid, letter })
  return res.letter
}

export async function updateLetter(letterId, letterOrPatch) {
  const uid = currentUid()
  const res = await callFunction('updateLetter', { uid, letterId, patch: letterOrPatch || {} })
  return res.letter
}

export async function deleteLetter(letterId) {
  const uid = currentUid()
  await callFunction('deleteLetter', { uid, letterId })
}

export async function setFeatured(letterId, value) {
  await callFunction('adminToggleFeatured', { letterId, featured: !!value })
}

export async function openLetter(letterId) {
  const uid = currentUid()
  const res = await callFunction('openLetter', { uid, letterId })
  return res.letter
}

// ============================================================
// 用户表（异步，走 cloud；管理操作需云端校验 role）
// ============================================================
export async function loadUsers() {
  try {
    const res = await callFunction('adminListUsers', { page: 1, pageSize: 9999 })
    console.log('[loadUsers] response:', JSON.stringify(res))
    return res.users || []
  } catch (e) {
    console.error('[loadUsers] error:', e.message, e.code)
    // 鉴权失败（401/403）：通常是匿名 session 或登录过期，前端 checkPermission 会统一跳登录，
    // 这里只记录，不再静默返回空数组误导「无用户」。
    if (e && (e.code === 401 || e.code === 403)) {
      console.warn('[loadUsers] 管理员鉴权失败，请重新登录管理员账号')
    } else {
      // 其他异常自动拉一次完整调试快照（client + server 双端 uid），控制台输出能直接定位
      try { const r = await __tcDebug(); console.warn('[loadUsers] debug snapshot:', r) } catch (_) {}
    }
    return []
  }
}

export async function getUserById(userId) {
  const users = await loadUsers()
  return users.find(u => u._id === userId) || null
}

// 管理员新建用户（替代旧的 addUser 整列写）
export async function addUser(userData) {
  const res = await callFunction('adminCreateUser', { user: userData })
  return res.user
}

// 管理员更新用户（替代旧的 updateUser）
export async function updateUser(userId, userData) {
  const res = await callFunction('adminUpdateUser', { userId, patch: userData })
  return res.user
}

// 管理员删除用户（替代旧的 deleteUser）
export async function deleteUser(userId) {
  await callFunction('adminDeleteUser', { userId })
}

// 批量禁用/启用（替代旧的 batchUpdateStatus）
export async function batchUpdateStatus(userIds, status) {
  const res = await callFunction('adminBatchStatus', { userIds, status })
  return res.count
}

// ============================================================
// 草稿（异步，走 cloud；uid 取当前 session）
// ============================================================
export async function loadDrafts() {
  const res = await callFunction('listDrafts', { uid: currentUid() })
  return res.drafts || []
}

export async function addDraft(draftData) {
  const res = await callFunction('saveDraft', { uid: currentUid(), draft: draftData })
  return res.draft
}

export async function updateDraft(draftData) {
  const res = await callFunction('saveDraft', { uid: currentUid(), draft: draftData })
  return res.draft
}

export async function deleteDraft(draftId) {
  await callFunction('deleteDraft', { uid: currentUid(), draftId })
}

export async function getDraftById(draftId) {
  const drafts = await loadDrafts()
  return drafts.find(d => d._id === draftId) || null
}
