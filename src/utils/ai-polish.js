const STYLES = {
  warm: {
    name: '温暖治愈',
    desc: '阳光般温暖，字里行间都是温柔',
    icon: '☀️',
    wordMap: {
      '很好': '特别棒',
      '开心': '满心欢喜',
      '高兴': '由衷地感到开心',
      '难过': '心里有些难过',
      '伤心': '忍不住红了眼眶',
      '想你': '时常会想起你',
      '加油': '无论怎样，都要好好照顾自己',
      '对不起': '有些话一直没来得及说',
      '谢谢': '真心感谢',
      '希望': '由衷地希望',
      '喜欢': '打心底里喜欢',
      '快乐': '那些闪闪发光的快乐',
      '幸福': '那种踏实的幸福感',
      '重要': '生命中不可或缺的',
      '永远': '不论时光如何流转',
      '记得': '请你一定记得',
      '以后': '在未来的日子里',
      '努力': '拼尽全力去',
      '勇敢': '带着勇气',
      '长大': '慢慢长大',
      '想念': '深深地想念着',
      '陪伴': '一直陪在身边',
      '温暖': '那种从心底涌上来的温暖',
      '珍惜': '用心去珍惜',
      '遗憾': '那些来不及说出口的遗憾',
      '感谢': '满心感激',
      '美好': '闪闪发光的美好'
    },
    openings: [
      { keywords: ['爸', '妈', '父', '母', '孩子', '宝贝'], text: '提笔写下这封信的时候，心里有千言万语，却不知该从何说起。\n\n' },
      { keywords: ['毕业', '同学', '室友', '朋友', '兄弟'], text: '好久不见。有些话当面总说不出口，所以写了这封信。\n\n' },
      { keywords: ['自己', '未来', '一年后', '三年后', '十年后'], text: '嘿，收到这封信的你，还好吗？\n\n' },
      { keywords: ['爱', '亲爱的', '老婆', '老公', '结婚'], text: '亲爱的，有些话想慢慢对你说。\n\n' },
      { keywords: ['生日', '新年', '节日', '周年'], text: '在这个特别的日子里，想对你说几句心里话。\n\n' },
      { keywords: ['加油', '考研', '工作', '考试', '面试'], text: '不知道你现在正在做什么，但我想对你说——\n\n' }
    ],
    defaultOpening: '写这封信的时候，脑海里浮现出很多画面。\n\n',
    closings: [
      '无论未来怎样，这些话都是此刻最真心的。',
      '有些话，只有写下来，才不会忘记。',
      '希望读到这封信的你，一切都好。',
      '这些文字，是此刻的我，能给的最真诚的礼物。',
      '愿你一切安好，被这个世界温柔以待。'
    ]
  },
  literary: {
    name: '文艺清新',
    desc: '像一首诗，字里行间都是故事',
    icon: '📖',
    wordMap: {
      '很好': '甚好',
      '开心': '喜上眉梢',
      '高兴': '心花怒放',
      '难过': '愁绪万千',
      '伤心': '潸然泪下',
      '想你': '思念如潮水',
      '加油': '愿你乘风破浪',
      '对不起': '万般歉意涌上心头',
      '谢谢': '感激涕零',
      '希望': '愿',
      '喜欢': '心生欢喜',
      '快乐': '欢愉',
      '幸福': '岁月静好',
      '重要': '不可或缺',
      '永远': '至死不渝',
      '记得': '勿忘',
      '以后': '往后余生',
      '努力': '全力以赴',
      '勇敢': '披荆斩棘',
      '长大': '褪去青涩',
      '想念': '朝思暮想',
      '陪伴': '不离不弃',
      '温暖': '暖意融融',
      '珍惜': '视若珍宝',
      '遗憾': '怅然若失',
      '感谢': '感激不尽',
      '美好': '繁花似锦'
    },
    openings: [
      { keywords: ['爸', '妈', '父', '母', '孩子', '宝贝'], text: '见字如面。\n\n提笔之际，千言万语涌上心头，竟不知从何说起。\n\n' },
      { keywords: ['毕业', '同学', '室友', '朋友', '兄弟'], text: '久未晤面，甚念。\n\n有些话，总说不出口，便寄于纸笔之间。\n\n' },
      { keywords: ['自己', '未来', '一年后', '三年后', '十年后'], text: '致未来的自己：\n\n时光荏苒，岁月如梭。你可还记得此刻的心情？\n\n' },
      { keywords: ['爱', '亲爱的', '老婆', '老公', '结婚'], text: '亲爱的：\n\n山有木兮木有枝，心悦君兮君不知。\n\n' },
      { keywords: ['生日', '新年', '节日', '周年'], text: '值此佳节，谨以寸笺，聊表心意。\n\n' },
      { keywords: ['加油', '考研', '工作', '考试', '面试'], text: '路漫漫其修远兮，吾将上下而求索。\n\n' }
    ],
    defaultOpening: '岁月静好，提笔落字。\n\n有些心情，唯有文字方能承载。\n\n',
    closings: [
      '纸短情长，不尽欲言。',
      '愿岁月温柔以待，愿你我皆得所愿。',
      '山水一程，三生有幸。',
      '愿你历尽千帆，归来仍是少年。',
      '人生海海，祝你有帆有岸。'
    ]
  },
  deep: {
    name: '深情款款',
    desc: '浓情蜜意，每一句都是心里话',
    icon: '💕',
    wordMap: {
      '很好': '好得让人想流泪',
      '开心': '心里开出了花',
      '高兴': '比什么都开心',
      '难过': '心如刀绞',
      '伤心': '痛彻心扉',
      '想你': '想你想到发疯',
      '加油': '我会永远在你身边',
      '对不起': '千错万错都是我的错',
      '谢谢': '谢谢你出现在我的生命里',
      '希望': '我最大的心愿就是',
      '喜欢': '深深地喜欢着',
      '快乐': '全世界最快乐的事',
      '幸福': '无与伦比的幸福',
      '重要': '比我生命还重要',
      '永远': '生生世世',
      '记得': '永远都不会忘记',
      '以后': '往后的每一个日子',
      '努力': '拼了命地',
      '勇敢': '不顾一切地',
      '长大': '一起变老',
      '想念': '疯狂地想念',
      '陪伴': '陪你到世界的尽头',
      '温暖': '融化冰雪的温暖',
      '珍惜': '用生命去珍惜',
      '遗憾': '这辈子最大的遗憾',
      '感谢': '感谢上苍让我遇见你',
      '美好': '最美好的时光'
    },
    openings: [
      { keywords: ['爸', '妈', '父', '母', '孩子', '宝贝'], text: '我最爱的人：\n\n有些话，藏在心里太久了，今天终于说出口。\n\n' },
      { keywords: ['毕业', '同学', '室友', '朋友', '兄弟'], text: '这辈子最幸运的事，就是认识了你。\n\n' },
      { keywords: ['自己', '未来', '一年后', '三年后', '十年后'], text: '亲爱的自己：\n\n无论发生什么，请一定要好好爱自己。\n\n' },
      { keywords: ['爱', '亲爱的', '老婆', '老公', '结婚'], text: '我最最亲爱的你：\n\n我爱你，爱到骨子里的那种。\n\n' },
      { keywords: ['生日', '新年', '节日', '周年'], text: '在这个特别的日子里，我想告诉你——\n\n遇见你，是我这辈子最幸福的事。\n\n' },
      { keywords: ['加油', '考研', '工作', '考试', '面试'], text: '不管多难，我都会陪着你。\n\n' }
    ],
    defaultOpening: '有些话，我想了很久很久。\n\n今天，我终于鼓起勇气说出来。\n\n',
    closings: [
      '我爱你，永远永远。',
      '你是我生命中最美的风景。',
      '如果有来生，我还要遇见你。',
      '你就是我的全世界。',
      '愿得一人心，白首不分离。'
    ]
  },
  simple: {
    name: '简洁真挚',
    desc: '不华丽，但每一句都发自内心',
    icon: '✨',
    wordMap: {
      '很好': '真的很好',
      '开心': '很开心',
      '高兴': '很高兴',
      '难过': '很难过',
      '伤心': '很伤心',
      '想你': '很想你',
      '加油': '加油',
      '对不起': '真的对不起',
      '谢谢': '真的谢谢',
      '希望': '真心希望',
      '喜欢': '很喜欢',
      '快乐': '很快乐',
      '幸福': '很幸福',
      '重要': '很重要',
      '永远': '一直',
      '记得': '别忘了',
      '以后': '以后',
      '努力': '好好努力',
      '勇敢': '勇敢一点',
      '长大': '成长',
      '想念': '很想你',
      '陪伴': '陪着你',
      '温暖': '很温暖',
      '珍惜': '好好珍惜',
      '遗憾': '很遗憾',
      '感谢': '非常感谢',
      '美好': '很美好'
    },
    openings: [
      { keywords: ['爸', '妈', '父', '母', '孩子', '宝贝'], text: '你好。\n\n有些话想对你说。\n\n' },
      { keywords: ['毕业', '同学', '室友', '朋友', '兄弟'], text: '嗨，好久不见。\n\n' },
      { keywords: ['自己', '未来', '一年后', '三年后', '十年后'], text: '你好，未来的我。\n\n' },
      { keywords: ['爱', '亲爱的', '老婆', '老公', '结婚'], text: '你好。\n\n' },
      { keywords: ['生日', '新年', '节日', '周年'], text: '今天是个特别的日子。\n\n' },
      { keywords: ['加油', '考研', '工作', '考试', '面试'], text: '想对你说几句话。\n\n' }
    ],
    defaultOpening: '你好。\n\n',
    closings: [
      '就说这些吧。',
      '希望你一切都好。',
      '保重。',
      '祝好。',
      '以上。'
    ]
  },
  humorous: {
    name: '幽默轻松',
    desc: '笑一笑，没什么大不了',
    icon: '😄',
    wordMap: {
      '很好': '贼好',
      '开心': '乐开花',
      '高兴': '嗨到飞起',
      '难过': '蓝瘦香菇',
      '伤心': '宝宝心里苦',
      '想你': '想得睡不着觉',
      '加油': '冲鸭！',
      '对不起': '我错了，下次还敢',
      '谢谢': '阿里嘎多',
      '希望': '梦想还是要有的',
      '喜欢': '超爱',
      '快乐': '快乐星球',
      '幸福': '幸福感爆棚',
      '重要': '顶顶重要',
      '永远': '一万年',
      '记得': '可别忘了啊',
      '以后': '等以后有钱了',
      '努力': '奥利给',
      '勇敢': '无所畏惧',
      '长大': '变成熟了呢',
      '想念': '想你想你想你',
      '陪伴': '永远的神队友',
      '温暖': '暖到心坎里',
      '珍惜': '捧在手心',
      '遗憾': '亏大了',
      '感谢': '感恩有你',
      '美好': '美滋滋'
    },
    openings: [
      { keywords: ['爸', '妈', '父', '母', '孩子', '宝贝'], text: '哈喽！\n\n没想到吧，我给你写了封信！惊不惊喜，意不意外？\n\n' },
      { keywords: ['毕业', '同学', '室友', '朋友', '兄弟'], text: '嘿！老兄/老姐！\n\n好久不见，是不是想我想得茶饭不思了？\n\n' },
      { keywords: ['自己', '未来', '一年后', '三年后', '十年后'], text: '喂喂喂，未来的我！\n\n你现在是不是已经升职加薪走上人生巅峰了？没有的话，你对得起现在努力的我吗！\n\n' },
      { keywords: ['爱', '亲爱的', '老婆', '老公', '结婚'], text: '亲爱的！\n\n今天我又比昨天更爱你了一点点，你说气不气人？\n\n' },
      { keywords: ['生日', '新年', '节日', '周年'], text: '恭喜发财，红包拿来！\n\n开个玩笑～ 不过节日祝福是认真的！\n\n' },
      { keywords: ['加油', '考研', '工作', '考试', '面试'], text: '听我说——\n\n你已经很棒了！真的！不骗你！\n\n' }
    ],
    defaultOpening: '哈喽！\n\n今天的我，有几句话想对今天的你说～\n\n',
    closings: [
      '就酱紫啦，拜拜～',
      '爱你哟，么么哒！',
      '不说了，再说就要感动哭了（假的）',
      '祝你今天也元气满满！',
      '下次见！别忘了想我！'
    ]
  }
}

