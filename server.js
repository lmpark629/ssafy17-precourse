const express = require("express"),
  { randomBytes } = require("node:crypto"),
  argon = require("argon2"),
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
          kind: item.kind,
          stage: s.id,
          title: s.title,
          name: item.title + " · " + link.label,
          target,
        });
      }
// Append non-link units after assigning legacy cN keys.
for (const stage of data.stages)
  for (const item of stage.common)
    if (item.unitKey)
      catalog.push({
        key: item.unitKey,
        stage: stage.id,
        title: stage.title,
        name: item.title,
        kind: item.kind,
        target: "common",
      });
function progress(u) {
  const marked = new Set(u.marks);
  return ["required", "optional"].map((kind) => {
    const units = catalog.filter((c) => c.kind === kind && eligible(u, c));
    const total = units.length,
      completed = units.filter((c) => marked.has(c.key)).length;
    return {
      kind,
      total,
      completed,
      percent: total ? Math.round((100 * completed) / total) : null,
    };
  });
}
const valid = (type, track) =>
  data.types.some((t) => t.id === type && t.tracks.includes(track));
const eligible = (u, c) =>
  !!u.type && ["common", u.type, u.track].includes(c.target);
const step = (s, u) =>
  [s.id, s.byType ? u.type : "", s.byTrack ? u.track : ""].join("/");
