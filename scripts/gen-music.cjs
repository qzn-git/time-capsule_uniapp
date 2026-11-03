// 生成 8 段轻柔环境音乐（占位用），写入 src/static/music/music1.mp3 ... music8.mp3
// 说明：本机无 ffmpeg，直接写 WAV 容器（PCM 16bit）。浏览器按内容识别格式，
// 忽略扩展名，因此文件名为 .mp3 也能正常播放；如需真实音乐，把这几个文件
// 替换成你自己的 mp3/wav 即可（URL 在 src/utils/audioPlayer.js 的 musicList 中）。
const fs = require('fs')
const path = require('path')

const SR = 22050          // 采样率（环境乐够用，且体积小）
const DUR = 6             // 秒，作为循环片段
const GAIN = 0.20         // 总音量（轻柔）
const FADE = 0.05         // 首尾淡入淡出，避免循环爆音

// 8 个音轨的根音（C 大调五声感，听感舒缓）
const roots = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25]
// 每个音轨用「根音 + 五度 + 八度」构成柔和 pad
const intervals = [1, 1.5, 2]

function genTrack(root) {
  const n = Math.floor(SR * DUR)
  const samples = new Int16Array(n)
  for (let s = 0; s < n; s++) {
    const t = s / SR
    const trem = 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.2 * t) // 缓慢起伏
    let v = 0
    for (const r of intervals) {
      const f = root * r
      const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5 * t) // 轻微颤音
      v += Math.sin(2 * Math.PI * f * vib * t) / intervals.length
    }
    let env = 1
    if (t < FADE) env = t / FADE
    else if (t > DUR - FADE) env = (DUR - t) / FADE
    const val = v * trem * env * GAIN
    samples[s] = Math.max(-1, Math.min(1, val)) * 32767
  }
  return samples
}

function encodeWav(samples) {
  const dataSize = samples.length * 2
  const buf = Buffer.alloc(44 + dataSize)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + dataSize, 4)
  buf.write('WAVE', 8)
  buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)        // PCM
  buf.writeUInt16LE(1, 22)        // mono
  buf.writeUInt32LE(SR, 24)
  buf.writeUInt32LE(SR * 2, 28)   // byte rate
  buf.writeUInt16LE(2, 32)        // block align
  buf.writeUInt16LE(16, 34)       // bits per sample
  buf.write('data', 36)
  buf.writeUInt32LE(dataSize, 40)
  for (let i = 0; i < samples.length; i++) buf.writeInt16LE(samples[i], 44 + i * 2)
  return buf
}

const outDir = path.join(__dirname, '..', 'src', 'static', 'music')
fs.mkdirSync(outDir, { recursive: true })
roots.forEach((root, i) => {
  const wav = encodeWav(genTrack(root))
  // 文件以 .mp3 命名（浏览器按内容识别），保持 audioPlayer.js 中的 URL 不变
  const file = path.join(outDir, `music${i + 1}.mp3`)
  fs.writeFileSync(file, wav)
  console.log('wrote', file, (wav.length / 1024).toFixed(1) + 'KB')
})
console.log('done: 8 placeholder tracks in', outDir)
