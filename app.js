'use strict';

const data = window.SSAFY_LEARNING;
const main = document.querySelector('main');
const storageKey = 'ssafy17-prelearning-v1';
const screens = ['type', 'track', 'roadmap', 'complete'];
const screenNames = ['합격 유형', '합격 트랙', '학습 로드맵', '학습 완료'];
const kindNames = {required: '필수 학습', optional: '자율 학습', reference: '참고 자료'};
const downloadUrls = new Map();
const sourceType = (id) => data.types.find((type) => type.id === id);
const sourceTrack = (id) => data.tracks.find((track) => track.id === id);
const validChoice = (choice) => Boolean(sourceType(choice?.type)?.tracks.includes(choice?.track) && sourceTrack(choice.track));
let storageAvailable = true;

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
    return {
      choice: validChoice(raw.choice) ? raw.choice : null,
      done: Array.isArray(raw.done) ? new Set(raw.done.filter((key) => typeof key === 'string')) : new Set(),
      screen: raw.screen,
    };
  } catch {
    return {choice: null, done: new Set()};
  }
}

const stored = load();
let choice = stored.choice;
let draft = {...choice};
let done = stored.done;
let screen = choice && ['roadmap', 'complete'].includes(stored.screen) ? stored.screen : 'home';
let openSteps = new Set();
let savedScroll = 0;
if (screen === 'complete' && !allComplete()) screen = 'roadmap';

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({choice, done: [...done], screen}));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
}

