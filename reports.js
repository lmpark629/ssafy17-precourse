const Excel = require("exceljs"),
  { sheet } = require("./issue");
const k = (t) =>
  t
    ? new Date(+new Date(t) + 32400000)
        .toISOString()
        .slice(0, 19)
        .replace("T", " ")
    : "";
const rate = (n, d) => (d ? ((100 * n) / d).toFixed(1) + "%" : "해당 없음");
module.exports = ({
  app,
  rows,
  audit,
  catalog,
  data,
  eligible,
  step,
  file,
  check,
}) => {
  const label = (id) =>
    [...data.types, ...data.tracks].find((x) => x.id === id)?.label || "미선택";
  const name = (id) =>
    catalog.find((c) => c.key === id)?.name ||
    data.stages.find((s) => s.id === id?.split("/")[0])?.title ||
    "";
  app.post("/manage/audit", async (q, r) =>
    r.json(
      (
        await rows("select * from audit order by n desc limit 50 offset $1", [
          Number(q.body.page || 0) * 50,
        ])
      ).map((a) => ({
        시각: k(a.ts),
        관리자: a.actor,
        조치: a.action,
        대상: a.target,
      })),
    ),
  );
  app.post(["/manage/report", "/history"], async (q, r) => {
    const self = q.path === "/history",
      f = q.body;
    if (self)
      check(
        !q.s.admin &&
          (
            await rows(
              "select id from students where id=$1 and profile->>'state'='변경' and profile->>'active'='true'",
              [q.s.id],
            )
          ).length,
        403,
      );
    const id = self ? q.s.id : f.id || "",
      page = Number(f.page || 0),
      download = !self && f.download === true;
    check(typeof id === "string" && Number.isSafeInteger(page) && page >= 0);
    const start = f.from ? f.from + "T00:00:00+09:00" : "-infinity",
      end = f.to ? f.to + "T23:59:59.999999+09:00" : "infinity";
    const args = [id, start, end, f.content || ""];
    const where =
      "where ($1='' or id=$1) and ts between $2::timestamptz and $3::timestamptz and ($4='' or item=$4)" +
      (self ? "" : " and id <> 'ssafy17_student'");
    const stats = await rows(
      "select id,item,count(*) filter(where kind='클릭')::int clicks,min(ts) filter(where kind='클릭') first,max(ts) filter(where kind='클릭') last,max(ts) recent,max(ts) filter(where kind='완료') marked from events " +
        where +
        " group by id,item",
      args,
    );
    const map = new Map();
    for (const e of stats) {
      if (!map.has(e.id)) map.set(e.id, []);
      map.get(e.id).push(e);
    }
    const all = (
      await rows(
        "select id,profile from students where ($1='' or id=$1) and ($2::boolean or id <> 'ssafy17_student') order by id",
        [id, self],
      )
    ).map((a) => ({ ...a.profile, id: a.id }));
    const content = catalog.find((c) => c.key === f.content);
    const list = [];
    for (const u of all) {
      const n = +u.id.slice(-4),
        ev = map.get(u.id) || [],
        clicks = ev.filter((x) => x.clicks),
        target = catalog.filter((c) => eligible(u, c)),
        done = target.filter((c) => u.marks.includes(c.key)).length;
      const stages = data.stages.filter(
        (s) =>
          s.common.length ||
          s.byType?.[u.type]?.length ||
          s.byTrack?.[u.track]?.length,
      );
      const complete =
        !!u.type && stages.every((s) => u.done.includes(step(s, u)));
      const reason = !u.first
        ? "미로그인"
        : u.state === "재설정"
          ? "재설정 대기"
          : !u.initial
            ? "최초 미변경"
            : !u.type
              ? "미선택"
              : !clicks.length
                ? "미클릭"
                : !done && !complete
                  ? "완료 미체크"
                  : "";
      const row = {
        아이디: u.id,
        배정: u.assigned ? "배정" : "미배정",
        상태: u.active ? "활성" : u.stopped ? "중지" : "비활성",
        유형: label(u.type),
        트랙: label(u.track),
        로그인: u.first ? "로그인" : "미로그인",
        변경: u.state,
        활동: clicks.length ? "클릭" : "미클릭",
        배정일: k(u.assigned),
        활성일: k(u.activated),
        최초로그인: k(u.first),
        최근로그인: k(u.last),
        최초변경: k(u.initial),
        최근변경: k(u.changed),
        초기화: k(u.reset),
        대상: target.length,
        고유클릭: clicks.length,
        누적클릭: clicks.reduce((a, b) => a + b.clicks, 0),
        완료: done,
        미완료: target.length - done,
        콘텐츠진행률: rate(done, target.length),
        전체단계: complete ? "완료" : "진행 전·중",
        최근활동: k(Math.max(0, ...ev.map((e) => +e.recent))),
      };
      if (
        !self &&
        ((f.search && !u.id.includes(f.search)) ||
          n < +f.min ||
          n > +(f.max || 2000) ||
          (f.ids?.length && !f.ids.includes(u.id)) ||
          (content && (!u.active || !eligible(u, content))) ||
          ["배정", "상태", "유형", "트랙", "로그인", "변경", "활동"].some(
            (key) => f[key] && row[key] !== f[key],
          ))
      )
        continue;
      list.push({ u, row, reason, ev });
    }
    if (f.sort)
      list.sort(
        (a, b) =>
          String(a.row[f.sort]).localeCompare(String(b.row[f.sort]), "ko", {
            numeric: true,
          }) * (f.desc ? -1 : 1),
      );
    const active = list.filter((a) => a.u.active && a.u.assigned),
      count = (fn) => active.filter(fn).length;
    const clicked = count((a) => a.row.누적클릭),
      assigned = list.filter((a) => a.u.assigned).length;
    const summary = {
      조회계정: list.length,
      배정: assigned,
      미배정: list.length - assigned,
      활성: active.length,
      비활성: list.length - active.length,
      중지: list.filter((a) => a.u.stopped).length,
      로그인: count((a) => a.u.first),
      미로그인: count((a) => !a.u.first),
      최초변경: count((a) => a.u.initial),
      미변경: count((a) => !a.u.initial),
      재설정대기: count((a) => a.u.state === "재설정"),
      미선택: count((a) => !a.u.type),
      클릭: clicked,
      미클릭: active.length - clicked,
      클릭참여율: rate(clicked, active.length),
      전체단계완료: count((a) => a.row.전체단계 === "완료"),
      활성클릭수: active.reduce((s, a) => s + a.row.누적클릭, 0),
      조회계정클릭수: list.reduce((s, a) => s + a.row.누적클릭, 0),
    };
    for (const t of [...data.types, ...data.tracks]) {
      const group = active.filter((a) => [a.u.type, a.u.track].includes(t.id));
      summary[t.label + " 클릭/대상"] =
        group.filter((a) => a.row.누적클릭).length + "/" + group.length;
    }
    const items = catalog
      .filter(
        (c) => (!content || content === c) && (!self || eligible(all[0], c)),
      )
      .map((c) => {
        const group = (id ? list : active).filter((a) => eligible(a.u, c)),
          events = group.flatMap((a) => a.ev.filter((e) => e.item === c.key)),
          hits = events.filter((e) => e.clicks),
          done = group.filter((a) => a.u.marks.includes(c.key)).length;
        return {
          코드: c.key,
          단계: c.title,
          콘텐츠: c.name,
          대상: c.target === "common" ? "공통" : label(c.target),
          인원: group.length,
          클릭: hits.length,
          미클릭: group.length - hits.length,
          횟수: hits.reduce((s, e) => s + e.clicks, 0),
          직접완료: done,
          클릭률: rate(hits.length, group.length),
          완료율: rate(done, group.length),
          ...(id
            ? {
                최초클릭: k(hits[0]?.first),
                최근클릭: k(hits[0]?.last),
                최근완료기록: k(events[0]?.marked),
              }
            : {}),
        };
      });
    const ids = list.map((a) => a.u.id);
    const events =
      id || download
        ? (
            await rows(
              "select * from events " +
                where +
                " and id=any($5::text[]) order by n desc " +
                (download ? "" : "limit 50 offset " + page * 50),
              [...args, ids],
            )
          ).map((e) => ({
            아이디: e.id,
            유형: label(e.typ),
            트랙: label(e.track),
            단계: catalog.find((c) => c.key === e.item)?.title || "",
            콘텐츠: name(e.item),
            활동: e.kind,
            일시: k(e.ts),
          }))
        : [];
    const daily = self
      ? []
      : await rows(
          `select to_char(ts at time zone 'Asia/Seoul','YYYY-MM-DD') as "날짜", count(distinct id)::int as "인원",count(*)::int as "활동" from events ` +
            where +
            " and id=any($5::text[]) group by 1 order by 1 desc",
          [...args, ids],
        );
    const users = list.map((a) => a.row);
    if (download) {
      const conditions =
        [
          "from",
          "to",
          "search",
          "min",
          "max",
          "content",
          "id",
          "배정",
          "상태",
          "유형",
          "트랙",
          "로그인",
          "변경",
          "활동",
        ]
          .filter((k) => f[k] && /^[a-zA-Z0-9_가-힣 .-]{1,40}$/.test(f[k]))
          .map((k) => k + "=" + f[k])
          .join(", ") + (f.ids?.length ? " 선택 " + f.ids.length + "명" : "");
      await audit("엑셀 요청", conditions || "전체");
      const b = new Excel.Workbook();
      sheet(
        b,
        "전체 요약",
        Object.entries({
          조회조건: conditions || "전체",
          기준일: k(Date.now()),
          기간: (f.from || "처음") + " ~ " + (f.to || "현재"),
          기준: "클릭과 활동은 조회 기간, 계정과 완료는 현재 상태. 참여율은 배정·활성 기준",
          분류: "미로그인→재설정→최초 미변경→미선택→미클릭→완료 미체크 순으로 한 번만 분류",
          ...summary,
        }).map(([지표, 값]) => ({ 지표, 값 })),
      );
      sheet(b, "교육생별 현황", users);
      sheet(b, "학습 활동 이력", events);
      sheet(b, "콘텐츠별 현황", items);
      sheet(
        b,
        "미참여 교육생",
        active
          .filter((a) => a.reason)
          .map((a) => ({ ...a.row, 사유: a.reason })),
      );
      sheet(b, "일자별 활동", daily);
      const mode = Number(f.sheet || 0);
      check(Number.isInteger(mode) && mode >= 0 && mode <= 5);
      const title = mode ? b.getWorksheet(mode).name : "사전학습_전체현황";
      if (mode)
        for (const s of [...b.worksheets])
          if (s.id !== mode && s.id !== 1) b.removeWorksheet(s.id);
      const buf = await b.xlsx.writeBuffer();
      await audit(
        "학습 엑셀",
        ids.length + "명 " + (f.from || "") + "~" + (f.to || ""),
      );
      return file(r, title, buf);
    }
    if (id && !self) await audit("상세 조회", id);
    r.json({
      users: id ? users : users.slice(50 * page, 50 * page + 50),
      summary,
      items,
      events,
      daily,
      total: list.length,
    });
  });
};
