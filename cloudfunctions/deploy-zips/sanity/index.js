// 最小可运行的 SCF 函数 — 用来验证 SCF 容器基础能力
// 收到任何事件都原样返回 + 当前时间
exports.main = async (event = {}, context = {}) => {
  return {
    ok: true,
    message: 'hello from time-capsule sanity test',
    event,
    contextKeys: Object.keys(context || {}),
    nodeVersion: process.version,
    pid: process.pid,
    ts: new Date().toISOString()
  };
};