function html(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function stages() {
  return data.stages.filter((stage) => stage.common.length ||
    stage.byType?.[choice.type]?.length || stage.byTrack?.[choice.track]?.length);
}

function stepKey(stage) {
  return [stage.id, stage.byType ? choice.type : '', stage.byTrack ? choice.track : ''].join('/');
}

function allComplete() {
  const current = choice ? stages() : [];
  return current.length > 0 && current.every((stage) => done.has(stepKey(stage)));
}

function stepper() {
  const current = screens.indexOf(screen);
  return `<nav class="stepper" aria-label="사전학습 단계"><ol>${screenNames.map((name, index) => `
    <li class="${index === current ? 'current' : ''} ${index < current ? 'past' : ''}"${index === current ? ' aria-current="step"' : ''}>
      <span aria-hidden="true">${index < current ? '✓' : index + 1}</span>${name}
    </li>`).join('')}</ol></nav>`;
}

function character(pose, alt, className = '') {
  return `<img class="character ${className}" src="assets/${pose}.png" alt="${html(alt)}" decoding="async">`;
}

function welcome() {
  return `<section class="welcome" aria-labelledby="title">
    <div class="welcome-copy">
      <p class="eyebrow"><span></span> 쌓피와 함께 시작하는 나의 SSAFY 첫걸음</p>
      <h1 id="title" tabindex="-1">SSAFY 17기<br><em>합격을 축하합니다!</em></h1>
      <p class="intro">쌓피와 함께 준비하는 SSAFY의 첫걸음.<br class="desktop-only"> 나에게 맞는 사전학습을 확인하고 새로운 시작을 준비해 보세요.</p>
      <button class="button primary" type="button" data-action="${choice ? 'resume' : 'start'}">${choice ? '나의 학습 로드맵 이어가기' : '나의 사전학습 시작하기'} <span aria-hidden="true">→</span></button>
    </div>
    <div class="hero-art">
      <div class="hero-orbit orbit-one" aria-hidden="true"></div><div class="hero-orbit orbit-two" aria-hidden="true"></div>
      <span class="spark spark-large" aria-hidden="true">✦</span><span class="spark spark-small" aria-hidden="true">✧</span>
      <span class="spark spark-dot" aria-hidden="true">✦</span>
      ${character('welcome', '손을 흔들며 반기는 쌓피', 'hero-character')}
    </div>
  </section>
  <ol class="welcome-path" aria-label="로드맵 이용 순서">
    <li><span>1</span><div><strong>합격 유형</strong><small>전공·비전공 중 선택</small></div></li>
    <li><span>2</span><div><strong>합격 트랙</strong><small>합격한 교육 트랙 선택</small></div></li>
    <li><span>3</span><div><strong>학습 로드맵</strong><small>나의 학습 순서와 자료 확인</small></div></li>
  </ol>`;
}

function selection() {
  const isType = screen === 'type';
  const field = isType ? 'type' : 'track';
  const options = isType ? data.types : data.tracks.filter(({id}) => sourceType(draft.type)?.tracks.includes(id));
  const heading = isType ? '어떤 유형으로 합격하셨나요?' : '어떤 트랙으로 합격하셨나요?';
  return `${stepper()}<section class="selection" aria-labelledby="title">
    <div class="selection-copy">
      <h1 id="title" tabindex="-1">${heading}</h1>
      <p>${isType ? '합격하신 유형을 선택하면 나에게 맞는 사전학습을 안내해 드려요.' : '합격하신 트랙을 선택해 주세요.'}</p>
      <form id="selection-form">
        <fieldset class="option-grid">
          <legend class="visually-hidden">${isType ? '합격 유형' : '합격 트랙'}</legend>
          ${options.map((option) => `<label class="option">
            <input type="radio" name="${field}" value="${html(option.id)}"${draft[field] === option.id ? ' checked' : ''}>
            <span class="option-face">
              <span class="option-marker" aria-hidden="true">✓</span>
              <strong>${html(option.label)}</strong>
              <small>${html(option.detail)}</small>
            </span>
          </label>`).join('')}
        </fieldset>
        <div class="actions">
          <button class="button secondary" type="button" data-action="${isType ? 'cancel-edit' : 'back-type'}"><span aria-hidden="true">←</span> 이전</button>
          <button class="button primary" id="next" type="submit"${options.some(({id}) => id === draft[field]) ? '' : ' disabled'}>${isType ? '다음' : '나의 학습 로드맵 확인하기'} <span aria-hidden="true">→</span></button>
        </div>
      </form>
    </div>
    <div class="selection-art">${character(isType ? 'question' : 'idea', isType ? '물음표를 띄우고 고민하는 쌓피' : '전구와 함께 아이디어를 떠올린 쌓피')}</div>
  </section>`;
}

function resource(item) {
  const filename = item.download;
  if (filename && Object.hasOwn(data.downloads, filename)) {
    if (!downloadUrls.has(filename)) {
      downloadUrls.set(filename, URL.createObjectURL(new Blob([data.downloads[filename]], {type: 'text/plain;charset=utf-8'})));
    }
    return `<a class="resource" href="${html(downloadUrls.get(filename))}" download="${html(filename)}">${html(item.label)} <span aria-hidden="true">↓</span></a>`;
  }
  if (typeof item.url !== 'string' || !/^https?:\/\//i.test(item.url)) return '';
  return `<a class="resource" href="${html(item.url)}" target="_blank" rel="noopener noreferrer">${html(item.label)} <span aria-hidden="true">↗</span><span class="visually-hidden"> (새 탭)</span></a>`;
}

function section(item, audience) {
  return `<section class="material">
    <h4>${html(item.title)}</h4>
    ${audience ? `<p class="material-audience">${html(audience)}</p>` : ''}
    ${item.lines.length ? `<ul class="material-lines">${item.lines.map((line) => `<li>${html(line)}</li>`).join('')}</ul>` : ''}
    ${item.notice ? `<p class="notice">${html(item.notice)}</p>` : ''}
    ${item.links.length ? `<div class="resources">${item.links.map(resource).join('')}</div>` : ''}
  </section>`;
}

function stageMaterials(stage) {
  const items = [
    ...stage.common.map((item) => [item, '']),
    ...(stage.byType?.[choice.type] || []).map((item) => [item, sourceType(choice.type).label]),
    ...(stage.byTrack?.[choice.track] || []).map((item) => [item, sourceTrack(choice.track).label]),
  ];
  return Object.entries(kindNames).map(([kind, label]) => {
    const matches = items.filter(([item]) => item.kind === kind);
    return matches.length ? `<div class="materials-group"><h3><span class="kind ${kind}">${label}</span></h3>
      ${matches.map(([item, audience]) => section(item, audience)).join('')}</div>` : '';
  }).join('');
}

function updateProgress() {
  const active = stages();
  const completed = active.filter((stage) => done.has(stepKey(stage))).length;
  const percent = active.length ? Math.round(100 * completed / active.length) : 0;
  document.querySelector('#progress-text').textContent = `전체 ${active.length}개 중 ${completed}개 학습 완료 · ${percent}%`;
  const bar = document.querySelector('#progress-bar');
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
        <strong>나의 학습 진행률</strong>
        <progress id="progress-bar" aria-label="나의 학습 진행률" max="1" value="0"></progress>
        <p id="progress-text" role="status"></p>
      </div>
    </section>
    <aside class="guide">
      ${character('journey', '가방을 메고 길을 나서는 쌓피')}
      <p><strong>${html(data.copy.guide[0])}</strong><br>${html(data.copy.guide[1])}</p>
    </aside>
    <ol class="timeline" aria-label="권장 학습 순서">${active.map((stage, index) => {
      const key = stepKey(stage);
      const checked = done.has(key);
      const number = String(index + 1).padStart(2, '0');
      const topic = stage.byTrack ? sourceTrack(choice.track).label : stage.byType ? `${sourceType(choice.type).label} 대상` : '공통 학습';
      return `<li class="timeline-item${checked ? ' done' : ''}">
        <span class="timeline-node" aria-hidden="true">${checked ? '✓' : number}</span>
        <article class="stage-card">
          <div class="stage-summary">
            <div>
              <div class="stage-meta"><span>STEP ${number}</span><span>${html(topic)}</span>${stage.hours ? `<span>${html(stage.hours)}시간</span>` : ''}</div>
              <h2>${html(stage.title)}</h2>
              <p>${html(stage.description)}</p>
            </div>
            ${stage.image ? character(stage.image, stage.image === 'code' ? '노트북으로 코딩하는 쌓피' : '책을 읽는 쌓피') : ''}
          </div>
          <details data-step="${html(stage.id)}"${openSteps.has(stage.id) ? ' open' : ''}>
            <summary>학습 내용과 자료 보기 <span aria-hidden="true"></span></summary>
            <div class="stage-materials">${stageMaterials(stage)}</div>
          </details>
          <div class="stage-actions">
            <span class="status">${checked ? '✓ 학습 완료' : '학습 전'}</span>
            <button type="button" class="button small completion" data-action="toggle" data-id="${html(stage.id)}" aria-label="${html(stage.title)} 학습 완료 체크" aria-pressed="${checked}">${checked ? '완료 취소' : '학습 완료 체크'}</button>
          </div>
        </article>
      </li>`;
    }).join('')}</ol>
    ${allComplete() ? `<aside class="guide celebration-guide">${character('cheer', '응원 도구를 든 쌓피')}<p><strong>모든 단계의 완료를 체크했어요!</strong></p><button class="button primary small" type="button" data-action="show-complete">완료 화면 보기</button></aside>` : ''}
    <p class="storage-note">${storageAvailable ? '선택과 완료 체크는 이 브라우저에 저장돼요.' : '브라우저 저장 공간을 사용할 수 없어 페이지를 닫으면 체크가 초기화될 수 있어요.'}</p>`;
}

function complete() {
  return `${stepper()}<section class="finish" aria-labelledby="title">
    ${character('finish', '완료 깃발을 든 쌓피')}
    <h1 id="title" tabindex="-1">사전학습 완료!</h1>
    <p>SSAFY를 향한 첫걸음을 성공적으로 내디뎠어요.<br>입과 후 더욱 성장할 여러분을 응원합니다!</p>
    <button class="button primary" type="button" data-action="review">나의 학습 로드맵 다시 보기 <span aria-hidden="true">→</span></button>
    <p class="finish-note">${html(data.copy.completionNote)}</p>
  </section>`;
}

function render() {
  main.innerHTML = screen === 'home' ? welcome()
    : screen === 'type' || screen === 'track' ? selection()
      : screen === 'complete' ? complete() : roadmap();
  if (screen === 'roadmap') updateProgress();
  document.title = `${main.querySelector('h1').innerText.replace(/\s+/g, ' ')} | SSAFY 17기 사전학습`;
}

function go(next, scroll = 0) {
  screen = next;
  save();
  render();
  main.querySelector('h1').focus({preventScroll: true});
  window.scrollTo(0, scroll);
}

main.addEventListener('change', (event) => {
  const radio = event.target.closest('input[type="radio"]');
  if (!radio) return;
  draft[radio.name] = radio.value;
  if (radio.name === 'type' && !sourceType(draft.type)?.tracks.includes(draft.track)) delete draft.track;
  document.querySelector('#next').disabled = false;
});

main.addEventListener('submit', (event) => {
  if (event.target.id !== 'selection-form') return;
  event.preventDefault();
  if (screen === 'type' && sourceType(draft.type)) go('track');
  else if (screen === 'track' && validChoice(draft)) {
    choice = {...draft};
    openSteps.clear();
    savedScroll = 0;
    go('roadmap');
  }
});

main.addEventListener('toggle', (event) => {
  const details = event.target;
  if (!details.matches('details[data-step]')) return;
  if (details.open) openSteps.add(details.dataset.step);
  else openSteps.delete(details.dataset.step);
}, true);

document.addEventListener('click', (event) => {
  const control = event.target.closest('button[data-action]');
  if (!control) return;
  switch (control.dataset.action) {
    case 'home': go('home'); break;
    case 'start':
    case 'edit': draft = {...choice}; go('type'); break;
    case 'resume': go('roadmap'); break;
    case 'back-type': go('type'); break;
    case 'cancel-edit': go(choice ? 'roadmap' : 'home'); break;
    case 'review': go('roadmap', savedScroll); break;
    case 'show-complete': savedScroll = window.scrollY; go('complete'); break;
    case 'toggle': {
      const stage = stages().find((item) => item.id === control.dataset.id);
      if (!stage) return;
      const key = stepKey(stage);
      const checked = !done.has(key);
      if (checked) done.add(key);
      else done.delete(key);
      if (allComplete()) {
        savedScroll = window.scrollY;
        go('complete');
        return;
      }
      save();
      const card = control.closest('.timeline-item');
      card.classList.toggle('done', checked);
      card.querySelector('.timeline-node').textContent = checked ? '✓' : String(stages().indexOf(stage) + 1).padStart(2, '0');
      card.querySelector('.status').textContent = checked ? '✓ 학습 완료' : '학습 전';
      control.textContent = checked ? '완료 취소' : '학습 완료 체크';
      control.setAttribute('aria-pressed', String(checked));
      document.querySelector('.celebration-guide')?.remove();
      if (!storageAvailable) document.querySelector('.storage-note').textContent = '브라우저 저장 공간을 사용할 수 없어 페이지를 닫으면 체크가 초기화될 수 있어요.';
      updateProgress();
      break;
    }
  }
});

if (location.hash === '#start') {
  history.replaceState(null, '', location.href.split('#')[0]);
  go(choice ? 'roadmap' : 'type');
} else {
  render();
}
