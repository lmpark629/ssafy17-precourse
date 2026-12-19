const { create } = require("../server");
const { postgres } = require("../hosted");
let ready;
async function boot() {
  const origin = new URL(process.env.APP_ORIGIN);
  if (origin.protocol !== "https:" || origin.origin !== process.env.APP_ORIGIN)
    throw Error("Invalid origin");
  const db = postgres();
  try {
    return (await create(db, false, { origin: origin.origin })).app;
  } catch (e) {
    await db.close();
    throw e;
  }
}
module.exports = async (req, res) => {
  try {
    ready ??= boot();
    const app = await ready;
    return app(req, res);
  } catch (e) {
    ready = null;
    res.statusCode = 503;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end(
      "로그인 서버를 준비하지 못했습니다. 운영자가 배포 주소, 데이터베이스, 인증 앱 설정을 확인해야 합니다.",
    );
  }
};
