<template>
  <!-- #ifdef H5 -->
  <view class="music-panel" :class="{ visible: visible }">
    <view class="music-panel-header">
      <text class="music-panel-title">时光音乐</text>
      <text class="music-panel-close" @click="close">✕</text>
    </view>
    <view class="music-list">
      <view 
        v-for="(music, index) in musicList" 
        :key="index"
        class="music-item"
        :class="{ active: currentIndex === index }"
        @click="playMusic(index)"
      >
        <view class="music-item-index">
          <text>{{ index + 1 }}</text>
        </view>
        <view class="music-item-info">
          <text class="music-item-title">{{ music.title }}</text>
          <text class="music-item-artist">{{ music.artist }}</text>
        </view>
        <view class="music-item-action">
          <text v-if="currentIndex === index && isPlaying" class="playing-indicator">▶</text>
          <text v-else class="play-icon">▶</text>
        </view>
      </view>
    </view>
    
    <view class="music-controls" v-if="currentMusic">
      <view class="music-current">
        <text class="music-current-title">{{ currentMusic.title }}</text>
        <text class="music-current-artist">{{ currentMusic.artist }}</text>
      </view>
      <view class="music-progress">
        <div class="music-progress-bar" ref="progressBar">
          <div class="music-progress-fill" :style="{ width: progressPercent + '%' }"></div>
          <div class="music-progress-thumb" :style="{ left: progressPercent + '%' }"></div>
        </div>
        <view class="music-time">
          <text>{{ formatTime(currentTime) }}</text>
          <text>{{ formatTime(duration) }}</text>
        </view>
      </view>
      <view class="music-control-buttons">
        <view class="control-btn" @click="prevMusic" title="上一首">
          <text>⏮</text>
        </view>
        <view class="control-btn play-btn" @click="togglePlay" :title="isPlaying ? '暂停' : '播放'">
          <text>{{ isPlaying ? '⏸' : '▶' }}</text>
        </view>
        <view class="control-btn" @click="nextMusic" title="下一首">
          <text>⏭</text>
        </view>
        <view class="control-btn" :class="{ active: isLoop }" @click="toggleLoop" title="循环模式">
          <text>{{ isLoop ? '🔁' : '➡️' }}</text>
        </view>
      </view>
    </view>
    <view class="music-controls-empty" v-else>
      <text class="music-empty-text">选择一首音乐开始播放</text>
    </view>
  </view>
  <!-- #endif -->
</template>

