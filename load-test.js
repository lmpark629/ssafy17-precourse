const { create } = require("./server"),
  assert = require("node:assert/strict"),
  { randomBytes } = require("node:crypto");
async function run() {
  const pw = (process.env.ADMIN_PASSWORD = randomBytes(24).toString("hex"));
  process.env.ADMIN_SECRET = new (require("otpauth").Secret)({
    size: 20,
  }).base32;
  process.env.ADMIN_ID = "operator";
  const { app, db, otp } = await create();
  const server = app.listen(0, "127.0.0.1");
  await new Promise((ok) => server.once("listening", ok));
  const origin = "http://127.0.0.1:" + server.address().port;
  async function post(path, body, cookie = "") {
    const r = await fetch(origin + path, {
      method: "POST",
      headers: {
        origin,
        "X-Study": "1",
        "Content-Type": "application/json",
        cookie,
      },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, 200, path);
    return r;
  }
  const login = async (body) =>
    (await post("/login", body)).headers.get("set-cookie").split(";")[0];
  const admin = await login({ id: "operator", pw, code: otp.generate() });
  console.time("issue");
  const b = new (require("exceljs").Workbook)();
  await b.xlsx.load(
    await (await post("/manage/issue", { pw }, admin)).arrayBuffer(),
  );
  console.timeEnd("issue");
  const rows = b.worksheets[0].getSheetValues().slice(2);
  assert.equal(rows.length, 2000);
  const profile = await (await post("/manage/report", {}, admin)).json();
  assert.equal(profile.summary.미배정, 2000);
  assert.equal(profile.summary.활성, 0);
  const ids = rows.slice(0, 50).map((r) => r[2]);
  for (const action of ["배정", "활성"])
    await post("/manage/change", { action, ids }, admin);
  const cookies = [];
  for (const [, n, id, initial] of rows.slice(0, 50)) {
    const c = await login({ id, pw: initial });
    const next = "Study-" + randomBytes(20).toString("base64url");
    await post("/password", { pw: initial, next, confirm: next }, c);
    cookies.push(await login({ id, pw: next }));
  }
  const times = [];
  console.time("2000 requests");
  await Promise.all(
    cookies.map(async (cookie) => {
      for (let i = 0; i < 40; i++) {
        const t = Date.now(),
          r = await fetch(origin + "/me", { headers: { cookie } });
        assert.equal(r.status, 200);
        await r.json();
        times.push(Date.now() - t);
      }
    }),
  );
  console.timeEnd("2000 requests");
  console.log("p95 ms", times.sort((a, b) => a - b)[1899]);
  server.close();
  await db.close();
}
run().catch((e) => {
  console.error(e.name, e.message);
  process.exit(1);
});