const period = (t) =>
  t >= Date.parse("2026-12-19T00:00:00+09:00") &&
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
  const hosted = Boolean(issued?.origin),
    db =
      typeof dir === "string"
        ? new (require("@electric-sql/pglite").PGlite)(dir)
        : dir,
    app = express();
  const digest = (k) =>
    require("node:crypto")
      .createHash("sha256")
      .update(k || "")
      .digest("hex");
  if (hosted) app.set("trust proxy", 1);
  const rows = async (sql, args = [], tx = db) =>
    (await tx.query(sql, args)).rows;
  if (!hosted)
    await db.exec(`create table if not exists students(id text primary key,pw text not null,profile jsonb not null default '{"state":"최초","done":[],"marks":[],"active":false}');
create table if not exists events(n bigserial primary key,id text,kind text,item text,typ text,track text,ts timestamptz default clock_timestamp());
create index if not exists ev on events(id,n desc);
create table if not exists login_sessions(token text primary key,id text not null,admin boolean not null,started bigint not null,touched bigint not null);
create index if not exists login_user on login_sessions(id);
create table if not exists login_limits(k text primary key,tries int not null,until_ms bigint not null);
create table if not exists audit(n bigserial primary key,actor text,action text,target text,ts timestamptz default clock_timestamp());`);
  const get = async (id, tx) => {
    const r = (
      await rows("select * from students where id=$1 for update", [id], tx)
    )[0];
    return r && { id, pw: r.pw, ...r.profile };
  };
  const put = (u, tx) =>
    tx.query("update students set pw=$2,profile=$3 where id=$1", [
      u.id,
      u.pw,
      JSON.stringify(safe(u)),
    ]);
  const readAdmin = async (tx = db, lock = false) =>
    (
      await rows(
        "select * from local_admin" + (lock ? " for update" : ""),
        [],
        tx,
      )
    )[0];
  const local = hosted
    ? await readAdmin()
    : issued
      ? await require("./accounts").initialize(db, issued.folder)
      : null;
  if (hosted) {
    check(local);
    await rows("select token from login_sessions limit 0");
  }
  const validSession = async (q, tx = db) =>
    Boolean(
      (
        await rows(
          "select 1 from login_sessions where token=$1",
          [digest(q.token)],
          tx,
        )
      ).length,
    );
  const admin = local?.id || process.env.ADMIN_ID || "operator";
  check(
    local ||
      (/^[a-zA-Z][a-zA-Z0-9-]{2,39}$/.test(admin) &&
        process.env.ADMIN_PASSWORD?.length >= 15),
  );
  const configuredHash = local ? null : await hash(process.env.ADMIN_PASSWORD);
  const adminHash = async (tx = db, lock = false) =>
    local ? (await readAdmin(tx, lock)).pw : configuredHash;
  const audit = (action, target = "", tx = db) =>
    tx.query("insert into audit(actor,action,target) values($1,$2,$3)", [
      admin,
      action,
      target,
    ]);
  const invalidate = (id, tx = db) =>
    tx.query("delete from login_sessions where id=$1", [id]);
  const allowed = (u) =>
    u?.active &&
    (demo || period(Date.now())) &&
    (u.state === "최초" ||
      u.state === "변경" ||
      Date.parse(u.until) > Date.now());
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
    (q,r,next) => express.json({limit:q.path === "/manage/archive-issuance" ? "300kb" : "16kb"})(q,r,next),
  );
  app.use(async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const origin = hosted ? issued.origin : "http://" + req.get("host");
    check(
      hosted
        ? req.get("host") === new URL(origin).host
        : ["localhost", "127.0.0.1"].includes(req.hostname),
      403,
    );
    if (req.method !== "GET")
      check(
        req.get("origin") === origin &&
          req.is("application/json") &&
          req.get("X-Study") === "1",
        403,
      );
    // These exact public GET paths never use the session.
    if (req.method === "GET" && (req.path.startsWith("/assets/") ||
      ["/", "/admin", "/index.html", "/styles.css", "/client.js", "/panel.js", "/auth-info"].includes(req.path)))
      return next();
    const k = req.headers.cookie?.match(
      /(?:^|; *)sid=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    if (k) {
      // Authenticate and read the current profile in one snapshot. Never cache authorization.
      const [session] = await rows(
        `with live as (
           select token,id,admin,touched from login_sessions
           where token=$1 and $2-touched < case when admin then 900000 else 3600000 end
             and $2-started < case when admin then 28800000 else 43200000 end
         ), touch as (
           update login_sessions set touched=$2 where token=$1 and touched <= $2-60000
             and exists(select 1 from live)
         )
         select l.id,l.admin,s.profile,case when $3 then s.pw end as pw
           from live l left join students s on not l.admin and s.id=l.id`,
        [digest(k), Date.now(), /^\/password\/?$/i.test(req.path)],
      );
      if (session) {
        req.s = { id: session.id, admin: session.admin };
        if (session.profile)
          req.user = { ...session.profile, id: session.id, pw: session.pw };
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
  app.get("/auth-info", (q, r) =>
    r.json({
      mode: local ? "issued" : demo ? "demo" : "configured",
      open: demo || period(Date.now()),
    }),
  );
  // Count completed failures only. Requests waiting for Argon2 are not failures.
  // The persistent per-IP + account limiter below still bounds concurrent attempts.
  const { ipKeyGenerator } = require("express-rate-limit");
  const failures = new Map();
  let nextSweep = 0;
  function loginLimit(q, r, next) {
    const now = Date.now();
    if (now >= nextSweep) {
      for (const [ip, entry] of failures)
        if (entry.until <= now) failures.delete(ip);
      nextSweep = now + 60000;
    }
    const ip = ipKeyGenerator(q.ip);
    const entry = failures.get(ip);
    if (entry?.until > now && entry.count >= 50) {
      const retryAfter = Math.ceil((entry.until - now) / 1000);
      return r.set("Retry-After", String(retryAfter)).status(429).json({error:true,retryAfter});
    }
    r.once("finish", () => {
      if (![400,401,403,429].includes(r.statusCode)) return;
      const previous = failures.get(ip);
      if (previous?.until > Date.now()) previous.count++;
      else failures.set(ip, { count: 1, until: Date.now() + 600000 });
    });
    next();
  }
  const passwordLimit = require("express-rate-limit").rateLimit({
    windowMs: 600000, limit: 10, skipSuccessfulRequests: true,
    keyGenerator: q => q.s.id,
  });
  let cleanupAt = 0;
  const deny = (reason) => {
    throw Object.assign(new Error(), { status: 401, reason });
  };
  app.post("/login", loginLimit, async (q, r) => {
    const { pw } = q.body,
      id = typeof q.body.id === "string" ? q.body.id.trim() : null;
    check(
      typeof id === "string" &&
        typeof pw === "string" &&
        pw.length <= 128 &&
        id.length <= 40,
    );
    const isAdmin = id === admin;
    const k = randomBytes(32).toString("hex"),
      now = Date.now();
    const bucket = digest(q.ip + "|" + id);
    const [attempts] = await rows(
      `with attempt as (
         insert into login_limits values($1,1,$2)
         on conflict(k) do update set
           tries=case when login_limits.until_ms<=$3 then 1 else login_limits.tries+1 end,
           until_ms=case when login_limits.until_ms<=$3 then $2 else login_limits.until_ms end
         returning tries,until_ms
       ) select attempt.*,s.pw from attempt left join students s on s.id=$4`,
      [bucket, now + 600000, now, isAdmin ? null : id],
    );
    if (attempts.tries > 10) {
      const seconds = Math.max(
        1,
        Math.ceil((Number(attempts.until_ms) - Date.now()) / 1000),
      );
      return r
        .set("Retry-After", String(seconds))
        .status(429)
        .json({ error: true, retryAfter: seconds });
    }
    const candidate = attempts.pw || (await adminHash());
    if (!(await argon.verify(candidate, pw)) || (!isAdmin && !attempts.pw))
      deny("credentials");

    let needsPassword = false;
    await db.transaction(async (tx) => {
      // Revalidate under lock so a concurrent password reset cannot issue a stale session.
      if (isAdmin) {
        if ((await adminHash(tx, true)) !== candidate) deny("credentials");
        await audit("로그인", "", tx);
      } else {
        const u = await get(id, tx);
        if (!u || u.pw !== candidate) deny("credentials");
        if (!u.active) deny("inactive");
        if (!demo && !period(Date.now())) deny("period");
        if (!allowed(u)) deny("expired");
        u.last = stamp();
        needsPassword = u.state !== "변경";
        u.first ||= u.last;
        await put(u, tx);
      }
      const issuedAt = Date.now();
      await tx.query(
        `with old as (delete from login_sessions where token=$1),
              cleared as (delete from login_limits where k=$2)
         insert into login_sessions values($3,$4,$5,$6,$6)`,
        [digest(q.token), bucket, digest(k), id, isAdmin, issuedAt],
      );
    });
    // Only expired rows, bounded per worker. Cleanup cannot fail a committed login.
    if (Date.now() >= cleanupAt) {
      const time = Date.now();
      cleanupAt = time + 60000;
      await db.query(
        `with expired as (
          delete from login_sessions where token in (
            select token from login_sessions where touched < $1 limit 250 for update skip locked
          )
        ) delete from login_limits where k in (
          select k from login_limits where until_ms < $2 limit 250 for update skip locked
        )`, [time - 3600000, time],
      ).catch(e => console.error("Session maintenance", e.code));
    }
    r.cookie("sid", k, {
      sameSite: "strict",
      httpOnly: true,
      secure: hosted,
    }).json({
      admin: isAdmin,
      needsPassword,
    });
  });
  app.use((q, r, next) => {
    check(q.s, 401);
    next();
  });
  app.post("/logout", async (q, r) => {
    await db.query("delete from login_sessions where token=$1", [
      digest(q.token),
    ]);
    if (q.s.admin) await audit("로그아웃");
    r.clearCookie("sid").json({});
  });
  app.get("/session-role", (q, r) => r.json({ admin: q.s.admin }));
  app.get("/panel", (q, r) => r.sendFile(__dirname + "/panel.html"));
  app.get("/admin-state", async (q, r) => {
    check(q.s.admin, 403);
    r.json({
      issued: Boolean(local),
      mustChange: false,
    });
  });
  function passwordError(reason) {
    throw Object.assign(new Error(), {status: 400, reason});
  }
  async function validateChange({pw, next, confirm}, id, currentHash) {
    if (!pw) passwordError("missingCurrent");
    if (!next) passwordError("missingNew");
    if (!confirm) passwordError("missingConfirm");
    if (![pw,next,confirm].every(v => typeof v === "string")) passwordError("policy");
    if (pw.length > 128 || !(await argon.verify(currentHash, pw))) passwordError("incorrect");
    if (next !== confirm) passwordError("mismatch");
    if (next === id) passwordError("identity");
    if (next === pw) passwordError("same");
    // Keep the existing sign-in input ceiling.
    if (next.length > 128) passwordError("policy");
  }
  app.post("/admin-password", limit, async (q, r) => {
    check(local && q.s.admin, 403);
    const { next } = q.body;
    const current = await adminHash();
    await validateChange(q.body, admin, current);
    const updated = await hash(next);
    await db.transaction(async (tx) => {
      check(await validSession(q, tx), 403);
      check((await adminHash(tx, true)) === current, 403);
      await tx.query(
        "update local_admin set pw=$1,must_change=false where id=$2",
        [updated, admin],
      );
      await audit("관리자 비밀번호 변경", "", tx);
      await invalidate(admin, tx);
    });

    r.clearCookie("sid").json({});
  });
  app.use("/manage", async (q, r, next) => {
    if (local && q.path === "/issue") check(false, 409);
    check(q.s.admin, 403);
    next();
  });
  // Temporary, admin-only, pinned, additive backfill of the original issued hash set.
  app.post("/manage/archive-issuance", limit, async (q,r) => {
    check(local && q.s.admin && typeof q.body.pw === "string",403);
    check(await argon.verify(await adminHash(), q.body.pw),403);
    const batch = JSON.stringify(q.body.batch);
    check(digest(batch) === "781559a73dedd8bf9daf44949e54a96cb262ea56310870c14c42006084a0baa1",403);
    const total = await db.transaction(async tx=>{
      check(await validSession(q, tx),401);
      await tx.query("create table if not exists initial_credentials(id text primary key references students(id) on delete cascade,encoded text not null)");
      await tx.query(`insert into initial_credentials(id,encoded)
        select s.id,t.pw from students s join json_to_recordset($1::json) as t(id text,pw text) on t.id=s.id
        on conflict(id) do nothing`,[batch]);
      const [result] = await rows(`select count(*)::int n from initial_credentials a
        join json_to_recordset($1::json) as t(id text,pw text) on t.id=a.id and a.encoded=t.pw`,[batch],tx);
      check(result.n===2000,409);
      await audit("최초 발급 해시 보관",String(result.n),tx);
      return result.n;
    });
    r.json({total});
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
            (await argon.verify(await adminHash(), q.body.pw)),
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
      check(await argon.verify(await adminHash(), q.body.pw), 403);
      const recovery = q.body.recover === true;
      const empty = async (tx) =>
        !(await rows("select id from students limit 1", [], tx)).length;
      const unused = async (tx) =>
        (
          await rows(
            "select count(*)::int as n from students where not (profile ? 'first') and not (profile ? 'assigned') and not (profile ? 'activated')",
            [],
            tx,
          )
        )[0].n === 2000;
      check(recovery ? await unused(db) : await empty(db), 409);
      await audit("최초 발급 요청", "2000명");
      const batch = await generate();
      check(await validSession(q), 401);
      await db.transaction(async (tx) => {
        if (recovery) {
          check(await unused(tx), 409);
          await tx.query(
            "update students s set pw=t.pw from json_to_recordset($1::json) as t(id text,pw text) where s.id=t.id",
            [JSON.stringify(batch.accounts)],
          );
          await audit("전원 미로그인 재발급", "2000명", tx);
        } else
          await tx.query(
            "insert into students(id,pw,profile) select id,pw,jsonb_build_object('state','최초','active',false,'marks',jsonb_build_array(),'done',jsonb_build_array()) from json_to_recordset($1::json) as t(id text,pw text)",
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
          (await argon.verify(await adminHash(), pw)),
        403,
      );
    await db.transaction(async (tx) => {
      for (const id of ids) {
        const u = await get(id, tx);
        check(u);
        const status = () =>
          [
            u.assigned || u.activated || u.active ? "배정" : "미배정",
            u.active ? "활성" : u.stopped ? "중지" : "비활성",
            u.state,
          ].join("/");
        const before = status();
        if (action === "배정") {
          u.assigned ||= stamp();
        } else if (action === "활성") {
          check(u.assigned || u.activated || u.active, 409);
          u.active = true;
          u.stopped = false;
          u.activated = stamp();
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
        await invalidate(id, tx);
      }
    });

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
    check(allowed(q.user), 401);
    next();
  });
  app.get("/me", (q, r) => r.json({ ...safe(q.user), demo }));
  app.post("/password", passwordLimit, async (q, r) => {
    const { next } = q.body;
    await validateChange(q.body, q.s.id, q.user.pw);
    const updated = await hash(next);
    const fresh = await db.transaction(async (tx) => {
      const u = await get(q.s.id, tx);
      check(allowed(u) && u.pw === q.user.pw && (await validSession(q, tx)), 403);
      u.pw = updated;
      const first = u.state === "최초";
      u.state = "변경";
      u.changed = stamp();
      u.initial ||= u.changed;
      delete u.until;
      await put(u, tx);
      await invalidate(q.s.id, tx);
      if (!first) return null;
      const token = randomBytes(32).toString("hex");
      await tx.query("insert into login_sessions values($1,$2,false,$3,$3)", [
        digest(token),
        q.s.id,
        Date.now(),
      ]);
      return token;
    });
    if (fresh)
      return r
        .cookie("sid", fresh, {
          sameSite: "strict",
          httpOnly: true,
          secure: hosted,
        })
        .json({ firstLogin: true });
    r.clearCookie("sid").json({});
  });
  app.use((q, r, next) => {
    check(q.user.state === "변경", 403);
    next();
  });
  app.post("/guide-start", async (q, r) => {
    await db.transaction(async (tx) => {
      const u = await get(q.s.id, tx);
      check(
        allowed(u) && u.state === "변경" && (await validSession(q, tx)),
        403,
      );
      u.guideStarted = true;
      await put(u, tx);
    });
    r.json({});
  });
  app.get("/progress", (q, r) =>
    r.json({
      progress: progress(q.user),
      type: data.types.find((x) => x.id === q.user.type)?.label,
      track: data.tracks.find((x) => x.id === q.user.track)?.label,
    }),
  );
  app.get("/learning-data.js", (q, r) =>
    r.type("js").send("window.SSAFY_LEARNING=" + JSON.stringify(data)),
  );
  for (const name of ["main.html", "guide.js", "app.js"])
    app.get("/" + name, (q, r) => r.sendFile(__dirname + "/" + name));
  app.post("/learn", async (q, r) => {
    const { kind, key, type, track } = q.body;
    check(!("id" in q.body), 403);
    await db.transaction(async (tx) => {
      const u = await get(q.s.id, tx);
      check(
        (await validSession(q, tx)) && allowed(u) && u.state === "변경",
        403,
      );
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
    r.status(err.status || 500).json({ error: true, reason: err.reason });
  });
  return { app, db };
}
module.exports = { create, period };
if (require.main === module) {
  process.umask(0o077);
  if (process.env.NODE_ENV === "production") throw Error("개발 전용");
  create("./private-db", process.env.DEMO === "1").then(({ app }) =>
    app.listen(3030, "127.0.0.1", () => console.log("http://127.0.0.1:3030")),
  );
}
