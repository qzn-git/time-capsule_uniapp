// ============================================================
// seed.js — 演示/初始种子数据（migrateMock 导入用）
//
// 与 src/utils/storage.js 的 MOCK_USERS / MOCK_LETTERS 同源。
// 密码在此为明文，migrateMock 导入时会用 bcrypt 哈希（绝不写明文到库）。
//
// 默认账号（导入后可用）：
//   admin / 123456  （超级管理员）
//   demo  / 12345   （普通用户）
// ============================================================


const USERS = [
  {
    "_id": "user_001",
    "account": "admin",
    "password": "123456",
    "nickName": "管理员",
    "avatarUrl": "👑",
    "phone": "13900000000",
    "email": "admin@timecapsule.com",
    "role": "super_admin",
    "status": "active",
    "createdAt": "2025-01-01T00:00:00Z",
    "lastLoginAt": "2026-07-23T08:00:00Z",
    "lettersCount": 5,
    "draftsCount": 0,
    "passwordHash": "$2b$10$HjtnYCByMwHP8zgHqc91FuXWk7p1Cv6ZqmSVlC0C6VEfwNVZVEati"
  },
  {
    "_id": "user_demo",
    "account": "demo",
    "password": "12345",
    "nickName": "demo",
    "avatarUrl": "👤",
    "phone": "13900000012",
    "email": "demo@test.com",
    "role": "user",
    "status": "active",
    "createdAt": "2025-01-01T00:00:00Z",
    "lastLoginAt": "2026-07-23T08:00:00Z",
    "lettersCount": 6,
    "draftsCount": 0,
    "passwordHash": "$2b$10$VYXllhqPHK6z8L/nB.ohce8bPyI7f1gPRccojOar161enJVuivhLK"
  },
  {
    "_id": "user_test1",
    "account": "test1",
    "password": "123456",
    "nickName": "test1",
    "avatarUrl": "🧪",
    "phone": "13900000013",
    "email": "test1@test.com",
    "role": "user",
    "status": "active",
    "createdAt": "2025-01-01T00:00:00Z",
    "lastLoginAt": "2026-07-23T08:00:00Z",
    "lettersCount": 0,
    "draftsCount": 0,
    "passwordHash": "$2b$10$PPOIeu.8h74TCIC09Qmj.O0p.7ngbSSRHPkM1d77VTLzlaZIBY04C"
  },
  {
    "_id": "user_002",
    "account": "traveler",
    "password": "123456",
    "nickName": "时光旅人",
    "avatarUrl": "⭐",
    "phone": "13900000001",
    "email": "traveler@test.com",
    "role": "user",
    "status": "active",
    "createdAt": "2025-03-15T10:30:00Z",
    "lastLoginAt": "2026-07-20T14:22:00Z",
    "lettersCount": 12,
    "draftsCount": 3,
    "passwordHash": "$2b$10$oW4KU.t.coAhdG/mxfCIhOSOWOgFa6JSJ43xzm0QM4YoHB8nj7uS6"
  },
  {
    "_id": "user_003",
    "account": "star",
    "password": "123456",
    "nickName": "星海漫步",
    "avatarUrl": "🌟",
    "phone": "13900000002",
    "email": "star@test.com",
    "role": "user",
    "status": "active",
    "createdAt": "2025-06-20T09:15:00Z",
    "lastLoginAt": "2026-07-22T19:45:00Z",
    "lettersCount": 8,
    "draftsCount": 1,
    "passwordHash": "$2b$10$Oi5mhzR/euWczZG/LPK7wu4Bez7D78xr9okB5MsJOeR.VmrFjoj7."
  },
  {
    "_id": "user_004",
    "account": "collector",
    "password": "123456",
    "nickName": "回忆收藏家",
    "avatarUrl": "💝",
    "phone": "13900000003",
    "email": "collector@test.com",
    "role": "user",
    "status": "disabled",
    "createdAt": "2025-04-10T16:00:00Z",
    "lastLoginAt": "2026-05-01T10:00:00Z",
    "lettersCount": 3,
    "draftsCount": 0,
    "passwordHash": "$2b$10$r6ftmQovzWLR0XQjlO0oQ.CXV7bXm4OLjigxlOWI0ve.uuVfxwyxy"
  },
  {
    "_id": "user_005",
    "account": "future",
    "password": "123456",
    "nickName": "未来使者",
    "avatarUrl": "🚀",
    "phone": "13900000004",
    "email": "future@test.com",
    "role": "user",
    "status": "active",
    "createdAt": "2026-01-05T11:20:00Z",
    "lastLoginAt": "2026-07-23T07:30:00Z",
    "lettersCount": 15,
    "draftsCount": 5,
    "passwordHash": "$2b$10$oY.EEJQJxSDTdOheJQroluCQZ7WfMgwnwIU.96OB.8YLR82az7ZGO"
  },
  {
    "_id": "user_006",
    "account": "sunshine",
    "password": "123456",
    "nickName": "暖阳微光",
    "avatarUrl": "🌻",
    "phone": "13900000005",
    "email": "sunshine@test.com",
    "role": "user",
    "status": "active",
    "createdAt": "2026-02-14T08:00:00Z",
    "lastLoginAt": "2026-07-21T22:10:00Z",
    "lettersCount": 6,
    "draftsCount": 2,
    "passwordHash": "$2b$10$azPkn.Jjxglt8mlfF3wqX.t9dZGkRuZ1cAiQejnTpmnSQdKnXW.rK"
  },
  {
    "_id": "user_007",
    "account": "dream",
    "password": "123456",
    "nickName": "梦雨轻尘",
    "avatarUrl": "🌸",
    "phone": "13900000006",
    "email": "dream@test.com",
    "role": "user",
    "status": "disabled",
    "createdAt": "2025-09-01T13:45:00Z",
    "lastLoginAt": "2026-03-10T18:00:00Z",
    "lettersCount": 2,
    "draftsCount": 0,
    "passwordHash": "$2b$10$gY0ZaThJC1hIfMzzW5dKZ.TY.4.PlzY1WD2APS1MQt3u8XeHTDN16"
  },
  {
    "_id": "user_008",
    "account": "moderator",
    "password": "123456",
    "nickName": "内容审核员",
    "avatarUrl": "🛡️",
    "phone": "13900000007",
    "email": "moderator@timecapsule.com",
    "role": "moderator",
    "status": "active",
    "createdAt": "2025-07-01T09:00:00Z",
    "lastLoginAt": "2026-07-23T06:30:00Z",
    "lettersCount": 4,
    "draftsCount": 0,
    "passwordHash": "$2b$10$YOaHjFkVIhclBwiQeZomXOdZLdlapyDUESaBy2LjETGzLvvUmWh3."
  },
  {
    "_id": "user_009",
    "account": "writer",
    "password": "123456",
    "nickName": "时光记录者",
    "avatarUrl": "📝",
    "phone": "13900000008",
    "email": "writer@test.com",
    "role": "user",
    "status": "active",
    "createdAt": "2026-04-18T15:30:00Z",
    "lastLoginAt": "2026-07-19T20:15:00Z",
    "lettersCount": 9,
    "draftsCount": 4,
    "passwordHash": "$2b$10$XQc.pr3vCEA4d9NRmNVffeGgt.u9FDao6WQMcG3SU9KivbL0TRt.W"
  },
  {
    "_id": "user_010",
    "account": "ocean",
    "password": "123456",
    "nickName": "深海听涛",
    "avatarUrl": "🌊",
    "phone": "13900000009",
    "email": "ocean@test.com",
    "role": "user",
    "status": "active",
    "createdAt": "2026-05-20T12:00:00Z",
    "lastLoginAt": "2026-07-22T16:45:00Z",
    "lettersCount": 7,
    "draftsCount": 1,
    "passwordHash": "$2b$10$CijDZgpcCJodgZdtrpl7D.X.LbwC0EevVV0O/a2/6pJAqmgVrdj1S"
  },
  {
    "_id": "user_011",
    "account": "breeze",
    "password": "123456",
    "nickName": "清风徐来",
    "avatarUrl": "🍃",
    "phone": "13900000010",
    "email": "breeze@test.com",
    "role": "user",
    "status": "active",
    "createdAt": "2026-06-01T08:30:00Z",
    "lastLoginAt": "2026-07-23T10:00:00Z",
    "lettersCount": 11,
    "draftsCount": 2,
    "passwordHash": "$2b$10$B9iVnsRRMYwqHX7vG3roMOc50awUZyvm3.hmhCwg1meICw291opta"
  },
  {
    "_id": "user_012",
    "account": "flower",
    "password": "123456",
    "nickName": "花落知多少",
    "avatarUrl": "🌺",
    "phone": "13900000011",
    "email": "flower@test.com",
    "role": "user",
    "status": "disabled",
    "createdAt": "2025-11-11T11:11:00Z",
    "lastLoginAt": "2026-02-14T14:14:00Z",
    "lettersCount": 1,
    "draftsCount": 1,
    "passwordHash": "$2b$10$9tVK7RhFKAX4neUlAB68JOddG1CT.o75W3NC292EdgLVifQkNf0hO"
  }
]

