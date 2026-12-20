const assert = require("node:assert/strict"),
  { randomBytes } = require("node:crypto");
const { create, period } = require("./server"),
  { hash } = require("./issue");
async function run() {
  const {route} = require("./db-route");
  const fixture = {DATABASE_URL: "postgres://ep-demo.ap-southeast-1.aws.neon.tech/example",
    PGHOST: "ep-demo-pooler.ap-southeast-1.aws.neon.tech"};
  assert.equal(route(fixture).pooled, true);
  assert.equal(route(fixture).region, "ap-southeast-1");
  assert.equal(route({...fixture, PGHOST:"unrelated.invalid"}).pooled, false);
  const pw = (process.env.ADMIN_PASSWORD = randomBytes(24).toString("hex"));
  process.env.ADMIN_ID = "operator";
  assert(!period(Date.parse("2026-12-18T14:59:59Z")));
  assert(period(Date.parse("2026-12-18T15:00:00Z")));
  assert(period(Date.parse("2027-01-17T14:59:59Z")));
  assert(!period(Date.parse("2027-01-17T15:00:00Z")));
  const { app, db } = await create();
  const server = app.listen(0, "127.0.0.1");
  await new Promise((ok) => server.once("listening", ok));
  const origin = "http://127.0.0.1:" + server.address().port;
  function client() {
    let cookie = "";
    return async (path, body, status = 200) => {
      const res = await fetch(origin + path, {
        method: body ? "POST" : "GET",
        headers: {
          origin,
          "X-Study": "1",
          "Content-Type": "application/json",
          cookie,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      assert.equal(res.status, status, path);
      if (status === 429) assert(Number(res.headers.get("retry-after")) > 0);
      if (res.headers.has("set-cookie"))
        cookie = res.headers.get("set-cookie").split(";")[0];
      return res.headers.get("content-type")?.includes("json")
        ? res.json()
        : res.arrayBuffer();
    };
  }
  const admin = client(),
    user = client(),
    id = "ssafy17_0001",
    initial = randomBytes(6).toString("hex"),
    next = randomBytes(4).toString("hex");
  await db.query(
    "insert into students(id,pw) select 'ssafy17_'||lpad(i::text,4,'0'),$1 from generate_series(1,2000) i",
    [await hash(initial)],
  );
  await user("/main.html", null, 401);
  await db.query("insert into login_limits values ('expired',1,0)");
  await db.query("insert into login_sessions values ('expired','unused',false,0,0)");
  await admin("/login", { id: "operator", pw });
  for (const [table,key] of [["login_limits","k"],["login_sessions","token"]])
    assert.equal((await db.query(`select * from ${table} where ${key}='expired'`)).rows.length,0);
  const change = (action) =>
    admin("/manage/change", { action, ids: [id], pw, verified: true });
  await admin("/manage/change", { action: "활성", ids: [id] }, 409);
  await change("배정");
  await user("/login", { id, pw: initial }, 401);
  await change("활성");
  assert.equal((await user("/login", { id, pw: initial })).needsPassword, false);
  await user("/main.html");
  const oldSession = client();
  await oldSession("/login", { id, pw: initial });
  await user("/guide.js");
  for (const [pw, value, confirm, reason] of [
    ["", next, next, "missingCurrent"],
    [initial, "", next, "missingNew"],
    [initial, next, "", "missingConfirm"],
    ["wrong", next, next, "incorrect"],
    [initial, next, "other", "mismatch"],
    [initial, id, id, "identity"],
    [initial, initial, initial, "same"],
    [initial, "x".repeat(129), "x".repeat(129), "policy"],
  ]) {
    const error = await user("/password", { pw, next: value, confirm }, 400);
    assert.equal(error.reason, reason);
  }
  await user("/password", { pw: initial, next, confirm: next });
  await user("/me",null,401);
  await user("/login",{id,pw:next});
  await oldSession("/me", null, 401);
  const touched = async () => Number((await db.query(
    "select touched from login_sessions where id=$1", [id])).rows[0].touched);
  const firstTouch = await touched();
  assert.equal((await user("/me")).pw, undefined);
  assert.equal(await touched(), firstTouch);
  await db.query("update login_sessions set touched=touched-61000 where id=$1",[id]);
  await user("/me");
  assert((await touched()) >= firstTouch);
  await user("/main.html");
  await user("/guide.js");
  await user("/guide-start", {});
  assert.equal((await user("/me")).guideStarted, true);
  await user("/login", { id, pw: next });
  await user("/manage/report", {}, 403);
  await user("/main.html");
  await admin("/progress", null, 403);
  assert.deepEqual(
    (await user("/progress")).progress.map((x) => x.percent),
    [null, null],
  );
  const choice = { type: "major", track: "application" };
  await user("/learn", { kind: "선택", ...choice });
  await user(
    "/learn",
    { kind: "완료", id: "ssafy17_0002", key: "c0", ...choice },
    403,
  );
  await user("/learn", { kind: "완료", key: "c3", ...choice }, 400);
  const counts = async () =>
    (await user("/progress")).progress.map((x) => x.completed);
  for (const kind of ["클릭", "클릭"])
    await user("/learn", { ...choice, kind, key: "c0" });
  assert.deepEqual(await counts(), [0, 0]);
  for (const key of ["c0", "c0", "c1"])
    await user("/learn", { ...choice, kind: "완료", key });
  assert.deepEqual(await counts(), [1, 1]);
  await user("/learn", { ...choice, kind: "취소", key: "c1" });
  assert.deepEqual(await counts(), [1, 0]);
  assert.deepEqual(
    (await user("/progress?id=ssafy17_0002")).progress.map((x) => x.completed),
    [1, 0],
  );
  assert.deepEqual(
    (await db.query("select profile from students where id='ssafy17_0002'"))
      .rows[0].profile.marks,
    [],
  );
  await user("/learn", { ...choice, kind: "단계완료", key: "thinking/major/" });
  const report = await admin("/manage/report", {});
  assert.equal(report.total, 2000);
  assert.equal(report.users.length, 50);
  assert.equal(report.summary.클릭참여율, "100.0%");
  assert.equal(report.summary.활성클릭수, 2);
  const book = new (require("exceljs").Workbook)();
  await book.xlsx.load(await admin("/manage/report", { download: true, pw }));
  assert.equal(book.worksheets.length, 6);
  assert.equal(book.worksheets[1].rowCount, 2001);
  // Reset while a verified sign-in is about to commit. No stale session may survive.
  const argon = require("argon2");
  const verify = argon.verify;
  let reset = false;
  argon.verify = async (encoded, supplied) => {
    const ok = await verify(encoded, supplied);
    if (ok && supplied === next && !reset) {
      reset = true;
      await change("초기화");
    }
    return ok;
  };
  try {
    await client()("/login", {id, pw:next}, 401);
    assert(reset);
  } finally {
    argon.verify = verify;
  }
  await user("/me", null, 401);
  await user("/login", { id, pw: id },401);
  assert.equal((await user("/login", { id, pw: initial })).needsPassword,false);
  const restored=await user("/me");
  assert.equal(restored.state,"복원");
  assert.equal(restored.encoded,undefined);
  assert.equal(restored.choice.type,choice.type);
  assert.equal((await user("/history", {})).events.length,8);
  await user("/main.html");
  await user("/password", { pw: initial, next, confirm: next });
  await user("/me", null, 401);
  await user("/login", { id, pw: next });
  assert.equal((await user("/history", {})).events.length, 8);
  await change("비활성");
  await user("/me", null, 401);
  const limited = client();
  const testLogin = { id: "test-limit-fixture", pw: initial };

  // Seed an exhausted test bucket without sending repeated login requests.
  const bucket = require("node:crypto")
    .createHash("sha256")
    .update("127.0.0.1|" + testLogin.id)
    .digest("hex");
  const end = Date.now() + 37000;
  await db.query("insert into login_limits values ($1,10,$2)", [bucket, end]);
  const blocked = await limited("/login", testLogin, 429);
  assert(blocked.retryAfter > 0 && blocked.retryAfter <= 37);
  assert.equal(
    Number(
      (await db.query("select until_ms from login_limits where k=$1", [bucket]))
        .rows[0].until_ms,
    ),
    end,
  );
  await db.query("update login_limits set until_ms=0 where k=$1", [bucket]);
  await limited("/login", testLogin, 401);
  console.log("PASS");
  server.close();
  await db.close();
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
