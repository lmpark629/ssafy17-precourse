(async () => {
  const { admin } = await api("/session-role");
  const u = admin ? null : await api("/me");
  const { issued } = admin ? await api("/admin-state") : {};
  if (issued) {
    $("#issue").hidden = true;
    $("#recover").closest("label").hidden = true;
    $("#admin details p").textContent =
      "발급 파일로 등록된 계정입니다. 신규 계정은 배정한 후 활성화하세요. 비밀번호 초기화와 엑셀 다운로드에는 관리자 재인증이 필요합니다.";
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
  $("h1").textContent = admin ? "사전학습 관리" : u.id + " · MY PAGE";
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
  const form = $("#password");
  if (!admin) {
    for (const input of form.querySelectorAll('input[type="password"]')) {
      const label = input.parentElement;
      const name = label.textContent.trim();
      label.htmlFor = input.id = "password-" + input.name;
      const field = document.createElement("div");
      field.className = "password-field";
      const eye = document.createElement("button");
      eye.type = "button";
      eye.className = "panel-eye";
      eye.innerHTML = `<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
              <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3L21 21"/>
            </svg>`;
      const reveal = visible => {
        input.type = visible ? "text" : "password";
        eye.setAttribute("aria-label", name + (visible ? " 숨기기" : " 보기"));
        eye.setAttribute("aria-pressed", String(visible));
      };
      reveal(false);
      eye.onclick = () => reveal(input.type === "password");
      form.addEventListener("reset", () => reveal(false));
      window.addEventListener("pagehide", () => reveal(false));
      label.after(field);
      field.append(input, eye);
    }
  }
  const messages = {
    missingCurrent: ["pw", "현재 비밀번호를 입력해 주세요."],
    missingNew: ["next", "새 비밀번호를 입력해 주세요."],
    missingConfirm: ["confirm", "새 비밀번호를 다시 입력해 주세요."],
    incorrect: ["pw", "현재 비밀번호가 일치하지 않습니다. 다시 입력해 주세요."],
    mismatch: ["confirm", "새 비밀번호와 비밀번호 확인 값이 일치하지 않습니다."],
    identity: ["next", "아이디와 동일한 비밀번호는 사용할 수 없습니다."],
    same: ["next", "현재 비밀번호와 다른 비밀번호를 설정해 주세요."],
    policy: ["next", "비밀번호 설정 조건을 충족하지 않습니다. 조건을 확인해 주세요."],
    failed: ["pw", "비밀번호 변경에 실패했습니다. 잠시 후 다시 시도해 주세요."],
    success: [null, "비밀번호가 정상적으로 변경되었습니다."]
  };
  function notify(reason, redirect) {
    const [name, message] = Object.hasOwn(messages, reason) ? messages[reason] : messages.failed;
    const dialog = $("#feedback");
    $("#feedback-message").textContent = message;
    dialog.onclose = () => {
      if (redirect) location.replace(redirect);
      else if (name) form.elements[name].focus();
    };
    dialog.showModal();
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    if (!values.pw) return notify("missingCurrent");
    if (!values.next) return notify("missingNew");
    if (!values.confirm) return notify("missingConfirm");
    const submit = form.querySelector("button:not([type=button])");
    submit.disabled = true;
    try {
      const result = await api(admin ? "/admin-password" : "/password", values);
      form.reset();
      notify("success", admin ? "/admin" : "/");
    } catch (err) {
      notify(err.status === 400 ? err.reason : "failed", err.status === 401 ? "/" : null);
    } finally {
      submit.disabled = false;
    }
  };
  if (admin) {
    $(".topbar-inner").insertAdjacentHTML("afterbegin","<strong>SSAFY 17기</strong>");

  }
  document.title = $("h1").textContent + " | SSAFY 17기";

  if (!admin) {
    studentNav("panel");
    const { progress, type, track } = await api("/progress");
    const box = $("#my-progress");
    box.innerHTML = `<p class="my-choice">${type ? esc(type) + " · " + esc(track) : "학습 로드맵에서 합격 유형과 트랙을 선택해 주세요."}</p>
    <div class="rates">${progress
      .map(({ kind, total, completed, percent }) => {
        const label =
          kind === "required" ? "필수학습 이수율" : "자율학습 이수율";
        return `<article><h2>${label}</h2>${total ? `<strong>${percent}%</strong><progress aria-label="${label}" max="${total}" value="${completed}"></progress><p>${completed} / ${total}개 학습 완료</p>` : "<p>해당 없음</p>"}</article>`;
      })
      .join(
        "",
      )}</div><p>직접 학습 완료를 체크한 콘텐츠로 계산한 자기 점검용 지표입니다. 외부 사이트의 실제 이수 여부나 분반테스트 성적과는 무관합니다.</p>`;
    box.hidden = false;
    const details = document.createElement("details");
    details.innerHTML = "<summary>비밀번호 변경</summary>";
    box.after(details);
    details.append($("#password"));
    details.addEventListener("toggle", () => {
      if (!details.open) form.querySelectorAll('.panel-eye[aria-pressed="true"]').forEach(button => button.click());
    });

    return;
  }
  $("#study").hidden = false;
  const choices = {
    배정: ["배정", "미배정"],
    상태: ["활성", "비활성", "중지"],
    유형: ["SW전공", "SW비전공", "미선택"],
    트랙: ["AI Application Track", "Physical AI Track", "미선택"],
    로그인: ["로그인", "미로그인"],
    변경: ["최초", "변경", "복원", "재설정"],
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
    const detail = Boolean(id);
    const d = logs ? {} : await api("/manage/report", params());
    const rows = logs
      ? await api("/manage/audit", { page })
      : detail
        ? d.events
        : d.users;
    $("#metrics").innerHTML =
      logs || detail
        ? ""
        : '<h2>조회 현황 · 참여 지표는 활성 계정 기준</h2><div class="stats">' +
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
            ? id + " 활동 기록"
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
            ? " 본인 확인을 마쳤으며 해당 계정의 최초 발급 비밀번호로 복원합니다. 기존 세션은 종료됩니다."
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
