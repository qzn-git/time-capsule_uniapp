// 音乐播放单例：真正的 <audio> 元素与播放状态独立于页面组件存在，
// 切页面（redirectTo/navigateTo）只卸载 UI，不销毁音频，实现跨页面连续播放。
// #ifdef H5
import { reactive } from 'vue'

export const audioState = reactive({
  isPlaying: false,
  currentIndex: -1,
  currentTime: 0,
  duration: 0,
  isLoop: true,
  isDragging: false,
  musicList: [
    { title: '时光漫步', artist: '时光钢琴', url: '/static/music/music1.mp3' },
    { title: '静谧之夜', artist: '舒缓音乐', url: '/static/music/music2.mp3' },
    { title: '回忆长廊', artist: '怀旧旋律', url: '/static/music/music3.mp3' },
    { title: '温暖时光', artist: '治愈音乐', url: '/static/music/music4.mp3' },
    { title: '思绪飘散', artist: '宁静钢琴', url: '/static/music/music5.mp3' },
    { title: '时光信笺', artist: '回忆主题', url: '/static/music/music6.mp3' },
    { title: '岁月如歌', artist: '钢琴曲', url: '/static/music/music7.mp3' },
    { title: '梦幻时光', artist: '环境音乐', url: '/static/music/music8.mp3' }
  ]
})

let audio = null
let preloadAudio = null
let coreBound = false

function ensureAudio() {
  if (audio) return
  audio = new Audio()
  audio.loop = audioState.isLoop
  audio.preload = 'auto'
  // 核心事件只绑定一次，直接更新共享的 reactive 状态
  audio.addEventListener('play', () => { audioState.isPlaying = true })
  audio.addEventListener('pause', () => { audioState.isPlaying = false })
  audio.addEventListener('loadedmetadata', () => { if (audio) audioState.duration = audio.duration })
  audio.addEventListener('timeupdate', () => {
    if (audio && !audioState.isDragging) audioState.currentTime = audio.currentTime
  })
  audio.addEventListener('ended', () => {
    // 列表循环：切下一首（单曲循环由原生 loop 处理，不会触发 ended）
    if (!audioState.isLoop) nextMusic()
  })
  audio.addEventListener('error', (e) => {
    console.error('Audio error:', e)
    audioState.isPlaying = false
    uni.showToast({ title: '音乐加载失败，请稍后重试', icon: 'none' })
  })
  coreBound = true
}

export function getAudio() {
  return audio
}

export function playMusic(index) {
  ensureAudio()
  audioState.currentIndex = index
  const music = audioState.musicList[index]
  audio.loop = audioState.isLoop
  audio.src = music.url
  audio.play().catch((err) => {
    console.error('Play failed:', err)
    // 区分「自动播放被浏览器拦截」与「音频文件缺失/加载失败」
    // 文件 404 时 play() 也会 reject，此时提示“点击页面重试”会误导用户
    if (err && err.name === 'NotAllowedError') {
      uni.showToast({ title: '请点击页面后重试', icon: 'none' })
    } else {
      uni.showToast({ title: '音乐文件加载失败，请检查文件是否存在', icon: 'none' })
    }
  })
  preloadNext()
}

export function togglePlay() {
  ensureAudio()
  if (audioState.isPlaying) {
    audio.pause()
  } else {
    if (audioState.currentIndex === -1) playMusic(0)
    else audio.play().catch(() => {})
  }
}

export function nextMusic() {
  if (audioState.currentIndex >= audioState.musicList.length - 1) playMusic(0)
  else playMusic(audioState.currentIndex + 1)
}

export function prevMusic() {
  if (audioState.currentIndex <= 0) playMusic(audioState.musicList.length - 1)
  else playMusic(audioState.currentIndex - 1)
}

export function toggleLoop() {
  audioState.isLoop = !audioState.isLoop
  if (audio) audio.loop = audioState.isLoop
}

export function seek(percent) {
  if (audio && audioState.duration) {
    audio.currentTime = percent * audioState.duration
    audioState.currentTime = audio.currentTime
  }
}

function preloadNext() {
  const nextIndex = (audioState.currentIndex + 1) % audioState.musicList.length
  const nextMusic = audioState.musicList[nextIndex]
  if (!nextMusic) return
  if (preloadAudio) preloadAudio.src = ''
  preloadAudio = new Audio()
  preloadAudio.preload = 'auto'
  preloadAudio.src = nextMusic.url
  try { preloadAudio.load() } catch (e) {}
}
// #endif