<script>
export default {
  name: 'MusicPlayer',
  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      isPlaying: false,
      currentIndex: -1,
      currentTime: 0,
      duration: 0,
      isLoop: true,
      isDragging: false,
      audio: null,
      preloadAudio: null,
      musicList: [
        {
          title: '时光漫步',
          artist: '时光钢琴',
          url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
        },
        {
          title: '静谧之夜',
          artist: '舒缓音乐',
          url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
        },
        {
          title: '回忆长廊',
          artist: '怀旧旋律',
          url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
        },
        {
          title: '温暖时光',
          artist: '治愈音乐',
          url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
        },
        {
          title: '思绪飘散',
          artist: '宁静钢琴',
          url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
        },
        {
          title: '时光信笺',
          artist: '回忆主题',
          url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3'
        },
        {
          title: '岁月如歌',
          artist: '钢琴曲',
          url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3'
        },
        {
          title: '梦幻时光',
          artist: '环境音乐',
          url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
        }
      ],
      updateTimer: null
    }
  },
  computed: {
    currentMusic() {
      return this.musicList[this.currentIndex] || null
    },
    progressPercent() {
      if (!this.duration) return 0
      return Math.min(100, (this.currentTime / this.duration) * 100)
    }
  },
  mounted() {
    // #ifdef H5
    this.$nextTick(() => {
      this.bindProgressEvents()
    })
    // #endif
  },
  beforeUnmount() {
    // #ifdef H5
    this.unbindProgressEvents()
    this.destroyAudio()
    if (this.updateTimer) {
      clearInterval(this.updateTimer)
    }
    // #endif
  },
  methods: {
    ensureAudio() {
      // #ifdef H5
      if (this.audio) return
      this.audio = new Audio()
      this.audio.loop = false
      this.audio.preload = 'auto'
      
      this.audio.addEventListener('play', () => {
        this.isPlaying = true
        this.startProgressUpdate()
        this.$emit('play-state-change', true)
      })
      
      this.audio.addEventListener('pause', () => {
        this.isPlaying = false
        this.stopProgressUpdate()
        this.$emit('play-state-change', false)
      })
      
      this.audio.addEventListener('loadedmetadata', () => {
        if (this.audio) {
          this.duration = this.audio.duration
        }
      })
      
      this.audio.addEventListener('timeupdate', () => {
        if (this.audio) {
          this.currentTime = this.audio.currentTime
        }
      })
      
      this.audio.addEventListener('ended', () => {
        if (this.isLoop) {
          if (this.audio) {
            this.audio.currentTime = 0
            this.audio.play().catch(() => {})
          }
        } else {
          this.nextMusic()
        }
      })
      
      this.audio.addEventListener('error', (e) => {
        console.error('Audio error:', e)
        this.isPlaying = false
        this.$emit('play-state-change', false)
        uni.showToast({
          title: '音乐加载失败，请稍后重试',
          icon: 'none'
        })
      })
      // #endif
    },
    destroyAudio() {
      // #ifdef H5
      if (this.audio) {
        try {
          this.audio.pause()
          this.audio.src = ''
        } catch (e) {
          console.error('destroyAudio error:', e)
        }
        this.audio = null
      }
      // #endif
    },
    playMusic(index) {
      // #ifdef H5
      this.ensureAudio()
      if (!this.audio) return

      this.currentIndex = index
      const music = this.musicList[index]

      this.audio.src = music.url
      this.audio.play().catch((err) => {
        console.error('Play failed:', err)
        uni.showToast({
          title: '请点击页面后重试',
          icon: 'none'
        })
      })

      // 预加载下一首
      this.preloadNext()

      // 控制区渲染后重新绑定进度条事件
      this.$nextTick(() => {
        this.unbindProgressEvents()
        this.bindProgressEvents()
      })
      // #endif
    },
    preloadNext() {
      // #ifdef H5
      const nextIndex = (this.currentIndex + 1) % this.musicList.length
      const nextMusic = this.musicList[nextIndex]
      if (!nextMusic) return

      if (this.preloadAudio) {
        this.preloadAudio.src = ''
      }
      this.preloadAudio = new Audio()
      this.preloadAudio.preload = 'auto'
      this.preloadAudio.src = nextMusic.url
      // #endif
    },
    togglePlay() {
      // #ifdef H5
      this.ensureAudio()
      if (!this.audio) return
      
      if (this.isPlaying) {
        this.audio.pause()
      } else {
        if (this.currentIndex === -1) {
          this.playMusic(0)
        } else {
          this.audio.play().catch(() => {})
        }
      }
      // #endif
    },
    prevMusic() {
      if (this.currentIndex <= 0) {
        this.playMusic(this.musicList.length - 1)
      } else {
        this.playMusic(this.currentIndex - 1)
      }
    },
    nextMusic() {
      if (this.currentIndex >= this.musicList.length - 1) {
        this.playMusic(0)
      } else {
        this.playMusic(this.currentIndex + 1)
      }
    },
    toggleLoop() {
      this.isLoop = !this.isLoop
    },
    bindProgressEvents() {
      // #ifdef H5
      const bar = this.$refs.progressBar
      if (!bar) return

      this._onBarDown = (e) => {
        if (!this.audio || !this.duration) return
        this.isDragging = true
        this.seekToEvent(e)
        e.preventDefault()
      }
      this._onBarClick = (e) => {
        if (!this.audio || !this.duration) return
        if (!this.isDragging) {
          this.seekToEvent(e)
        }
      }
      this._onBarMove = (e) => {
        if (!this.isDragging) return
        this.seekToEvent(e)
        e.preventDefault()
      }
      this._onBarUp = () => {
        this.isDragging = false
      }

      bar.addEventListener('mousedown', this._onBarDown)
      bar.addEventListener('click', this._onBarClick)
      document.addEventListener('mousemove', this._onBarMove)
      document.addEventListener('mouseup', this._onBarUp)

      // 触摸支持
      this._onTouchStart = (e) => {
        if (!this.audio || !this.duration) return
        this.isDragging = true
        this.seekToEvent(e)
        e.preventDefault()
      }
      this._onTouchMove = (e) => {
        if (!this.isDragging) return
        this.seekToEvent(e)
        e.preventDefault()
      }
      this._onTouchEnd = () => {
        this.isDragging = false
      }
      bar.addEventListener('touchstart', this._onTouchStart, { passive: false })
      bar.addEventListener('touchmove', this._onTouchMove, { passive: false })
      bar.addEventListener('touchend', this._onTouchEnd)
      // #endif
    },
    unbindProgressEvents() {
      // #ifdef H5
      const bar = this.$refs.progressBar
      if (bar) {
        bar.removeEventListener('mousedown', this._onBarDown)
        bar.removeEventListener('click', this._onBarClick)
        bar.removeEventListener('touchstart', this._onTouchStart)
        bar.removeEventListener('touchmove', this._onTouchMove)
        bar.removeEventListener('touchend', this._onTouchEnd)
      }
      document.removeEventListener('mousemove', this._onBarMove)
      document.removeEventListener('mouseup', this._onBarUp)
      // #endif
    },
    seekToEvent(e) {
      // #ifdef H5
      if (!this.audio || !this.duration) return
      const bar = this.$refs.progressBar
      if (!bar) return
      const rect = bar.getBoundingClientRect()
      const clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0)
      const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      this.audio.currentTime = percent * this.duration
      this.currentTime = percent * this.duration
      // #endif
    },
    startProgressUpdate() {
      if (this.updateTimer) clearInterval(this.updateTimer)
      this.updateTimer = setInterval(() => {
        if (this.audio) {
          this.currentTime = this.audio.currentTime
        }
      }, 500)
    },
    stopProgressUpdate() {
      if (this.updateTimer) {
        clearInterval(this.updateTimer)
        this.updateTimer = null
      }
    },
    formatTime(seconds) {
      if (!seconds || isNaN(seconds)) return '00:00'
      const mins = Math.floor(seconds / 60)
      const secs = Math.floor(seconds % 60)
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    },
    close() {
      this.$emit('close')
    }
  }
}
</script>