const STYLE_LIST = [
  { key: 'warm', name: '温暖治愈', desc: '阳光般温暖，字里行间都是温柔', icon: '☀️' },
  { key: 'literary', name: '文艺清新', desc: '像一首诗，字里行间都是故事', icon: '📖' },
  { key: 'deep', name: '深情款款', desc: '浓情蜜意，每一句都是心里话', icon: '💕' },
  { key: 'simple', name: '简洁真挚', desc: '不华丽，但每一句都发自内心', icon: '✨' },
  { key: 'humorous', name: '幽默轻松', desc: '笑一笑，没什么大不了', icon: '😄' }
]

const TRANSITION_PARAGRAPHS = {
  warm: [
    '人生路上，总会有起起落落，但请相信，每一个坎坷都是成长的礼物。',
    '在这个世界上，总有人默默关心着你，守护着你，给你力量。',
    '愿你眼中有光，心中有爱，无论走到哪里，都能感受到温暖。',
    '生活中的小确幸，往往藏在不经意间，用心去发现，每一天都值得期待。',
    '无论遇到什么困难，请记得，你从来都不是一个人在战斗。'
  ],
  literary: [
    '岁月如歌，往事如烟，那些走过的路，遇见的人，都是生命中最美的风景。',
    '时光荏苒，初心不改，愿你在纷繁的世界里，依然能保持一颗纯净的心。',
    '人生如诗，每一个篇章都值得细细品味，每一段经历都是宝贵的财富。',
    '在时光的长河中，我们都是渺小的存在，但每一个渺小都有其独特的光芒。',
    '愿你在岁月的洗礼中，依然能保持那份纯真与美好。'
  ],
  deep: [
    '有些话，藏在心底很久很久，今天终于鼓起勇气说出来，希望你能感受到我的心意。',
    '无论距离有多远，无论时间有多长，我的心永远和你在一起。',
    '你是我生命中最重要的人，没有之一，我愿意为你付出一切。',
    '这份感情，我会用一生去珍惜，去守护，直到永远。',
    '遇见你，是我这辈子最幸运的事，我会好好把握这份缘分。'
  ],
  simple: [
    '日子一天天过，希望你过得开心。',
    '不管遇到什么，都要好好照顾自己。',
    '身体健康最重要，别太累了。',
    '有时间的话，记得联系。',
    '希望下次见面的时候，你一切都好。'
  ],
  humorous: [
    '话说回来，你最近是不是又胖了？哈哈哈开玩笑的啦～',
    '不管怎样，开心最重要，其他都是浮云！',
    '生活已经这么苦了，我们要学会自己找乐子！',
    '加油加油加油！你是最棒的！哦耶！',
    '不说了，再说下去我就要哭了（才不会），祝你天天开心！'
  ]
}

