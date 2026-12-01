// 把 cf-backend/functions 同步到项目根 functions/（wrangler pages 固定读取根目录）
// 使用逐文件复制而非 fs.cpSync：后者在中文路径 + 本机 Node 环境下会触发原生崩溃。
// 根 functions/ 是生成物，已在 .gitignore 中忽略；CloudBase 原 cloudfunctions/ 不受影响。
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '../..')
const src = path.join(root, 'cf-backend', 'functions')
const dst = path.join(root, 'functions')
let copied = 0

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

function copyTree(from, to) {
  ensureDir(to)
  for (const name of fs.readdirSync(from)) {
    const a = path.join(from, name)
    const b = path.join(to, name)
    const st = fs.statSync(a)
    if (st.isDirectory()) copyTree(a, b)
    else { fs.copyFileSync(a, b); copied++ }
  }
}

if (!fs.existsSync(src)) {
  console.error('源目录不存在:', src)
  process.exit(1)
}
copyTree(src, dst)
console.log('已同步 cf-backend/functions -> functions/（' + copied + ' 个文件）')
