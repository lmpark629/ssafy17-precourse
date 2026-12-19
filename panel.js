(async () => {
  const me = await fetch("/me");
  if (me.status === 401) return location.replace("/");
  const admin = me.status === 403,
    u = admin ? null : await me.json();
  const { issued } = admin ? await api("/admin-state") : {};
  if (issued) {
    $("#issue").hidden = true;
    $("#recover").closest("label").hidden = true;
    $("#admin details p").textContent =
      "발급 파일로 등록된 계정입니다. 활성화 전에 대상자를 확인하세요. 비밀번호 초기화와 엑셀 다운로드에는 관리자 재인증이 필요합니다.";
  }
  const esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
  let page = 0,
    id = "",
    logs = false,
    sort = "",
    desc = false,
    filters = {};
  $("h1").textContent = admin ? "사전학습 관리" : u.id + " · 마이페이지";
  pose(
    $(".intro img"),
    admin
      ? "code"
      : u.state === "최초"
        ? "excited"
        : u.state === "재설정"
          ? "notice"
          : "heart",
  );
  $("#admin").hidden = !admin;
  $("#password").hidden = admin;
  if (issued) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "button";
    toggle.textContent = "관리자 비밀번호 변경";
    toggle.onclick = () => {
      $("#password").hidden = !$("#password").hidden;
    };
    $("#password").before(toggle);
  }
  $("#password").onsubmit = async (e) => {
    e.preventDefault();
    await api(
      admin ? "/admin-password" : "/password",
      Object.fromEntries(new FormData(e.target)),
    );
    alert("변경되었습니다. 새 비밀번호로 로그인하세요.");
    location.replace(admin ? "/admin" : "/");
  };
  if (!admin && u.state !== "변경") {
    $("h1").textContent =
      u.state === "최초" ? "첫 로그인 · 비밀번호 설정" : "비밀번호 재설정";
    return;
  }
  $("#resume").hidden = admin;
  $("#study").hidden = false;
  const choices = {
    배정: ["배정", "미배정"],
    상태: ["활성", "비활성", "중지"],
    유형: ["전공", "비전공", "미선택"],
    트랙: ["AI Application Track", "Physical AI Track", "미선택"],
    로그인: ["로그인", "미로그인"],
    변경: ["최초", "변경", "재설정"],
    활동: ["클릭", "미클릭"],
  };
  $("#options").innerHTML = Object.entries(choices)
    .map(
      ([key, values]) =>
        '<select name="' +
        key +
        '" aria-label="' +
        key +
        '"><option value="">' +
        key +
        " 전체</option>" +
        values.map((v) => "<option>" + v + "</option>").join("") +
        "</select>",
    )
    .join("");
  function table(title, rows, select = false) {
    const head = "<h2>" + esc(title) + "</h2>";
    if (!rows.length) return head + "<p>기록이 없습니다.</p>";
    return (
      head +
      '<div class="scroll"><table><thead><tr>' +
      (select ? "<th>선택</th>" : "") +
      Object.keys(rows[0])
        .map(
          (k) =>
            "<th>" +
            (select
              ? '<button data-sort="' + esc(k) + '">' + esc(k) + "</button>"
              : esc(k)) +
            "</th>",
        )
        .join("") +
      "</tr></thead><tbody>" +
      rows
        .map(
          (row) =>
            "<tr>" +
            (select
              ? '<td><input type="checkbox" aria-label="' +
                esc(row.아이디) +
                '" value="' +
                esc(row.아이디) +
                '"></td>'
              : "") +
            Object.entries(row)
              .map(
                ([k, v]) =>
                  "<td>" +
                  (select && k === "아이디"
                    ? '<button data-id="' + esc(v) + '">' + esc(v) + "</button>"
                    : esc(v) || "—") +
                  "</td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table></div>"
    );
  }
  function params() {
    return {
      ...(id ? {} : filters),
      ...Object.fromEntries(new FormData($("#dates"))),
      id,
      page,
      sort,
      desc,
    };
  }
  async function show() {
    const detail = !admin || id;
    const d = logs
      ? {}
      : await api(admin ? "/manage/report" : "/history", params());
    if (!admin)
      pose(
        $(".intro img"),
        d.users[0]?.전체단계 === "완료" ? "graduate" : "heart",
      );
    const rows = logs
      ? await api("/manage/audit", { page })
      : detail
        ? d.events
        : d.users;
    $("#metrics").innerHTML =
      logs || detail
        ? ""
        : '<h2>조회 현황 · 참여 지표는 배정 및 활성 기준</h2><div class="stats">' +
          Object.entries(d.summary)
            .map(
              ([k, v]) =>
                "<div>" + esc(k) + "<strong>" + esc(v) + "</strong></div>",
            )
            .join("") +
          "</div>";
    $("#result").innerHTML =
      (!logs && detail ? table("계정과 학습 현황", d.users) : "") +
      table(
        logs
          ? "관리자 감사 로그"
          : detail
            ? "나의 활동 기록".replace("나의", id || "나의")
            : "교육생 " + d.total + "명 · 아이디로 상세 보기",
        rows,
        !logs && !detail,
      );
    $("#extra").innerHTML = logs
      ? ""
      : table("자료별 현황", d.items) +
        (admin && !detail ? table("일자별 활동", d.daily) : "");
    if (!logs && $("[name=content]").length === 1)
      for (const c of d.items)
        $("[name=content]").add(new Option(c.콘텐츠, c.코드));
    $("#prev").disabled = !page;
    $("#next").disabled =
      rows.length < 50 || (!logs && !detail && (page + 1) * 50 >= d.total);
    $("#page").textContent = page + 1;
    $("#actions").hidden = !!(detail || logs);
  }
  const reset = () => {
    page = 0;
    return show();
  };
  $("#prev").onclick = () => {
    page--;
    return show();
  };
  $("#next").onclick = () => {
    page++;
    return show();
  };
  $("#result").onclick = (e) => {
    const a = e.target.dataset;
    if (a.id) {
      id = a.id;
      return reset();
    }
    if (a.sort) {
      sort = a.sort;
      desc = !desc;
      return reset();
    }
  };
  $("#filters").onsubmit = (e) => {
    e.preventDefault();
    filters = Object.fromEntries(new FormData(e.target));
    id = "";
    logs = false;
    return reset();
  };
  $("#filters").onreset = () => {
    filters = {};
    $("#dates").reset();
    id = "";
    logs = false;
    return reset();
  };
  $("#dates").onsubmit = (e) => {
    e.preventDefault();
    logs = false;
    return reset();
  };
  $("#logs").onclick = () => {
    logs = true;
    return reset();
  };
  $("#back").onclick = () => {
    logs = false;
    id = "";
    return reset();
  };
  const boxes = () => [...document.querySelectorAll("#result input")];
  const ids = () =>
    boxes()
      .filter((b) => b.checked)
      .map((b) => b.value);
  $("#actions").onclick = async (e) => {
    if (e.target.tagName !== "BUTTON") return;
    if (e.target.id === "all") {
      const checked = boxes().some((b) => !b.checked);
      boxes().forEach((b) => (b.checked = checked));
      return;
    }
    const action = e.target.textContent,
      selected = ids(),
      resetting = action === "초기화";
    if (!selected.length || (resetting && selected.length !== 1))
      return alert("대상을 선택하세요. 초기화는 한 명씩 가능합니다.");
    if (
      !confirm(
        selected.join(", ") +
          " 계정을 " +
          action +
          "하시겠습니까?" +
          (resetting
            ? " 별도 본인 확인을 마쳤으며 아이디와 같은 비밀번호가 24시간 허용됩니다. 즉시 변경하도록 안내하세요."
            : ""),
      )
    )
      return;
    const pw = $("#reauth").value;
    $("#reauth").value = "";
    await api("/manage/change", {
      action,
      ids: selected,
      verified: resetting,
      pw: resetting ? pw : "",
    });
    await show();
  };
  $("#issue").onclick = async (e) => {
    const recover = $("#recover").checked;
    if (
      recover &&
      !confirm("이전 2,000개 비밀번호가 모두 무효화됩니다. 진행하시겠습니까?")
    )
      return;
    if (
      !confirm(
        "미배정 계정 2,000개를 발급합니다. 파일을 안전한 곳에 저장하세요.",
      )
    )
      return;
    const pw = $("#reauth").value;
    $("#reauth").value = "";
    e.target.disabled = true;
    e.target.textContent = "계정 생성 중…";
    try {
      await api("/manage/issue", { pw, recover }, true);
      await reset();
    } finally {
      e.target.disabled = false;
      e.target.textContent = "최초 발급 엑셀";
    }
  };
  for (const mode of ["export", "full", "selected"])
    $("#" + mode).onclick = () => {
      if (mode === "selected" && !ids().length)
        return alert("계정을 선택하세요.");
      const pw = $("#reauth").value;
      if (!pw) {
        $("#admin details").open = true;
        $("#reauth").focus();
        return alert(
          "관리자 재인증에 비밀번호를 입력한 뒤 다시 다운로드해 주세요.",
        );
      }
      $("#reauth").value = "";
      return api(
        "/manage/report",
        {
          pw,
          ...(mode === "full" ? {} : params()),
          ids: mode === "selected" ? ids() : [],
          sheet: $("#sheet").value,
          download: true,
        },
        true,
      );
    };
  await show();
})();