<style scoped>
/* #ifdef H5 */
.music-panel {
  position: fixed;
  top: 70px;
  right: 20px;
  width: 340px;
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 16px;
  overflow: hidden;
  opacity: 0;
  transform: translateY(-10px);
  transition: all 0.1s ease-out;
  pointer-events: none;
  z-index: 1000;
  box-shadow: none;
}

.music-panel.visible {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.2);
}

.music-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
}

.music-panel-title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.music-panel-close {
  font-size: 18px;
  cursor: pointer;
  opacity: 0.8;
  transition: opacity 0.2s;
}

.music-panel-close:hover {
  opacity: 1;
}

.music-list {
  max-height: 280px;
  overflow-y: auto;
}

.music-list::-webkit-scrollbar {
  width: 6px;
}

.music-list::-webkit-scrollbar-track {
  background: transparent;
}

.music-list::-webkit-scrollbar-thumb {
  background: rgba(212, 118, 60, 0.3);
  border-radius: 3px;
}

.music-item {
  display: flex;
  align-items: center;
  padding: 12px 20px;
  cursor: pointer;
  transition: background 0.2s ease;
  border-bottom: 1px solid rgba(232, 213, 191, 0.4);
}

.music-item:hover {
  background: rgba(212, 118, 60, 0.05);
}

.music-item.active {
  background: rgba(212, 118, 60, 0.1);
}

.music-item-index {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #F5E6D3;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #8B7355;
  margin-right: 12px;
  font-weight: 600;
}

.music-item.active .music-item-index {
  background: #D4763C;
  color: white;
}

.playing-bars {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 14px;
}

.bar {
  width: 2px;
  background: white;
  border-radius: 1px;
  animation: soundWave 0.6s ease-in-out infinite;
}

.bar-1 { height: 6px; animation-delay: 0s; }
.bar-2 { height: 12px; animation-delay: 0.15s; }
.bar-3 { height: 8px; animation-delay: 0.3s; }

@keyframes soundWave {
  0%, 100% { transform: scaleY(0.5); }
  50% { transform: scaleY(1.2); }
}

.music-item-info {
  flex: 1;
  min-width: 0;
}

.music-item-title {
  display: block;
  font-size: 14px;
  color: #2D1B0E;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.music-item-artist {
  display: block;
  font-size: 12px;
  color: #8B7355;
  margin-top: 2px;
}

.music-item-action {
  font-size: 14px;
  color: #D4763C;
  opacity: 0.6;
}

.music-item:hover .music-item-action {
  opacity: 1;
}

.music-controls {
  padding: 16px 20px 20px;
  background: linear-gradient(180deg, #FFFAF3 0%, #FFF3E4 100%);
  border-top: 1px solid rgba(232, 213, 191, 0.6);
}

.music-controls-empty {
  padding: 24px 20px;
  text-align: center;
  background: #FFFAF3;
}

.music-empty-text {
  font-size: 13px;
  color: #8B7355;
}

.music-current {
  margin-bottom: 12px;
  text-align: center;
}

.music-current-title {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: #2D1B0E;
}

.music-current-artist {
  display: block;
  font-size: 12px;
  color: #8B7355;
  margin-top: 2px;
}

.music-progress {
  margin-bottom: 16px;
}

.music-progress-bar {
  position: relative;
  height: 3px;
  background: rgba(232, 213, 191, 0.6);
  border-radius: 2px;
  cursor: pointer;
  padding: 8px 0;
  margin: -8px 0;
}

.music-progress-bar::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
}

.music-progress-fill {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: linear-gradient(90deg, #D4763C 0%, #C4564A 100%);
  border-radius: 2px;
  pointer-events: none;
}

.music-progress-thumb {
  position: absolute;
  top: 50%;
  width: 10px;
  height: 10px;
  background: white;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
  pointer-events: none;
}

.music-time {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 11px;
  color: #8B7355;
  font-family: monospace;
}

.music-control-buttons {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

.control-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: white;
  border: 1px solid #E8D5BF;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #2D1B0E;
}

.control-btn:hover {
  border-color: #D4763C;
  color: #D4763C;
  transform: scale(1.05);
}

.control-btn.active {
  background: rgba(212, 118, 60, 0.1);
  border-color: #D4763C;
  color: #D4763C;
}

.control-btn.play-btn {
  width: 52px;
  height: 52px;
  background: linear-gradient(135deg, #D4763C 0%, #C4564A 100%);
  color: white;
  border: none;
  font-size: 18px;
  box-shadow: 0 4px 16px rgba(212, 118, 60, 0.4);
}

.control-btn.play-btn:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 24px rgba(212, 118, 60, 0.5);
}
/* #endif */
</style>