function matchOpening(style, context) {
  const styleData = STYLES[style]
  for (let i = 0; i < styleData.openings.length; i++) {
    const tpl = styleData.openings[i]
    for (let j = 0; j < tpl.keywords.length; j++) {
      if (context.indexOf(tpl.keywords[j]) !== -1) return tpl.text
    }
  }
  return styleData.defaultOpening
}

function enhanceParagraph(style, text) {
  const styleData = STYLES[style]
  let result = text
  const keys = Object.keys(styleData.wordMap).sort((a, b) => b.length - a.length)
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]
    const regex = new RegExp(key, 'g')
    result = result.replace(regex, styleData.wordMap[key])
  }
  if (result.length > 80 && result.indexOf('\n') === -1) {
    const mid = Math.floor(result.length / 2)
    const breakChars = ['。', '！', '？', '，', '；', '.', '!', '?', ',']
    let breakPos = -1
    for (let b = 0; b < breakChars.length; b++) {
      const pos = result.lastIndexOf(breakChars[b], mid + 20)
      if (pos > 20 && pos < result.length - 10) {
        breakPos = pos + 1
        break
      }
    }
    if (breakPos > 0) {
      result = result.substring(0, breakPos) + '\n\n' + result.substring(breakPos)
    }
  }
  return result
}

