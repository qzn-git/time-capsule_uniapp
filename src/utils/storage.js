const STORAGE_KEYS = {
  LETTERS: 'time_capsule_letters',
  USER: 'time_capsule_user',
  DRAFTS: 'time_capsule_drafts',
  USERS: 'time_capsule_users'
}

export const MOCK_LETTERS = [
  {
    _id: 'mock_1',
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

export function loadLetters() {
  try {
    const data = uni.getStorageSync(STORAGE_KEYS.LETTERS)
    let letters
    if (!data) {
      letters = JSON.parse(JSON.stringify(MOCK_LETTERS))
      saveLetters(letters)
    } else {
      letters = JSON.parse(data)
      // 同步演示数据：移除旧的 mock 信笺，重新添加最新的，同时保留用户修改的属性
      const userLetters = letters.filter(l => l._id && !l._id.startsWith('mock_'))
      const freshMock = JSON.parse(JSON.stringify(MOCK_LETTERS))
      // 将已保存 mock 信笺的用户修改属性合并到新鲜 mock 副本中
      const oldMockMap = {}
      letters.filter(l => l._id && l._id.startsWith('mock_')).forEach(l => {
        oldMockMap[l._id] = { isPublic: l.isPublic, isFeatured: l.isFeatured, status: l.status, openedAt: l.openedAt }
      })
      freshMock.forEach(l => {
        if (oldMockMap[l._id]) {
          Object.assign(l, oldMockMap[l._id])
        }
      })
      letters = userLetters.concat(freshMock)
      // 强制规则：精选信笺一定是公开的（仅对 mock 数据确保完整性，用户信笺由管理员页面控制）
      freshMock.forEach(l => {
        if (l.isFeatured === true) {
          l.isPublic = true
        }
      })
      saveLetters(letters)
    }
    const now = new Date()
    let updated = false
    letters.forEach(letter => {
      if (letter.status === 'opened') {
        letter.status = 'delivered'
        updated = true
      }
      if (letter.status === 'sealed' && new Date(letter.deliveryTime) <= now) {
        letter.status = 'delivered'
        updated = true
      }
    })
    if (updated) {
      saveLetters(letters)
    }
    return letters
  } catch (e) {
    console.error('loadLetters error:', e)
    return []
  }
}

export function saveLetters(letters) {
  try {
    uni.setStorageSync(STORAGE_KEYS.LETTERS, JSON.stringify(letters))
  } catch (e) {
    console.error('saveLetters error:', e)
  }
}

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
        phone: '',
        email: ''
      }
      saveUser(defaultUser)
      return defaultUser
    }
    const user = JSON.parse(data)
    if (typeof user.isAdmin !== 'boolean') {
      user.isAdmin = false
    }
    if (!user.phone) user.phone = ''
    if (!user.email) user.email = ''
    if (!user._id) {
      user._id = 'user_' + Date.now()
      saveUser(user)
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
      phone: '',
      email: ''
    }
  }
}

export function saveUser(user) {
  try {
    const data = {
      ...user,
      isAdmin: typeof user.isAdmin === 'boolean' ? user.isAdmin : false,
      phone: user.phone || '',
      email: user.email || ''
    }
    uni.setStorageSync(STORAGE_KEYS.USER, JSON.stringify(data))
  } catch (e) {
    console.error('saveUser error:', e)
  }
}

export function checkAdmin(account) {
  if (!account) return false
  const adminAccounts = ['admin', 'admin@timecapsule.com', '13900000000']
  return adminAccounts.includes(account.trim())
}

export function verifyAdmin(account, password) {
  if (!checkAdmin(account)) return false
  return password === '12345'
}



// ========== 草稿相关 ==========

export function loadDrafts() {
  try {
    const data = uni.getStorageSync(STORAGE_KEYS.DRAFTS)
    if (!data) {
      return []
    }
    return JSON.parse(data)
  } catch (e) {
    console.error('loadDrafts error:', e)
    return []
  }
}

export function saveDrafts(drafts) {
  try {
    uni.setStorageSync(STORAGE_KEYS.DRAFTS, JSON.stringify(drafts))
  } catch (e) {
    console.error('saveDrafts error:', e)
  }
}

