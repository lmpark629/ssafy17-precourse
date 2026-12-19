const express = require("express"),
  { PGlite } = require("@electric-sql/pglite"),
  { randomBytes } = require("node:crypto"),
  argon = require("argon2"),
  { TOTP, Secret } = require("otpauth"),
  { hash, generate } = require("./issue");
global.window = {};
require("./learning-data");
const data = window.SSAFY_LEARNING;
delete global.window;
const catalog = [];
for (const s of data.stages)
  for (const [target, items] of Object.entries({
    common: s.common,
    ...s.byType,
    ...s.byTrack,
  }))
    for (const item of items)
      for (const link of item.links) {
        link.key = "c" + catalog.length;
        catalog.push({
          key: link.key,
          stage: s.id,
          title: s.title,
          name: item.title + " · " + link.label,
          target,
        });
      }
const valid = (type, track) =>
  data.types.some((t) => t.id === type && t.tracks.includes(track));
const eligible = (u, c) =>
  !!u.type && ["common", u.type, u.track].includes(c.target);
const step = (s, u) =>
  [s.id, s.byType ? u.type : "", s.byTrack ? u.track : ""].join("/");
const period = (t) =>
  t >= Date.parse("2026-12-23T00:00:00+09:00") &&
  t < Date.parse("2027-01-18T00:00:00+09:00");
