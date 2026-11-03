// 探测：能否成功 require @cloudbase/node-sdk 并初始化
exports.main = async (event = {}, context = {}) => {
  try {
    const t0 = Date.now();
    const cloud = require('@cloudbase/node-sdk');
    const tReq = Date.now() - t0;

    const t1 = Date.now();
    cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
    const tInit = Date.now() - t1;

    const t2 = Date.now();
    const db = cloud.database();
    const tDb = Date.now() - t2;

    return {
      ok: true,
      nodeVersion: process.version,
      require_ms: tReq,
      init_ms: tInit,
      db_ms: tDb,
      packageVersion: require('@cloudbase/node-sdk/package.json').version,
      DYNAMIC_CURRENT_ENV: cloud.DYNAMIC_CURRENT_ENV
    };
  } catch (e) {
    return {
      ok: false,
      error: e.message,
      stack: e.stack,
      errorName: e.name,
      errorCode: e.code
    };
  }
};