export function addDraft(draftData) {
  const drafts = loadDrafts()
  const draft = {
    _id: draftData._id || ('draft_' + Date.now()),
    title: draftData.title || '',
    content: draftData.content || '',
    recipient: draftData.recipient || null,
    templateId: draftData.templateId || 'classic',
    lineStyle: draftData.lineStyle || 'none',
    deliveryTime: draftData.deliveryTime || '',
    deliveryYear: draftData.deliveryYear || 0,
    deliveryMonth: draftData.deliveryMonth || 0,
    deliveryDay: draftData.deliveryDay || 0,
    deliveryHour: draftData.deliveryHour || 0,
    deliveryMinute: draftData.deliveryMinute || 0,
    isPublic: draftData.isPublic || false,
    location: draftData.location || '',
    savedAt: new Date().toISOString()
  }
  drafts.unshift(draft)
  saveDrafts(drafts)
  return draft
}

export function updateDraft(draftData) {
  const drafts = loadDrafts()
  const index = drafts.findIndex(d => d._id === draftData._id)
  if (index !== -1) {
    drafts[index] = {
      ...drafts[index],
      ...draftData,
      savedAt: new Date().toISOString()
    }
    saveDrafts(drafts)
    return drafts[index]
  }
  return null
}

export function deleteDraft(draftId) {
  const drafts = loadDrafts()
  const filtered = drafts.filter(d => d._id !== draftId)
  saveDrafts(filtered)
}

export function getDraftById(draftId) {
  const drafts = loadDrafts()
  return drafts.find(d => d._id === draftId) || null
}

export const ADMIN_PASSWORD = '12345'

// ========== 用户管理相关 ==========

export const MOCK_USERS = [
  {
    _id: 'user_001',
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
    _id: 'user_002',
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

export function loadUsers() {
  try {
    const data = uni.getStorageSync(STORAGE_KEYS.USERS)
    if (!data) {
      const fresh = JSON.parse(JSON.stringify(MOCK_USERS))
      saveUsers(fresh)
      return fresh
    }
    const users = JSON.parse(data)
    // 同步 mock 数据（只合并已有 mock 用户的修改）
    const userMap = {}
    users.forEach(u => { userMap[u._id] = u })
    const mockIds = new Set(MOCK_USERS.map(u => u._id))
    const synced = JSON.parse(JSON.stringify(MOCK_USERS))
    synced.forEach(u => {
      if (userMap[u._id]) {
        Object.assign(u, userMap[u._id], { _id: u._id })
      }
    })
    // 保留注册用户（不在 mock 中的用户）
    users.forEach(u => {
      if (!mockIds.has(u._id)) {
        synced.push(u)
      }
    })
    saveUsers(synced)
    return synced
  } catch (e) {
    console.error('loadUsers error:', e)
    return []
  }
}

export function saveUsers(users) {
  try {
    uni.setStorageSync(STORAGE_KEYS.USERS, JSON.stringify(users))
  } catch (e) {
    console.error('saveUsers error:', e)
  }
}

export function addUser(userData) {
  const users = loadUsers()
  const newUser = {
    _id: 'user_' + Date.now(),
    nickName: userData.nickName || '',
    avatarUrl: userData.avatarUrl || '👤',
    phone: userData.phone || '',
    email: userData.email || '',
    isAdmin: userData.isAdmin || false,
    role: userData.role || 'user',
    status: userData.status || 'active',
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
    lettersCount: 0,
    draftsCount: 0
  }
  users.unshift(newUser)
  saveUsers(users)
  return newUser
}

export function updateUser(userId, userData) {
  const users = loadUsers()
  const index = users.findIndex(u => u._id === userId)
  if (index === -1) return null
  const allowed = ['nickName', 'avatarUrl', 'phone', 'email', 'isAdmin', 'role', 'status']
  allowed.forEach(key => {
    if (key in userData) {
      users[index][key] = userData[key]
    }
  })
  users[index].isAdmin = users[index].role === 'super_admin' || users[index].role === 'admin'
  saveUsers(users)
  return users[index]
}

export function deleteUser(userId) {
  const users = loadUsers()
  const filtered = users.filter(u => u._id !== userId)
  saveUsers(filtered)
  return true
}

export function batchUpdateStatus(userIds, status) {
  const users = loadUsers()
  const idSet = new Set(userIds)
  let count = 0
  users.forEach(u => {
    if (idSet.has(u._id) && u.role !== 'super_admin') {
      u.status = status
      count++
    }
  })
  saveUsers(users)
  return count
}

export function getUserById(userId) {
  const users = loadUsers()
  return users.find(u => u._id === userId) || null
}