function addRhetoric(style, text) {
  if (style === 'literary') {
    const metaphors = [
      { pattern: /时间/g, replacement: '流淌的时光' },
      { pattern: /回忆/g, replacement: '泛黄的旧照片' },
      { pattern: /希望/g, replacement: '心中的那束光' },
      { pattern: /梦想/g, replacement: '远方的星辰大海' },
      { pattern: /思念/g, replacement: '月光般的思念' }
    ]
    let result = text
    metaphors.forEach(m => {
      if (Math.random() > 0.4) {
        result = result.replace(m.pattern, m.replacement)
      }
    })
    return result
  }
  if (style === 'humorous') {
    const emojis = ['😂', '🤣', '✨', '💪', '🎉', '❤️', '👍', '🌟']
    let result = text
    const sentences = result.split(/[。！？.!?]/)
    if (sentences.length > 2 && Math.random() > 0.5) {
      const randomIdx = Math.floor(Math.random() * sentences.length)
      if (sentences[randomIdx].length > 5 && sentences[randomIdx].length < 30) {
        const emoji = emojis[Math.floor(Math.random() * emojis.length)]
        result = result.replace(
          sentences[randomIdx] + '。',
          sentences[randomIdx] + ' ' + emoji + '。'
        )
      }
    }
    return result
  }
  return text
}

