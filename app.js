(async () => {
  "use strict";

  const data = window.SSAFY_LEARNING;
  const main = document.querySelector("main");
  const preview = location.protocol === "file:";
  if (!data) throw Error("Missing learning-data.js");
  if (preview) {
    let index = 0;
    for (const stage of data.stages) {
      for (const items of [
        stage.common,
        ...Object.values(stage.byType || {}),
        ...Object.values(stage.byTrack || {}),
      ]) {
        for (const item of items) {
          for (const link of item.links) link.key = "c" + index++;
        }
      }
    }
    document
      .querySelectorAll(".topbar-links a,#logout")
      .forEach((el) => el.remove());
    const note = document.createElement("p");
    note.className = "preview-note";
    note.textContent =
      "미리보기에서는 새로고침하거나 창을 닫으면 학습 기록이 초기화돼요.";
    main.before(note);
  }
  const screens = ["type", "track", "roadmap", "complete"];
  const screenNames = ["합격 유형", "합격 트랙", "학습 로드맵", "학습 완료"];
  const kindNames = {
    required: "필수학습",
    optional: "자율학습",
    reference: "참고 자료",
  };
  const downloadUrls = new Map();
  const sourceType = (id) => data.types.find((type) => type.id === id);
  const sourceTrack = (id) => data.tracks.find((track) => track.id === id);
  const validChoice = (choice) =>
    Boolean(
      sourceType(choice?.type)?.tracks.includes(choice?.track) &&
      sourceTrack(choice.track),
    );
  const stored = preview
    ? { choice: null, done: [], marks: [] }
    : await api("/me");
  stored.done = new Set(stored.done);
  const marks = new Set(stored.marks);
  const send = (kind, key) =>
    preview ? Promise.resolve() : api("/learn", { kind, key, ...choice });
  let choice = stored.choice;
  let draft = { ...choice };
  let done = stored.done;
  let screen =
    choice && ["roadmap", "complete"].includes(stored.screen)
      ? stored.screen
      : "home";
  let openSteps = new Set();
  let savedScroll = 0;
  if (screen === "complete" && !allComplete()) screen = "roadmap";

  function html(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[character],
    );
  }

  function stages() {
    return data.stages.filter(
      (stage) =>
        stage.common.length ||
        stage.byType?.[choice.type]?.length ||
        stage.byTrack?.[choice.track]?.length,
    );
  }

  function stepKey(stage) {
    return [
      stage.id,
      stage.byType ? choice.type : "",
      stage.byTrack ? choice.track : "",
    ].join("/");
  }

  function allComplete() {
    const current = choice ? stages() : [];
    return (
      current.length > 0 && current.every((stage) => done.has(stepKey(stage)))
    );
  }

  function stepper() {
    const current = screens.indexOf(screen);
    return `<nav class="stepper" aria-label="사전학습 단계"><ol>${screenNames
      .map(
        (name, index) => `
    <li class="${index === current ? "current" : ""} ${index < current ? "past" : ""}"${index === current ? ' aria-current="step"' : ""}>
      <span aria-hidden="true">${index < current ? "✓" : index + 1}</span>${name}
    </li>`,
      )
      .join("")}</ol></nav>`;
  }

  function character(pose, alt, className = "") {
    return `<img class="character ${className}" src="assets/${pose}.png" alt="${html(alt)}" decoding="async">`;
  }

  function selection() {
    const isType = screen === "type";
    const field = isType ? "type" : "track";
    const options = isType
      ? data.types
      : data.tracks.filter(({ id }) =>
          sourceType(draft.type)?.tracks.includes(id),
        );
    const heading = isType
      ? "어떤 유형으로 합격하셨나요?"
      : "어떤 트랙으로 합격하셨나요?";
    return `${stepper()}<section class="selection" aria-labelledby="title">
    <div class="selection-copy">
      <h1 id="title" tabindex="-1">${heading}</h1>
      <p>${isType ? "합격하신 유형을 선택하면 나에게 맞는 사전학습을 안내해 드려요." : "합격하신 트랙을 선택해 주세요."}</p>
      <form id="selection-form">
        <fieldset class="option-grid">
          <legend class="visually-hidden">${isType ? "합격 유형" : "합격 트랙"}</legend>
          ${options
            .map(
              (option) => `<label class="option">
            <input type="radio" name="${field}" value="${html(option.id)}"${draft[field] === option.id ? " checked" : ""}>
            <span class="option-face">
              <span class="option-marker" aria-hidden="true">✓</span>
              <strong>${html(option.label)}</strong>
              <small>${html(option.detail)}</small>
            </span>
          </label>`,
            )
            .join("")}
        </fieldset>
        <div class="actions">
          <button class="button secondary" type="button" data-action="${isType ? "cancel-edit" : "back-type"}"><span aria-hidden="true">←</span> 이전</button>
          <button class="button primary" id="next" type="submit"${options.some(({ id }) => id === draft[field]) ? "" : " disabled"}>${isType ? "다음" : "나의 학습 로드맵 확인하기"} <span aria-hidden="true">→</span></button>
        </div>
      </form>
    </div>
    <div class="selection-art">${character(isType ? "question" : "idea", isType ? "물음표를 띄우고 고민하는 쌓피" : "전구와 함께 아이디어를 떠올린 쌓피")}</div>
  </section>`;
  }

  const glyphs = {
    range:
      '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 10h8m-8 4h8"/>',
    book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
    video:
      '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9v6l5-3z" fill="currentColor"/>',
    code: '<path d="m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18"/>',
    problem:
      '<rect x="4" y="4" width="16" height="17" rx="3"/><path d="M9 3h6v4H9zM8 14l3 3 5-6"/>',
    external:
      '<path d="M14 3h7v7M21 3 11 13m-1-9H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-5"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5"/>',
    box: '<rect x="3" y="3" width="18" height="18" rx="3"/>',
    check: '<path d="m4 12 5 5 11-11"/>',
    info: '<circle cx="12" cy="12" r="10" fill="currentColor"/><path stroke="white" stroke-width="2.6" d="M12 11v6m0-10v.2"/>',
  };
  function glyph(name) {
    return `<svg class="study-icon" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">${glyphs[name]}</svg>`;
  }
  function resource(link, stage) {
    let href = link.url,
      attr = 'target="_blank" rel="noopener noreferrer"';
    const filename = link.download;
    if (filename && Object.hasOwn(data.downloads, filename)) {
      if (!downloadUrls.has(filename))
        downloadUrls.set(
          filename,
          URL.createObjectURL(
            new Blob([data.downloads[filename]], {
              type: "text/plain;charset=utf-8",
            }),
          ),
        );
      href = downloadUrls.get(filename);
      attr = `download="${html(filename)}"`;
    } else if (!/^https?:\/\//i.test(href)) return "";
    const icon = filename
      ? "download"
      : /youtu\.be|youtube\.com|영상/i.test(href + " " + link.label)
        ? "video"
        : stage.id === "algorithms"
          ? "problem"
          : /chatgpt\.com|gemini\.google|claude\.ai/.test(href)
            ? "code"
            : "book";
    return `<a class="resource" data-link="${html(link.key)}" href="${html(href)}" ${attr}>${glyph(icon)}<span>${html(link.label)}&nbsp;${glyph(filename ? "download" : "external")}<span class="visually-hidden">${filename ? " 다운로드" : " 새 탭"}</span></span></a>`;
  }
  function markLabel(on) {
    return glyph(on ? "check" : "box") + (on ? "학습 완료됨" : "학습 완료");
  }
  function studyRow(unit, stage) {
    const on = marks.has(unit.key);
    const link = unit.local
      ? `<span class="resource">${glyph(unit.local)}${html(unit.label)}</span>`
      : resource(unit, stage);
    return `<div class="learning-unit">${link}<button type="button" class="mark" data-mark="${html(unit.key)}" aria-pressed="${on}" title="${on ? "완료 취소" : "학습 완료"}">${markLabel(on)}</button></div>`;
  }
  function subjectCard(item, stage) {
    const title = item.title.split(" · ")[0];
    const scope = [],
      notes = [];
    for (const line of item.lines) {
      if (
        /^(SW Expert Academy에서|필수 콘텐츠가 어렵다면|복습이 필요하면|후기에는)/.test(
          line,
        )
      )
        notes.push(line);
      else scope.push(line);
    }
    if (!scope.length)
      scope.push(
        [...new Set(item.links.map((l) => l.label.split(" · ")[0]))].join(
          ", ",
        ) || title,
      );
    const units = item.links.length
      ? item.links
      : item.unitKey
        ? [
            {
              key: item.unitKey,
              label: title,
              local: item.unitKey === "unit-ai-garden" ? "code" : "book",
            },
          ]
        : [];
    return `<section class="subject-card">
      <h4>${html(title)}</h4>
      <div class="subject-body">
        <div class="subject-scope">
          <h5>${glyph("range")}학습 범위</h5>
          <ul>${scope.map((line) => `<li>${html(line)}</li>`).join("")}</ul>
          ${notes.map((note) => `<p class="scope-note">${html(note)}</p>`).join("")}
          ${item.notice ? `<p class="scope-alert">${html(item.notice)}</p>` : ""}
        </div>
        <div class="subject-resources">
          <h5>${glyph("book")}학습 자료 및 완료 체크</h5>
          ${units.map((unit) => studyRow(unit, stage)).join("")}
        </div>
      </div>
    </section>`;
  }
  function stageMaterials(stage) {
    const items = [
      ...stage.common,
      ...(stage.byType?.[choice.type] || []),
      ...(stage.byTrack?.[choice.track] || []),
    ];
    return Object.entries(kindNames)
      .map(([kind, label]) => {
        const matches = items.filter((item) => item.kind === kind);
        if (!matches.length) return "";
        const exam = stage.id === "languages" && kind === "required";
        return `<section class="materials-group" data-kind="${kind}">
        <h3>${label}</h3>
        ${exam ? `<aside class="scope-exam">${glyph("info")}<strong>분반테스트 출제 범위</strong><span>STEP 2의 필수학습에 해당하는 아래 범위를 학습해 주세요.</span></aside>` : ""}
        ${matches.map((item) => subjectCard(item, stage)).join("")}
      </section>`;
      })
      .join("");
  }
  function stagePose(stage) {
    return (
      { thinking: "read", languages: "code", algorithms: "idea", ai: "stars" }[
        stage.id
      ] || stage.image
    );
  }
  function updateProgress() {
    const active = stages();
    const completed = active.filter((stage) => done.has(stepKey(stage))).length;
    const percent = active.length
      ? Math.round((100 * completed) / active.length)
      : 0;
    document.querySelector("#progress-text").textContent =
      `전체 ${active.length}개 중 ${completed}개 학습 완료 · ${percent}%`;
    const bar = document.querySelector("#progress-bar");
    const next = active.find((stage) => !done.has(stepKey(stage)));
    const [face, title, detail] = !next
      ? [
          "best",
          "모든 단계를 마쳤어요!",
          "다시 보고 싶은 자료는 아래에서 언제든 열어 보세요.",
        ]
      : completed === 0
        ? marks.size
          ? [
              "stars",
              "자료에 완료 표시를 남겼어요!",
              "단계 학습을 마치면 단계 완료도 체크해 주세요.",
            ]
          : ["journey", ...data.copy.guide]
        : completed === active.length - 1
          ? [
              "best",
              "이제 한 단계 남았어요!",
              next.title + "까지 차근차근 마쳐 볼까요?",
            ]
          : percent >= 50
            ? [
                "jump",
                "벌써 절반 이상 마쳤어요!",
                "다음은 ‘" + next.title + "’ 단계예요.",
              ]
            : [
                "cheer",
                "첫 단계를 마쳤어요!",
                "이어서 ‘" + next.title + "’ 단계를 살펴보세요.",
              ];
    pose($(".study-guide img"), face);
    $(".study-guide strong").textContent = title;
    $(".study-guide span").textContent = detail;
    bar.value = completed;
    bar.max = Math.max(1, active.length);
  }

  function roadmap() {
    const active = stages();
    return `${stepper()}
    <section class="roadmap-header" aria-labelledby="title">
      <div>
        <h1 id="title" tabindex="-1">나의 사전학습 로드맵</h1>
        <div class="selection-summary"><span>${html(sourceType(choice.type).label)}</span><span>${html(sourceTrack(choice.track).label)}</span><button type="button" class="text-button" data-action="edit">선택 수정</button></div>
      </div>
      <div class="progress-box">
        <strong>단계별 진행률</strong>
        <progress id="progress-bar" aria-label="단계별 진행률" max="1" value="0"></progress>
        <p id="progress-text" role="status"></p>
      </div>
    </section>
    <aside class="guide study-guide">
      ${character("journey", "가방을 메고 길을 나서는 쌓피")}
      <p aria-live="polite"><strong></strong><br><span></span></p>
      <button type="button" class="button secondary small" data-action="rest">잠깐 쉬기</button>
      <dialog class="rest" aria-labelledby="rest-title">
      <form method="dialog"><img src="assets/tired.png" alt="잠시 쉬는 쌓피">
      <h2 id="rest-title">잠깐 눈을 쉬게 해 주세요</h2>
      <p>창밖을 바라보고 굳은 어깨를 가볍게 풀어 보세요.</p>
      <div><button type="button" data-break="coffee">물 한 잔</button><button type="button" data-break="meal">식사 시간</button></div>
      <button class="button primary">이어서 학습하기</button></form></dialog>
    </aside>
    <ol class="timeline" aria-label="권장 학습 순서">${active
      .map((stage, index) => {
        const key = stepKey(stage);
        const checked = done.has(key);
        const number = String(index + 1).padStart(2, "0");
        const topic = stage.byTrack
          ? sourceTrack(choice.track).label
          : stage.byType
            ? `${sourceType(choice.type).label} 대상`
            : "공통 학습";
        return `<li class="timeline-item${checked ? " done" : ""}">
        <span class="timeline-node" aria-hidden="true">${checked ? "✓" : number}</span>
        <article class="stage-card">
          <div class="stage-summary">
            <div>
              <div class="stage-meta"><span>STEP ${number}</span><span>${html(topic)}</span>${stage.hours ? `<span>${html(stage.hours)}시간</span>` : ""}</div>
              <h2>${html(stage.title)}</h2>
              <p>${html(stage.description)}</p>
            </div>
            ${character(checked ? "finish" : stagePose(stage), poseAlt[checked ? "finish" : stagePose(stage)])}
          </div>
          <details data-step="${html(stage.id)}"${openSteps.has(stage.id) ? " open" : ""}>
            <summary>학습 내용과 자료 보기 <span aria-hidden="true"></span></summary>
            <div class="stage-materials">${stageMaterials(stage)}</div>
          </details>
          <div class="stage-actions">
            <span class="status">${checked ? "✓ 학습 완료" : "학습 전"}</span>
            <button type="button" class="button small completion" data-action="toggle" data-id="${html(stage.id)}" aria-label="${html(stage.title)} 단계 완료 체크" aria-pressed="${checked}">${checked ? "완료 취소" : "단계 완료 체크"}</button>
          </div>
        </article>
      </li>`;
      })
      .join("")}</ol>
    ${allComplete() ? `<aside class="guide celebration-guide">${character("victory", poseAlt.victory)}<p><strong>모든 단계의 완료를 체크했어요!</strong></p><button class="button primary small" type="button" data-action="show-complete">완료 화면 보기</button></aside>` : ""}
    <p class="storage-note">${preview ? "미리보기 기록은 이 창에서만 유지돼요." : "선택과 완료 기록은 내 계정에 저장돼요."} 콘텐츠 완료와 단계 완료는 각각 체크해 주세요.</p>`;
  }

  function complete() {
    return `${stepper()}<section class="finish" aria-labelledby="title">
    ${character("party", poseAlt.party)}
    <h1 id="title" tabindex="-1">사전학습 완료!</h1>
    <p>SSAFY를 향한 첫걸음을 성공적으로 내디뎠어요.<br>입과 후 더욱 성장할 여러분을 응원합니다!</p>
    <button class="button primary" type="button" data-action="review">나의 학습 로드맵 다시 보기 <span aria-hidden="true">→</span></button>
    <p class="finish-note">${html(data.copy.completionNote)}</p>
  </section>`;
  }

  function render() {
    guideTab17(screen);
    main.innerHTML =
      screen === "exam"
        ? examPage17()
        : screen === "home"
          ? orientation17(choice)
          : screen === "type" || screen === "track"
            ? selection()
            : screen === "complete"
              ? complete()
              : roadmap();
    if (screen === "roadmap") updateProgress();
    document.title = `${main.querySelector("h1").textContent.replace(/\s+/g, " ")} | SSAFY 17기 사전학습`;
  }

  function go(next, scroll = 0) {
    screen = next;
    if (!preview)
      history.replaceState(
        null,
        "",
        location.pathname +
          (next === "home" ? "#intro" : next === "exam" ? "#exam" : ""),
      );

    render();
    main.querySelector("h1").focus({ preventScroll: true });
    window.scrollTo(0, scroll);
  }

  main.addEventListener("change", (event) => {
    const radio = event.target.closest('input[type="radio"]');
    if (!radio) return;
    draft[radio.name] = radio.value;
    if (
      radio.name === "type" &&
      !sourceType(draft.type)?.tracks.includes(draft.track)
    )
      delete draft.track;
    document.querySelector("#next").disabled = false;
  });

  main.addEventListener("submit", async (event) => {
    if (event.target.id !== "selection-form") return;
    event.preventDefault();
    if (screen === "type" && sourceType(draft.type)) go("track");
    else if (screen === "track" && validChoice(draft)) {
      if (!preview) await api("/learn", { kind: "선택", ...draft });
      choice = { ...draft };
      openSteps.clear();
      savedScroll = 0;
      go("roadmap");
    }
  });

  main.addEventListener(
    "toggle",
    (event) => {
      const details = event.target;
      if (!details.matches("details[data-step]")) return;
      if (details.open) openSteps.add(details.dataset.step);
      else openSteps.delete(details.dataset.step);
    },
    true,
  );

  document.addEventListener("click", async (event) => {
    const control = event.target.closest("button[data-action]");
    if (!control) return;
    if (
      control.classList.contains("begin17") &&
      !preview &&
      !stored.guideStarted
    ) {
      control.disabled = true;
      try {
        await api("/guide-start", {});
        stored.guideStarted = true;
      } finally {
        control.disabled = false;
      }
    }
    switch (control.dataset.action) {
      case "rest":
        $(".rest").showModal();
        break;
      case "exam":
        go("exam");
        break;
      case "home":
        go("home");
        break;
      case "start":
      case "edit":
        draft = { ...choice };
        go("type");
        break;
      case "resume":
        go("roadmap");
        break;
      case "back-type":
        go("type");
        break;
      case "cancel-edit":
        go(choice ? "roadmap" : "home");
        break;
      case "review":
        go("roadmap", savedScroll);
        break;
      case "show-complete":
        savedScroll = window.scrollY;
        go("complete");
        break;
      case "toggle": {
        const stage = stages().find((item) => item.id === control.dataset.id);
        if (!stage) return;
        const key = stepKey(stage);
        const checked = !done.has(key);
        control.disabled = true;
        try {
          await send(checked ? "단계완료" : "단계취소", key);
        } finally {
          control.disabled = false;
        }
        if (checked) done.add(key);
        else done.delete(key);
        if (allComplete()) {
          savedScroll = window.scrollY;
          go("complete");
          return;
        }

        const card = control.closest(".timeline-item");
        pose(
          card.querySelector(".stage-summary img"),
          checked ? "finish" : stagePose(stage),
        );
        card.classList.toggle("done", checked);
        card.querySelector(".timeline-node").textContent = checked
          ? "✓"
          : String(stages().indexOf(stage) + 1).padStart(2, "0");
        card.querySelector(".status").textContent = checked
          ? "✓ 학습 완료"
          : "학습 전";
        control.textContent = checked ? "완료 취소" : "단계 완료 체크";
        control.setAttribute("aria-pressed", String(checked));
        document.querySelector(".celebration-guide")?.remove();

        updateProgress();
        break;
      }
    }
  });

  if (location.hash === "#exam") {
    go("exam");
  } else if (location.hash === "#intro") {
    go("home");
  } else if (location.hash === "#start") {
    go(stored.guideStarted ? (choice ? "roadmap" : "type") : "home");
  } else {
    render();
  }
  main.addEventListener("click", async (e) => {
    const rest = e.target.dataset.break;
    if (rest === "coffee" || rest === "meal") {
      pose($(".rest img"), rest);
      $("#rest-title").textContent =
        rest === "meal" ? "맛있게 드세요!" : "물 한 잔 마시며 쉬어 가요";
      $(".rest p").textContent =
        rest === "meal"
          ? preview
            ? "이 창을 열어 두면 식사 후 이어서 진행할 수 있어요."
            : "학습 기록은 저장돼요. 식사 후에 이어서 진행하세요."
          : "화면에서 잠시 눈을 떼고 편하게 숨을 골라 보세요.";
      return;
    }
    const a = e.target.closest("[data-link]");
    if (a) await send("클릭", a.dataset.link);
    const b = e.target.closest("[data-mark]");
    if (!b) return;
    const key = b.dataset.mark,
      on = !marks.has(key);
    b.disabled = true;
    try {
      await send(on ? "완료" : "취소", key);
      if (on) marks.add(key);
      else marks.delete(key);
      b.innerHTML = markLabel(on);
      b.title = on ? "완료 취소" : "학습 완료";
      b.setAttribute("aria-pressed", on);
      if (screen === "roadmap") updateProgress();
    } finally {
      b.disabled = false;
    }
  });
  main.addEventListener("auxclick", (e) => {
    const a = e.target.closest("[data-link]");
    if (a && e.button === 1) send("클릭", a.dataset.link);
  });
})().catch(() => {
  const message = document.getElementById("load-message");
  if (message)
    message.textContent =
      location.protocol === "file:"
        ? "학습 자료를 열 수 없어요. ZIP 전체를 압축 해제하고 main.html과 같은 폴더에 learning-data.js, client.js, app.js가 있는지 확인해 주세요."
        : "학습 정보를 불러올 수 없어요. 서버 연결을 확인하고 다시 로그인해 주세요.";
});
