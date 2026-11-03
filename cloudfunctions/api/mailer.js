// mailer.js — 基于 nodemailer 的信件邮件发送封装（发件人用 QQ 邮箱 SMTP）
//
// 设计要点：
//  - SMTP 仅配置「发件人」(SMTP_USER/SMTP_PASS=QQ邮箱授权码)；收件人可以是任意合法邮箱，
//    由邮件系统路由，代码不区分收件人邮箱类型。
//  - 依赖 nodemailer，必须打进函数 node_modules（SCF 不自动 install）。
//  - 与 common.js 无相互 require，避免循环依赖；由 processDueLetters 在运行时 require 本模块。
//  - 未配置 SMTP（缺 SMTP_USER/SMTP_PASS）时 smtpConfigured() 返回 false，调用方据此安全跳过。

// nodemailer 在某些运行时/平台组合下 require 可能失败；用防御式加载，避免整模块崩溃。
let nodemailer = null;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  console.error('[mailer] nodemailer 加载失败:', e && e.message);
}

// 邮件图片公网域名（H5 静态资源托管域）；缺省用已知托管域名，建议用 SITE_DOMAIN 环境变量覆盖。
const SITE_DOMAIN = process.env.SITE_DOMAIN || 'cloudbase-0-d7ghzi8wb5fe7532e-1457328121.tcloudbaseapp.com';

// 主题渐变映射（取自前端 ThemeSelector.vue）
const THEMES = {
  warm:   { grad: 'linear-gradient(135deg,#FFF5E6 0%,#FFE0C4 25%,#FFC896 50%,#FFD4A8 75%,#FFE6C0 100%)', seal: '#D4763C' },
  dream:  { grad: 'linear-gradient(135deg,#FFF0F5 0%,#F8E4F0 25%,#E8C8E0 50%,#D8B4D0 75%,#E8D4F0 100%)', seal: '#C77DB8' },
  starry: { grad: 'linear-gradient(135deg,#F8FAFC 0%,#E8F0F8 25%,#D8E4F4 50%,#E2ECF8 75%,#F0F5FA 100%)', seal: '#7C9BD1' },
  aurora: { grad: 'linear-gradient(135deg,#F0FFF4 0%,#E0F8E8 25%,#C8F0D8 50%,#D8F0E0 75%,#F0FFF8 100%)', seal: '#5CB88A' },
  ocean:  { grad: 'linear-gradient(135deg,#E0F7FA 0%,#B2EBF2 25%,#80DEEA 50%,#4DD0E1 75%,#26C6DA 100%)', seal: '#1FA8C4' },
  sunset: { grad: 'linear-gradient(135deg,#FFFAF0 0%,#FFE4C4 25%,#FFB347 50%,#FFDAB9 75%,#FFF8DC 100%)', seal: '#E89A3C' },
  forest: { grad: 'linear-gradient(135deg,#E8F5E9 0%,#C8E6C9 25%,#A5D6A7 50%,#81C784 75%,#A5D6A7 100%)', seal: '#5BA86B' },
  night:  { grad: 'linear-gradient(135deg,#FFF5F5 0%,#FFF0F5 25%,#FFE0EC 50%,#FFE8F0 75%,#FFF8FA 100%)', seal: '#D98AAE' },
  classic:{ grad: 'linear-gradient(135deg,#FFF5E6 0%,#FFE0C4 25%,#FFC896 50%,#FFD4A8 75%,#FFE6C0 100%)', seal: '#D4763C' }
};
function themeOf(id) { return THEMES[id] || THEMES.classic; }
function img(name) { return 'https://' + SITE_DOMAIN + '/static/' + name; }

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = function (n) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '年' + p(d.getMonth() + 1) + '月' + p(d.getDate()) + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

// 仿预览窗的 HTML 邮件模板：信封头图 + 标题 + 正文（保留换行）+ 送达时间 + 火漆印章
function buildHtml(letter) {
  const t = themeOf(letter && letter.templateId);
  const title = esc(letter && letter.title) || '无标题';
  const content = esc(letter && letter.content) || '（这封信没有正文）';
  const delivery = fmtTime(letter && letter.deliveryTime);
  const nickname = esc(letter && letter.recipient && letter.recipient.nickname) || '你';
  return '<!doctype html>' +
    '<html><body style="margin:0;background:#f3ece2;padding:24px 0;font-family:-apple-system,\'PingFang SC\',\'Microsoft YaHei\',sans-serif;">' +
    '<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,.08);">' +
      '<div style="height:8px;background:' + t.seal + ';"></div>' +
      '<img src="' + img('wax-seal.png') + '" width="56" style="display:block;margin:24px auto 8px;"/>' +
      '<div style="text-align:center;color:#9a8c78;font-size:13px;letter-spacing:2px;">时光信笺 · 已送达</div>' +
      '<div style="padding:0 32px 8px;">' +
        '<h2 style="margin:8px 0 4px;color:#3a342c;font-size:22px;text-align:center;">' + title + '</h2>' +
        '<div style="text-align:center;color:#b3a690;font-size:13px;">致 ' + nickname + '</div>' +
      '</div>' +
      '<div style="margin:18px 24px;padding:24px;border-radius:14px;background:' + t.grad + ';color:#4a4136;font-size:15px;line-height:1.9;white-space:pre-wrap;">' + content + '</div>' +
      '<div style="padding:0 32px 4px;color:#9a8c78;font-size:13px;text-align:center;">送达时间：' + delivery + '</div>' +
      '<div style="padding:0 32px 28px;text-align:center;"><img src="' + img('postmark.png') + '" width="64" style="opacity:.8;"/></div>' +
    '</div>' +
    '<div style="text-align:center;color:#b3a690;font-size:12px;margin-top:16px;">由「时光信笺」自动送达 · 愿这封信如约而至</div>' +
    '</body></html>';
}

let _t = null;
function transport() {
  if (!nodemailer) throw new Error('nodemailer 未加载（require 失败），无法发信');
  if (_t) return _t;
  _t = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.qq.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: true, // 465 端口用 SSL
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } // SMTP_PASS = QQ邮箱授权码
  });
  return _t;
}

function smtpConfigured() {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS);
}

// 仅用于部署后诊断：验证 SMTP 连接是否可达（SCF 运行时网络出口是否放行 465）
async function verifyConnection() {
  if (!smtpConfigured()) return { ok: false, reason: 'not configured' };
  try {
    const r = await transport().verify();
    return { ok: true, r };
  } catch (e) {
    return { ok: false, error: e.message, code: e.code, stack: (e.stack || '').split('\n').slice(0, 4).join(' | ') };
  }
}

async function sendLetter(letter) {
  if (!smtpConfigured()) throw new Error('SMTP 未配置（缺少 SMTP_USER/SMTP_PASS）');
  const to = letter._resolvedEmail || (letter.recipient && letter.recipient.contactValue);
  if (!to) throw new Error('no recipient email');
  const subject = '【时光信笺】来自' + (letter.title || '你') + '的来信';
  const html = buildHtml(letter);
  const info = await transport().sendMail({
    from: process.env.MAIL_FROM || ('"时光信笺" <' + process.env.SMTP_USER + '>'),
    to: to,
    subject: subject,
    html: html
  });
  return info;
}

module.exports = { sendLetter, buildHtml, smtpConfigured, verifyConnection };