export function polishText(text, style) {
  const styleKey = style || 'warm'
  const styleData = STYLES[styleKey]
  if (!styleData) return text
  if (!text || text.trim().length < 10) return text
  
  const lines = text.split('\n').filter(l => l.trim().length > 0)
  if (lines.length === 0) return text
  
  let result = ''
  const firstParagraph = lines[0]
  const lastParagraph = lines[lines.length - 1]
  const bodyLines = lines.slice(1, -1)
  
  const opening = matchOpening(styleKey, firstParagraph + ' ' + lastParagraph)
  result += opening
  
  for (let i = 0; i < bodyLines.length; i++) {
    result += enhanceParagraph(styleKey, bodyLines[i]) + '\n\n'
  }
  
  if (bodyLines.length === 0) {
    result += enhanceParagraph(styleKey, firstParagraph) + '\n\n'
  } else {
    result += enhanceParagraph(styleKey, lastParagraph) + '\n\n'
  }
  
  const lastLine = lastParagraph.trim()
  const hasClosing = /希望|祝福|愿|爱|加油|好好|保重|想念/.test(lastLine)
  if (!hasClosing) {
    const closings = styleData.closings
    const closing = closings[Math.floor(Math.random() * closings.length)]
    result += closing
  }
  
  result = addRhetoric(styleKey, result)
  
  result = result.trim()
  
  if (result.length < 100) {
    const transitions = TRANSITION_PARAGRAPHS[styleKey] || []
    const allClosings = styleData.closings
    let extraIdx = 0
    
    while (result.length < 100 && extraIdx < transitions.length) {
      result += '\n\n' + transitions[extraIdx]
      extraIdx++
    }
    
    extraIdx = 0
    while (result.length < 100 && extraIdx < allClosings.length) {
      result += '\n\n' + allClosings[extraIdx]
      extraIdx++
    }
  }
  
  return result
}

export function polishWithDelay(text, style, callback) {
  if (typeof style === 'function') {
    callback = style
    style = 'warm'
  }
  const delay = 800 + Math.random() * 700
  setTimeout(() => {
    try {
      callback(null, polishText(text, style))
    } catch (e) {
      callback('润色失败', null)
    }
  }, delay)
}

export function getStyleList() {
  return STYLE_LIST
}

export function getStyleInfo(styleKey) {
  return STYLES[styleKey] || null
}
