// 一次性为两个云函数目录安装依赖，然后用 archiver 重新打包（含 node_modules）
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

const ROOT = path.resolve(__dirname, '..');
const FUNCS = ['api', 'migrateMock'];
const ZIPS_DIR = path.join(ROOT, 'deploy-zips');

function run(cmd, cwd) {
  console.log(`\n>>> [${cwd.split('cloudfunctions\\').pop()}] ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit', shell: true });
}

async function zipDir(srcDir, outFile) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outFile);
    const archive = archiver('zip', { zlib: { level: 9 } });
    output.on('close', () => {
      console.log(`   packed ${outFile}  (${archive.pointer()} bytes, ${fs.statSync(outFile).size} bytes on disk)`);
      resolve();
    });
    archive.on('warning', (err) => { if (err.code !== 'ENOENT') reject(err); });
    archive.on('error', reject);
    archive.pipe(output);
    archive.directory(srcDir, false);
    archive.finalize();
  });
}

(async () => {
  fs.mkdirSync(ZIPS_DIR, { recursive: true });

  for (const name of FUNCS) {
    const dir = path.join(ROOT, name);
    // 1) 装依赖
    run('npm install --omit=dev --no-audit --no-fund', dir);
    // 2) 验证 ws 安装到位
    const wsPath = path.join(dir, 'node_modules', 'ws');
    if (!fs.existsSync(wsPath)) {
      throw new Error(`ws not installed in ${dir}`);
    }
    console.log(`   ws installed at ${wsPath}`);
    // 3) 打 zip
    const zipPath = path.join(ZIPS_DIR, `${name}.zip`);
    // 清旧
    if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
    await zipDir(dir, zipPath);
  }

  console.log('\n✅ all done');
})().catch(e => { console.error(e); process.exit(1); });