const stamp = () => new Date().toISOString();
const safe = (u) => {
  const { pw, ...profile } = u;
  return profile;
};
const check = (ok, status = 400) => {
  if (!ok) throw Object.assign(new Error(), { status });
};
async function create(dir = "memory://", demo = true, issued = null) {
  const db = new PGlite(dir),
    app = express(),
    sessions = new Map();
  const rows = async (sql, args = [], tx = db) =>
    (await tx.query(sql, args)).rows;
  await db.exec(`create table if not exists students(id text primary key,pw text not null,profile jsonb not null default '{"state":"최초","done":[],"marks":[],"active":false}');
create table if not exists events(n bigserial primary key,id text,kind text,item text,typ text,track text,ts timestamptz default clock_timestamp());
create index if not exists ev on events(id,n desc);
create table if not exists audit(n bigserial primary key,actor text,action text,target text,ts timestamptz default clock_timestamp());`);
  const get = async (id, tx) => {
    const r = (await rows("select * from students where id=$1", [id], tx))[0];
    return r && { id, pw: r.pw, ...r.profile };
  };
  const put = (u, tx) =>
    tx.query("update students set pw=$2,profile=$3 where id=$1", [
      u.id,
      u.pw,
      JSON.stringify(safe(u)),
    ]);
  const cleanup = setInterval(() => {
    for (const [key, s] of sessions)
      if (Date.now() - s.last > (s.admin ? 15 : 60) * 60000)
        sessions.delete(key);
  }, 60000);
  cleanup.unref();
  const local = issued
    ? await require("./accounts").initialize(db, issued.folder)
    : null;
  const admin = local?.id || process.env.ADMIN_ID || "operator";
  check(
    (local ||
      (/^[a-zA-Z][a-zA-Z0-9-]{2,39}$/.test(admin) &&
        process.env.ADMIN_PASSWORD?.length >= 15)) &&
      process.env.ADMIN_SECRET?.length >= 32,
  );
  let adminHash = local?.pw || (await hash(process.env.ADMIN_PASSWORD));
  const otp = new TOTP({ secret: Secret.fromBase32(process.env.ADMIN_SECRET) });
  const audit = (action, target = "", tx = db) =>
    tx.query("insert into audit(actor,action,target) values($1,$2,$3)", [
      admin,
      action,
      target,
    ]);
  const invalidate = (id) => {
    for (const [k, s] of sessions) if (s.id === id) sessions.delete(k);
  };
  const allowed = (u) =>
    u?.active &&
    u.assigned &&
    (demo || period(Date.now())) &&
    (u.state === "변경" || Date.parse(u.until) > Date.now());
  const file = (res, name, buffer) =>
    res
      .attachment(
        "SSAFY17_" +
          name +
          "_" +
          new Date(Date.now() + 32400000)
            .toISOString()
            .slice(0, 10)
            .replaceAll("-", "") +
          ".xlsx",
      )
      .send(Buffer.from(buffer));
  app.use(
    require("helmet")({
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
      strictTransportSecurity: false,
    }),
    express.json({ limit: "16kb" }),
  );
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    check(["localhost", "127.0.0.1"].includes(req.hostname), 403);
    if (req.method !== "GET")
      check(
        req.get("origin") === "http://" + req.get("host") &&
          req.is("application/json") &&
          req.get("X-Study") === "1",
        403,
      );
    const k = req.headers.cookie?.match(
        /(?:^|; *)sid=([a-f0-9]{64})(?:;|$)/,
      )?.[1],
      s = sessions.get(k);
    if (s) {
      const now = Date.now();
      if (
        now - s.last > (s.admin ? 15 : 60) * 60000 ||
        now - s.start > (s.admin ? 8 : 12) * 3600000
      )
        sessions.delete(k);
      else {
        s.last = now;
        req.s = s;
        req.token = k;
      }
    }
    next();
  });
  app.use("/assets", express.static(__dirname + "/assets"));
  for (const name of ["index.html", "styles.css", "client.js", "panel.js"])
    app.get("/" + name, (q, r) => r.sendFile(__dirname + "/" + name));
  app.get("/", (q, r) => r.redirect("/index.html"));
  app.get("/admin", (q, r) => r.sendFile(__dirname + "/index.html"));
  const limit = require("express-rate-limit").rateLimit({
    windowMs: 600000,
    limit: 10,
    skipSuccessfulRequests: true,
  });
  let lastOtp = -1;
  app.post("/login", limit, async (q, r) => {
    const { id, pw, code } = q.body;
    check(
      typeof id === "string" &&
        typeof pw === "string" &&
        pw.length <= 128 &&
        id.length <= 40,
    );
    const isAdmin = id === admin;
    await db.transaction(async (tx) => {
      const u = await get(id, tx);
      const good = await argon.verify(u?.pw || adminHash, pw);
      const count = otp.counter();
      if (isAdmin) {
        check(
          good &&
            typeof code === "string" &&
            otp.validate({ token: code }) === 0 &&
            count > lastOtp,
          401,
        );
        lastOtp = count;
        await audit("로그인", "", tx);
      } else {
        check(good && allowed(u), 401);
        u.last = stamp();
        u.first ||= u.last;
        await put(u, tx);
      }
    });
    const k = randomBytes(32).toString("hex");
    sessions.delete(q.token);
    sessions.set(k, {
      id,
      admin: isAdmin,
      start: Date.now(),
      last: Date.now(),
    });
    r.cookie("sid", k, { sameSite: "strict", httpOnly: true }).json({
      admin: isAdmin,
    });
  });
  app.use((q, r, next) => {
    check(q.s, 401);
    next();
  });
  app.post("/logout", async (q, r) => {
    sessions.delete(q.token);
    if (q.s.admin) await audit("로그아웃");
    r.clearCookie("sid").json({});
  });
  app.get("/panel", (q, r) => r.sendFile(__dirname + "/panel.html"));
  app.get("/admin-state", (q, r) => {
    check(q.s.admin, 403);
    r.json({ issued: Boolean(local), mustChange: Boolean(local?.must_change) });
  });
  app.post("/admin-password", limit, async (q, r) => {
    check(local && q.s.admin, 403);
    const { pw, next, confirm } = q.body;
    check(
      typeof pw === "string" &&
        typeof next === "string" &&
        next === confirm &&
        next !== pw &&
        next.trim().length >= 15 &&
        next.length <= 128 &&
        !next.toLowerCase().includes(admin) &&
        !/(password|123456|qwerty|ssafy17|비밀번호|^(.{1,6})\2{2,}$)/i.test(
          next,
        ),
    );
    const replacement = await db.transaction(async (tx) => {
      check(sessions.has(q.token) && (await argon.verify(adminHash, pw)), 403);
      const updated = await hash(next);
      await tx.query(
        "update local_admin set pw=$1,must_change=false where id=$2",
        [updated, admin],
      );
      await audit("관리자 비밀번호 변경", "", tx);
      return updated;
    });
    invalidate(admin);
    adminHash = replacement;
    local.must_change = false;
    r.clearCookie("sid").json({});
  });
  app.use("/manage", (q, r, next) => {
    check(!local?.must_change, 403);
    if (local && q.path === "/issue") check(false, 409);
    check(q.s.admin, 403);
    next();
  });
  let busy = false;
  app.use(
    "/manage/report",
    require("express-rate-limit").rateLimit({
      windowMs: 600000,
      limit: 10,
      skipSuccessfulRequests: true,
    }),
    async (q, r, next) => {
      if (q.body.download === true)
        check(
          typeof q.body.pw === "string" &&
            (await argon.verify(adminHash, q.body.pw)),
          403,
        );
      next();
    },
  );
  app.use(
    "/manage/report",
    require("express-rate-limit").rateLimit({
      windowMs: 60000,
      limit: 5,
      skip: (q) => q.body?.download !== true,
    }),
  );
  app.post("/manage/issue", limit, async (q, r) => {
    check(!busy && typeof q.body.pw === "string", 409);
    busy = true;
    try {
      check(await argon.verify(adminHash, q.body.pw), 403);
      const recovery = q.body.recover === true;
      const empty = async (tx) =>
        !(await rows("select id from students limit 1", [], tx)).length;
      const unused = async (tx) =>
        (
          await rows(
            "select count(*)::int as n from students where not (profile ? 'assigned') and not (profile ? 'first')",
            [],
            tx,
          )
        )[0].n === 2000;
      check(recovery ? await unused(db) : await empty(db), 409);
      await audit("최초 발급 요청", "2000명");
      const batch = await generate();
      check(sessions.has(q.token), 401);
      await db.transaction(async (tx) => {
        if (recovery) {
          check(await unused(tx), 409);
          await tx.query(
            "update students s set pw=t.pw from json_to_recordset($1::json) as t(id text,pw text) where s.id=t.id",
            [JSON.stringify(batch.accounts)],
          );
          await audit("전원 미배정 재발급", "2000명", tx);
        } else
          await tx.query(
            "insert into students(id,pw) select id,pw from json_to_recordset($1::json) as t(id text,pw text)",
            [JSON.stringify(batch.accounts)],
          );
        await audit("최초 발급 엑셀 생성", "2000", tx);
      });
      r.once("finish", () =>
        audit("최초 발급 다운로드 응답 완료", "2000명").catch(() => {}),
      );
      file(r, "교육생_최초계정발급목록", batch.file);
    } finally {
      busy = false;
    }
  });
  app.post("/manage/change", limit, async (q, r) => {
    const { ids, action, pw, verified } = q.body;
    check(
      ["배정", "활성", "비활성", "중지", "초기화"].includes(action) &&
        Array.isArray(ids) &&
        ids.length &&
        ids.length <= 50 &&
        ids.every((i) => typeof i === "string" && /^ssafy17_\d{4}$/.test(i)),
    );
    if (action === "초기화")
      check(
        ids.length === 1 &&
          verified === true &&
          typeof pw === "string" &&
          (await argon.verify(adminHash, pw)),
        403,
      );
    await db.transaction(async (tx) => {
      for (const id of ids) {
        const u = await get(id, tx);
        check(u);
        const status = () =>
          [
            u.assigned ? "배정" : "미배정",
            u.active ? "활성" : u.stopped ? "중지" : "비활성",
            u.state,
          ].join("/");
        const before = status();
        if (action === "배정") u.assigned ||= stamp();
        else if (action === "활성") {
          check(u.assigned);
          u.active = true;
          u.stopped = false;
          u.activated = stamp();
          if (u.state === "최초")
            u.until ||= new Date(Date.now() + 604800000).toISOString();
        } else if (action === "초기화") {
          check(u.active);
          u.pw = await hash(id);
          u.reset = stamp();
          u.state = "재설정";
          u.until = new Date(Date.now() + 86400000).toISOString();
        } else {
          u.active = false;
          u.stopped = action === "중지";
        }
        await put(u, tx);
        await audit(action, id + " " + before + " → " + status(), tx);
      }
    });
    ids.forEach(invalidate);
    r.json({});
  });
  require("./reports")({
    app,
    rows,
    audit,
    catalog,
    data,
    eligible,
    step,
    file,
    check,
  });
  app.use(async (q, r, next) => {
    check(!q.s.admin, 403);
    q.user = await get(q.s.id);
    check(allowed(q.user) && sessions.has(q.token), 401);
    next();
  });
  app.get("/me", (q, r) => r.json({ ...safe(q.user), demo }));
  app.post("/password", limit, async (q, r) => {
    const { pw, next, confirm } = q.body;
    check(
      typeof pw === "string" &&
        typeof next === "string" &&
        next === confirm &&
        next !== pw &&
        next.trim().length >= 15 &&
        next.length <= 128 &&
        !next.toLowerCase().includes(q.s.id) &&
        !/(password|123456|qwerty|ssafy17|비밀번호|^(.{1,6})\2{2,}$)/i.test(
          next,
        ),
    );
    await db.transaction(async (tx) => {
      const u = await get(q.s.id, tx);
      check(
        allowed(u) && sessions.has(q.token) && (await argon.verify(u.pw, pw)),
        403,
      );
      u.pw = await hash(next);
      u.state = "변경";
      u.changed = stamp();
      u.initial ||= u.changed;
      delete u.until;
      await put(u, tx);
    });
    invalidate(q.s.id);
    r.clearCookie("sid").json({});
  });
  app.use((q, r, next) => {
    check(q.user.state === "변경", 403);
    next();
  });
  app.get("/learning-data.js", (q, r) =>
    r.type("js").send("window.SSAFY_LEARNING=" + JSON.stringify(data)),
  );
  for (const name of ["main.html", "app.js"])
    app.get("/" + name, (q, r) => r.sendFile(__dirname + "/" + name));
  app.post("/learn", async (q, r) => {
    const { kind, key, type, track } = q.body;
    await db.transaction(async (tx) => {
      const u = await get(q.s.id, tx);
      check(sessions.has(q.token) && allowed(u) && u.state === "변경", 403);
      if (kind === "선택") {
        check(valid(type, track));
        Object.assign(u, { type, track, choice: { type, track } });
      } else {
        check(u.type && u.type === type && track === u.track, 409);
        const stage = data.stages.find(
          (s) =>
            step(s, u) === key &&
            (s.common.length ||
              s.byType?.[type]?.length ||
              s.byTrack?.[track]?.length),
        );
        if (stage) {
          check(["단계완료", "단계취소"].includes(kind));
        } else
          check(
            ["클릭", "완료", "취소"].includes(kind) &&
              catalog.some((c) => c.key === key && eligible(u, c)),
          );
        if (kind !== "클릭") {
          const list = stage ? u.done : u.marks;
          if (kind.endsWith("완료")) {
            if (!list.includes(key)) list.push(key);
          } else if (list.includes(key)) list.splice(list.indexOf(key), 1);
        }
      }
      await put(u, tx);
      await tx.query(
        "insert into events(id,kind,item,typ,track) values($1,$2,$3,$4,$5)",
        [u.id, kind, kind === "선택" ? "" : key, u.type, u.track],
      );
    });
    r.json({});
  });
  app.use(async (err, q, r, next) => {
    if (
      (q.s?.admin && q.path.startsWith("/manage/")) ||
      (q.path === "/login" && q.body?.id === admin)
    )
      await audit("실패", q.path === "/login" ? "로그인" : "관리 요청").catch(
        () => {},
      );
    if (err.status === 500 || !err.status) console.error(err.name, err.code);
    r.status(err.status || 500).json({ error: true });
  });
  return { app, db, otp };
}
module.exports = { create, period };
if (require.main === module) {
  process.umask(0o077);
  if (process.env.NODE_ENV === "production") throw Error("개발 전용");
  create("./private-db", process.env.DEMO === "1").then(({ app }) =>
    app.listen(3030, "127.0.0.1", () => console.log("http://127.0.0.1:3030")),
  );
}
