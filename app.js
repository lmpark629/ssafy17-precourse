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
          for (const link of item.links) link.key ??= "c" + index++;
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

  const marks = new Set(stored.marks);
  const send = (kind, key) =>
    preview ? Promise.resolve() : api("/learn", { kind, key, ...choice });
  let choice = stored.choice;
  let draft = { ...choice };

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

  function stageItems(stage) {
    return [
      ...stage.common,
      ...(stage.byType?.[choice.type] || []),
      ...(stage.byTrack?.[choice.track] || []),
    ];
  }
  function requiredKeys(stage) {
    return stageItems(stage)
      .filter(item => item.kind === "required")
      .flatMap(item => item.links.length ? item.links.filter(link => !link.linkOnly).map(link => link.key) : item.unitKey ? [item.unitKey] : []);
  }
  function allComplete() {
    const keys = choice ? stages().flatMap(requiredKeys) : [];
    return keys.length > 0 && keys.every(key => marks.has(key));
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
              <small>${html(option.detail)}${option.extra ? `<br>${html(option.extra)}` : ""}</small>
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
    pencil: '<path d="m3 16 13-13q2-2 5 1 2 2 0 4L8 21l-6 1zM14 5l5 5M3 16l5 5"/>',
    file: '<path d="M5 2h9l5 5v15H5zM14 2v6h5M8 13h8M8 17h6"/>',
    browser: '<rect x="2" y="3" width="20" height="18" rx="3"/><path d="M2 9h20M6 6h.2M9 6h.2M12 6h.2"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3.5"/><path d="M3 5v14c0 4.7 18 4.7 18 0V5M3 12c0 4.7 18 4.7 18 0"/>',
    sparkles: '<path d="M9 6q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8ZM17 1q.5 4.5 5 5-4.5.5-5 5-.5-4.5-5-5 4.5-.5 5-5Z"/>',
    palette: '<path d="M12 22a10 10 0 1 1 10-10q0 5-6 4-4-1-3 2t-1 4Z"/><circle cx="6" cy="12" r="1"/><circle cx="9" cy="7" r="1"/><circle cx="14" cy="6" r="1"/><circle cx="18" cy="10" r="1"/>',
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
    return `<a class="resource" ${link.linkOnly ? "" : `data-link="${html(link.key)}"`} href="${html(href)}" ${attr}>${glyph(icon)}<span>${html(link.label)}&nbsp;${glyph(filename ? "download" : "external")}<span class="visually-hidden">${filename ? " 다운로드" : " 새 탭"}</span></span></a>`;
  }
  function markLabel(on) {
    return glyph(on ? "check" : "box") + (on ? "학습 완료됨" : "학습 완료");
  }
  function markButton(unit) {
    const on = marks.has(unit.key);
    return `<button type="button" class="mark" data-mark="${html(unit.key)}" aria-pressed="${on}" title="${on ? "완료 취소" : "학습 완료"}">${markLabel(on)}</button>`;
  }
  function studyRow(unit, stage) {
    const link = unit.local
      ? `<span class="resource">${glyph(unit.local)}${html(unit.label)}</span>`
      : resource(unit, stage);
    return `<div class="learning-unit">${link}${markButton(unit)}</div>`;
  }
  function trendTable(links, stage) {
    const groups = new Map();
    for (const link of links) {
      const topic = link.topic || stage.title;
      if (!groups.has(topic)) groups.set(topic, []);
      groups.get(topic).push(link);
    }
    return `<div class="trend-table">
      <div class="trend-heading" aria-hidden="true"><span>주제</span><span>제목 (바로가기)</span></div>
      ${Array.from(groups, ([topic, videos]) => `
        <section class="trend-topic">
          <h4>${html(topic)}</h4>
          <div>${videos.map(video => studyRow(video, stage)).join("")}</div>
        </section>`).join("")}
    </div>`;
  }
  function gardenPractice(item, stage) {
    const prompt = item.links.find(link => link.download);
    const club = item.links.find(link => !link.download && !link.linkOnly);
    const target = item.targetScreenUrl;
    const icons = ["pencil", "code", "file", "browser", "database", "sparkles"];
    return `<section class="garden">
      <div class="learning-unit garden-heading">
        <h4>${html(item.title)} <small>My AI Study Garden</small></h4>
        ${markButton(club)}
      </div>
      <div class="garden-grid">
        <div class="garden-left">
          <section>
            <h5><b>1단계</b>생성형 AI 준비하기</h5>
            <p>서비스 하나를 선택해 무료 계정을 만들고 기본 사용법을 익히세요.</p>
            <div class="ai-services">${item.links.filter(link => link.linkOnly && link.url).map(link =>
              `<a href="${html(link.url)}" target="_blank" rel="noopener noreferrer">${html(link.label)}${glyph("external")}</a>`
            ).join("")}</div>
          </section>
          <section>
            <h5><b>2단계</b>AI로 학습 정원 만들기</h5>
            <div class="garden-files">
              ${resource({...prompt,label:"실습 프롬프트 받기"},stage)}
              ${target ? `<a href="${html(target)}" download><span>목표 화면 받기 ${glyph("download")}</span></a>`
                : '<span>목표 화면 받기 <small>준비 중</small></span>'}
            </div>
            <ol>${item.lines.map((line,i)=>`<li>${glyph(icons[i] || "range")}<span>${html(line)}${i===2 ? ' <code>예시 · My_study_garden.html</code>' : ''}</span></li>`).join("")}</ol>
            <div class="garden-extra"><b>선택 미션</b>${glyph("palette")}<span>색상·폰트·이모지로 나만의 테마 꾸미기</span></div>
          </section>
        </div>
        <aside>
          <h5>${glyph("problem")} 필수 제출물</h5>
          <section><h6>다이어리 화면 캡처</h6>
            <div class="garden-count"><span><b>3일</b> 이상 기록</span><span>캡처 <b>3장</b> 이상</span></div>
          </section>
          <section><h6>실습 후기</h6><strong>후기에 포함할 내용</strong>
            <ul>${item.review.map(line=>`<li>${html(line)}</li>`).join("")}</ul>
          </section>
          <p>캡처와 실습 후기를 사전학습 Solving Club 게시판에 올려 주세요.</p>
          ${resource({...club,label:"사전학습 Solving Club에 제출하기"},stage)}
        </aside>
      </div>
    </section>`;
  }
  function subjectCard(item, stage) {
    if (item.part === "practice" && item.kind === "required") return gardenPractice(item, stage);
    if (stage.id === "algorithms" && item.kind === "reference") {
      return `<section class="subject-resources algorithm-reference">
        <h5>${glyph("book")}학습 자료</h5>
        ${item.links.map(link => studyRow(link, stage)).join("")}
      </section>`;
    }
    const title = item.title.split(" · ")[0];
    const scope = [],
      notes = [], routes = [];
    for (const line of item.lines) {
      if (line.startsWith("SW Expert Academy에서") || line.startsWith("문제를 풀어보고,")) { routes.push(line); continue; }
      if (
        /^(필수 콘텐츠가 어렵다면|복습이 필요하면|※ 후기에는)/.test(
          line,
        )
      )
        notes.push(line);
      else scope.push(line);
    }
    if (!scope.length && !item.scopeGroups?.length)
      scope.push(
        [...new Set(item.links.map((l) => l.label.split(" · ")[0]))].join(
          ", ",
        ) || title,
      );
    const services = item.links.filter(link => link.linkOnly);
    const units = item.links.length
      ? item.links.filter(link => !link.linkOnly)
      : item.unitKey
        ? [
            {
              key: item.unitKey,
              label: title,
              url: item.url,
              local: item.url ? null : item.unitKey === "unit-ai-garden" ? "code" : "book",
            },
          ]
        : [];
    return `<section class="subject-card">
      <h4>${html(title)}</h4>
      ${item.methodSteps ? academyMethod(item.methodSteps, "접속 후 로그인") : ""}
      <div class="subject-body">
        <div class="subject-scope">
          <h5>${glyph("range")}${item.part === "practice" ? "학습 방법" : "학습 범위"}</h5>
          ${item.scopeGroups?.map(group => `
            <div class="scope-group">
              <div><strong>${html(group.title)}</strong>${group.hint ? `<small>${html(group.hint)}</small>` : ""}</div>
              <p>${html(group.range)}</p>
            </div>`).join("") || ""}
          ${scope.length ? `<ul>${scope.map(line => `<li>${html(line)}</li>`).join("")}</ul>` : ""}
          ${notes.map((note) => `<p class="scope-note">${html(note)}</p>`).join("")}
          ${item.notice ? `<p class="scope-alert">${html(item.notice)}</p>` : ""}
        </div>
        <div class="subject-resources">
          <h5>${glyph("book")}학습 자료</h5>
          ${services.length ? `<div class="ai-services">${services.map(link =>
            `<a href="${html(link.url)}" target="_blank" rel="noopener noreferrer">${html(link.label)}${glyph("external")}</a>`
          ).join("")}</div>` : ""}
          ${units.map((unit) => studyRow(unit, stage)).join("")}
          ${routes.map(line => `<p class="scope-note">${html(line)}</p>`).join("")}
        </div>
      </div>
    </section>`;
  }
  function mathMethod(item) {
    const guide = item.guideUrl;
    return `<section class="algorithm-method math-method">
      <h3>${glyph("book")}학습 방법</h3>
      <div class="math-actions">
        <a href="${html(item.url)}" target="_blank" rel="noopener noreferrer">AI 기초 수학 학습 바로가기 ${glyph("external")}</a>
        ${guide ? `<a href="${html(guide)}" target="_blank" rel="noopener noreferrer">★필독★ 가입방법 및 이용 가이드 ${glyph("external")}</a>`
          : '<span>★필독★ 가입방법 및 이용 가이드 · 준비 중</span>'}
      </div>
    </section>`;
  }
  function academyMethod(steps, action = "접속") {
    return `<section class="algorithm-method">
      <h3>${glyph("book")}학습 방법</h3>
      <ol>
        <li><a href="https://swexpertacademy.com/" target="_blank" rel="noopener noreferrer">SW Expert Academy</a> ${html(action)}</li>
        ${steps.map(step => `<li>${html(step)}</li>`).join("")}
      </ol>
    </section>`;
  }
  function algorithmMethod() {
    return academyMethod([
      "상단 TALK 탭 클릭", "Solving Club 선택", "〈SSAFY 17기 사전학습〉 선택",
      "좌측 Problem Box 클릭", "문제 선택", "‘문제 풀기’ 클릭", "풀이 완료 후 ‘제출’ 클릭"
    ]);
  }
  function stageMaterials(stage) {
    const items = stageItems(stage);
    return Object.entries(kindNames)
      .map(([kind, label]) => {
        const matches = items.filter((item) => item.kind === kind);
        if (!matches.length) return "";
        const exam = stage.id === "languages" && kind === "required";
        return `<section class="materials-group" data-kind="${kind}">
        <h3>${label}</h3>
        ${exam ? `<aside class="scope-exam">${glyph("info")}<strong>분반테스트 출제 범위</strong><span>STEP 2의 필수학습에 해당하는 아래 범위를 학습해 주세요.</span></aside>` : ""}
        ${stage.id === "ai-trend"
          ? trendTable(matches.flatMap(item => item.links), stage)
          : matches.map(item => subjectCard(item, stage)).join("")}
      </section>`;
      })
      .join("");
  }
  function stagePose(stage) {
    return (
      {
        thinking: "read",
        languages: "code",
        algorithms: "idea",
        "ai-trend": "stars",
        "ai-practice": "excited",
        "ai-math": "graduate",
      }[stage.id] || stage.image
    );
  }
  function updateProgress() {
    const active = stages();
    const keys = active.flatMap(requiredKeys);
    const completed = keys.filter(key => marks.has(key)).length;
    const percent = keys.length ? Math.round(100 * completed / keys.length) : 0;
    $("#progress-text").textContent = `필수학습 ${completed} / ${keys.length}개 완료 · ${percent}%`;
    const bar = $("#progress-bar");
    bar.max = Math.max(1, keys.length);
    bar.value = completed;
    const finished = allComplete();
    $(".celebration-guide").hidden = !finished;
    const [face, title, detail] = finished
      ? ["best", "필수학습을 모두 마쳤어요!", "다시 보고 싶은 자료는 아래에서 언제든 열어 보세요."]
      : completed === 0 ? ["journey", ...data.copy.guide]
      : [percent >= 50 ? "jump" : "cheer", percent >= 50 ? "절반 이상 마쳤어요!" : "차근차근 잘하고 있어요!", `남은 필수학습 자료는 ${keys.length - completed}개예요.`];
    pose($(".study-guide img"), face);
    $(".study-guide strong").textContent = title;
    $(".study-guide span").textContent = detail;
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
        <strong>필수학습 진행률</strong>
        <progress id="progress-bar" aria-label="필수학습 진행률" max="1" value="0"></progress>
        <p id="progress-text" role="status"></p>
      </div>
    </section>
    <aside class="guide study-guide">
      ${character("journey", "가방을 메고 길을 나서는 쌓피")}
      <p aria-live="polite"><strong></strong><br><span></span></p>
    </aside>
    <ol class="timeline" aria-label="권장 학습 순서">${prep17()}${active
      .flatMap((stage, i) => stage.parts ? stage.parts.map((part, j) => ({
        ...stage, ...part, id: stage.id + "-" + part.id,
        number: `${i + 1}-${j + 1}`,
        common: stage.common.filter(item => item.part === part.id),
      })) : [stage])
      .map((stage, index) => {
        const number = stage.number || String(index + 1);
        const topic = stage.byTrack
          ? sourceTrack(choice.track).label
          : stage.byType
            ? `${sourceType(choice.type).label} 대상`
            : "공통 학습";
        return `<li class="timeline-item">
        <span class="timeline-node" aria-hidden="true">${number}</span>
        <article class="stage-card">
          <div class="stage-summary">
            <div>
              <div class="stage-meta"><span>STEP ${number}</span><span>${html(topic)}</span></div>
              <h2>${html(stage.title)}</h2>
              <p>${html(stage.description)}</p>
            </div>
            ${character(stagePose(stage), poseAlt[stagePose(stage)])}
          </div>
          <details data-step="${html(stage.id)}"${openSteps.has(stage.id) ? " open" : ""}>
            <summary>학습 내용과 자료 보기 <span aria-hidden="true"></span></summary>
            <div class="stage-materials">${stage.id === "algorithms" ? algorithmMethod() : ""}${stage.id === "ai-math" ? mathMethod(stage.common[0]) : ""}${stageMaterials(stage)}</div>
          </details>
        </article>
      </li>`;
      })
      .join("")}</ol>
    <aside hidden class="guide celebration-guide">${character("victory", poseAlt.victory)}<p><strong>필수학습을 모두 완료했어요!</strong></p><button class="button primary small" type="button" data-action="show-complete">완료 화면 보기</button></aside>
    <p class="storage-note">${preview ? "미리보기 기록은 이 창에서만 유지돼요." : "선택과 완료 기록은 내 계정에 저장돼요."}</p>`;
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
    guideTab17(["home","exam"].includes(screen) ? screen : "roadmap");
    main.innerHTML =
      screen === "exam"
        ? examGuide(true)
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

  function go(next, scroll = 0, replace = false) {
    screen = next;
    if (!preview) {
      const hash = "#" + (next === "home" ? "intro" : next);
      const mode = replace || location.hash === hash ? "replaceState" : "pushState";
      history[mode]({draft, editing: !!choice && ["type","track"].includes(next)}, "", hash);
    }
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
    if (!preview) history.replaceState({...history.state,draft}, "", location.href);
    document.querySelector("#next").disabled = false;
  });

  main.addEventListener("submit", async (event) => {
    if (event.target.id !== "selection-form") return;
    event.preventDefault();
    if (saving) return;
    if (screen === "type" && sourceType(draft.type)) go("track");
    else if (screen === "track" && validChoice(draft)) {
      const selected = {...draft};
      saving = true;
      event.target.querySelectorAll("button,input").forEach(el => el.disabled = true);
      try {
        if (!preview) await api("/learn", { kind: "선택", ...selected });
        choice = selected;
        openSteps.clear();
        savedScroll = 0;
        if (screen === "track") go("roadmap", 0, true);
      } finally {
        saving = false;
        event.target.querySelectorAll("button,input").forEach(el => el.disabled = false);
      }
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
    if (saving) return;
    switch (control.dataset.action) {
      case "roadmap":
        draft = { ...choice };
        go(choice ? "roadmap" : "type");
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
    }
  });

  let saving = false;
  function restore() {
    const route = location.hash.slice(1);
    const state = history.state;
    draft = { ...(state?.draft || choice) };
    let next = choice ? "roadmap" : "type";
    if (route === "intro" || (!choice && (!route || route === "start"))) next = "home";
    if (route === "exam") next = "exam";
    if (route === "math" && choice) openSteps.add("ai-math");
    if (route === "complete" && allComplete()) next = "complete";
    if ((!choice || state?.editing) && route === "type") next = "type";
    if ((!choice || state?.editing) && route === "track" && sourceType(draft.type)) next = "track";
    go(next, 0, true);
  }
  if (preview) render();
  else {
    restore();
    window.addEventListener("popstate", restore);
  }
  main.addEventListener("click", async (e) => {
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
      if (screen === "roadmap") {
        if (b.isConnected) updateProgress();
        else render();
      }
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