const LETTERS = [
  {
    "_id": "mock_1",
    "userId": "user_demo",
    "title": "给三年后的自己",
    "content": "现在的你正在为一个叫\"时光信笺\"的项目熬夜写代码，窗外的星星很亮，电脑屏幕映照着你疲惫却坚定的脸庞。不知道三年后的你是否还在做这件事，是否已经把它变成了一个真实的产品，被很多人使用和喜爱。不管怎样，此刻的你很充实，也很幸福。希望三年后的你，依然保持着这份对生活的热诚，眼里依然有光。",
    "deliveryTime": "2029-07-14T08:00:00Z",
    "status": "sealed",
    "createdAt": "2026-07-14T08:00:00Z",
    "openedAt": null,
    "templateId": "classic",
    "isPublic": true,
    "replies": []
  },
  {
    "_id": "mock_4",
    "userId": "user_demo",
    "title": "结婚十周年快乐",
    "content": "亲爱的，今晚在婚礼上你哭得像个孩子，我笑着帮你擦眼泪，心里却也酸酸的。十年后的今天，希望我们还是现在这个样子——吵吵闹闹却又离不开彼此。那时候我们的孩子应该已经上小学了吧，希望我们依然能抽出时间单独旅行，重温恋爱时的美好。",
    "recipient": {
      "type": "lover"
    },
    "deliveryTime": "2036-07-14T20:00:00Z",
    "status": "sealed",
    "createdAt": "2026-07-14T20:00:00Z",
    "openedAt": null,
    "templateId": "warm",
    "isPublic": true,
    "replies": []
  },
  {
    "_id": "mock_2",
    "userId": "user_demo",
    "title": "写给宝宝的三岁生日",
    "content": "亲爱的宝贝，写这封信的时候你刚刚来到这个世界，小小的、暖暖的，躺在我的怀里睡得很香。三年过去了，你现在会跑会跳，会叫妈妈了。妈妈不奢望你以后有多大的出息，只希望你健康、快乐，拥有一个无忧无虑的童年。爸爸妈妈永远爱你。",
    "recipient": {
      "nickname": "宝宝"
    },
    "deliveryTime": "2026-07-14T08:00:00Z",
    "status": "delivered",
    "createdAt": "2023-07-14T08:00:00Z",
    "openedAt": null,
    "templateId": "pink",
    "isPublic": true,
    "replies": []
  },
  {
    "_id": "mock_5",
    "userId": "user_demo",
    "title": "考研前一天晚上",
    "content": "明天就要考研了。今晚翻来覆去睡不着，索性起来写封信。这一年来，你放弃了很多娱乐，每天早出晚归，图书馆的座位见证了你的努力。不管结果如何，你已经很棒了。给一年后的自己——加油，你可以的！",
    "recipient": {
      "type": "self"
    },
    "deliveryTime": "2026-07-14T23:30:00Z",
    "status": "delivered",
    "createdAt": "2025-12-25T23:30:00Z",
    "openedAt": null,
    "templateId": "ocean",
    "isPublic": true,
    "replies": []
  },
  {
    "_id": "mock_3",
    "userId": "user_demo",
    "title": "毕业那天的未说出口的话",
    "content": "老王，毕业那天我其实想跟你说很多话，但当时忙乱又感伤，什么都没说出口。四年的大学时光，我们一起逃课、一起熬夜复习、一起追过同一个女孩。那些日子真的很美好。有空聚聚吧，我请客，老地方见。",
    "recipient": {
      "nickname": "老王"
    },
    "deliveryTime": "2024-06-28T22:00:00Z",
    "status": "delivered",
    "createdAt": "2023-06-28T22:00:00Z",
    "openedAt": "2024-06-28T22:15:00Z",
    "templateId": "green",
    "isPublic": true,
    "isFeatured": true,
    "replies": []
  },
  {
    "_id": "mock_6",
    "userId": "user_demo",
    "title": "离家前一天写给爸妈",
    "content": "爸妈，明天我就要坐火车去深圳了。有些话当面说不出口，就写在这里吧。这些年你们辛苦了，把我养大，供我读书。到了那边我会照顾好自己的，每周都会给家里打电话。你们也要保重身体，不要太辛苦了。",
    "recipient": {
      "nickname": "爸妈"
    },
    "deliveryTime": "2024-03-01T01:20:00Z",
    "status": "delivered",
    "createdAt": "2023-08-30T01:20:00Z",
    "openedAt": "2024-03-01T01:50:00Z",
    "templateId": "vintage",
    "isPublic": true,
    "isFeatured": true,
    "replies": []
  }
]

module.exports = { USERS, LETTERS }
