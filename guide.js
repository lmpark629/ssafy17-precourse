function examGuide(standalone = false) {
  if (standalone) {
    return `<section class="exam-page">
      <h1 class="visually-hidden" tabindex="-1">분반테스트 안내</h1>
      <a class="exam-survey" href="https://forms.gle/2YgUhwV8zNpHmjtr5" target="_blank" rel="noopener noreferrer">
        <img src="assets/placement-final.png" width="1680" height="3222" alt="17기 분반테스트 안내. 희망 트랙 조사 1월 4일 오전 10시 마감, 제출 후 수정 및 추가 제출 불가. 1월 6일 캠퍼스별 SSAFY 강의장, 오전 9시부터 9시 30분까지 OT, 9시 30분부터 9시 50분까지 응시 준비, 9시 50분부터 11시 50분까지 시험. Python, Java 순으로 응시하며 Physical AI는 C/C++ 추가 응시.">
        <span class="button primary">희망 트랙 설문 바로가기 ↗<span class="visually-hidden"> (새 탭)</span></span>
      </a>
      <p class="exam-survey"><a href="assets/placement-final.pdf" download="분반테스트 안내문_최종.pdf">분반테스트 안내문 PDF 다운로드</a></p>
    </section>`;
  }
  return `<aside class="exam-info"><div><h2>분반테스트 안내</h2><p>분반테스트는 STEP 2. 트랙별 기초 지식 이해 과정의 필수학습 콘텐츠를 바탕으로 출제됩니다.</p><p>본인의 합격 트랙에 해당하는 필수학습 범위를 확인하고 충분히 학습해 주시기 바랍니다.</p><p class="python-warning">Python은 모든 트랙의 AI 교육과정에 필요한 기초 과목으로, 분반테스트 이후의 교육과정 및 평가에도 활용되므로 반드시 학습해 주시기 바랍니다.</p></div><img class="character" src="assets/notice.png" alt="깜짝 놀란 쌓피"></aside>`;
}
function orientation17(choice) {
  return `<div class="orientation"><section class="intro17"><div>
 <p class="eyebrow"><span></span>SSAFY 17기 교육생 여러분, 환영합니다!</p><h1 tabindex="-1">SSAFY 17기 사전학습 소개</h1><p>본 사전학습은 SSAFY 17기 교육생을 대상으로 진행되는 필수 과정입니다.</p><p>정규 교육과정에 앞서 필요한 SW·AI 기초 역량을 갖출 수 있도록 온라인 학습 콘텐츠로 구성되어 있습니다.</p><p>수학적 사고력, 트랙별 프로그래밍 기초 지식, 알고리즘 문제해결, AI 기초 수학 및 최신 AI 트렌드를 학습하고, 생성형 AI를 활용한 실습을 통해 SW·AI 개발을 직접 경험할 수 있습니다.</p><p>합격 유형과 트랙에 따라 제공되는 필수학습 및 자율학습 콘텐츠를 확인하고, 정규 교육과정을 위한 기초 역량을 준비해 보세요.</p>
 </div><img class="character" src="assets/hero.png" alt="SSAFY 팻말을 든 쌓피"></section>
 <section class="term17"><h2>학습 기간</h2><strong>2026년 12월 23일 (수) ~ 2027년 1월 17일 (일)</strong></section>
 <section class="steps17"><h2>사전학습 로드맵</h2><ol><li><b>STEP 1</b><h3>수학적 사고력 이해</h3><ul><li>논리적 사고와 문제해결을 위한 기초 역량 학습</li><li>합격 유형별 맞춤 학습</li></ul></li><li><b>STEP 2</b><h3>트랙별 기초 지식 이해</h3><ul><li>전 트랙 공통 Python 기초 학습</li><li>합격 트랙별 Java, C, C++ 등 프로그래밍 기초 학습</li></ul><strong class="exam-badge">분반테스트 출제 범위</strong></li><li><b>STEP 3</b><h3>알고리즘 유형별 사전학습</h3><ul><li>프로그래밍 기초 지식을 활용한 알고리즘 문제 풀이</li><li>SW전공/SW비전공에 따른 수준별 문제해결 학습</li></ul></li><li><b>STEP 4</b><h3>AI 기초 학습</h3><ul><li>최신 AI 트렌드 및 AI 활용 역량 학습</li><li>생성형 AI 체험과제</li><li>AI 기초 수학 학습</li></ul></li></ol></section>
 ${examGuide()}
 <section class="honors"><h2>우수 학습자 선정 안내</h2><p>사전학습 기간 동안 적극적으로 참여한 교육생을 대상으로 우수 학습자를 선정할 예정입니다.<br>교육생 여러분의 많은 관심과 적극적인 참여 바랍니다.</p><ol><li>생성형 AI 체험과제를 성실히 수행하고, 활용 후기를 인상적으로 작성한 교육생</li><li>SWEA Q&A 게시판에서 질문·답변·팁 공유 등 댓글 활동에 적극적으로 참여한 교육생</li><li>알고리즘 문제 풀이에 적극적으로 참여하고 우수한 성과를 보인 교육생</li><li>AI 기초 수학 콘텐츠를 꾸준히 학습한 교육생</li></ol></section>
 <button type="button" class="button primary begin17" data-action="${choice ? "resume" : "start"}">${choice ? "사전학습 시작하기!" : "합격 유형·트랙 선택하기"} <span aria-hidden="true">→</span></button></div>`;
}

function guideTab17(active) {
  for (const btn of document.querySelectorAll("[data-guide]")) {
    if (btn.dataset.guide === active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }
}
function prep17() {
  return `<li class="timeline-item ready17">
    <span class="timeline-node" aria-hidden="true">0</span>
    <article class="stage-card">
      <div class="stage-summary">
        <div><div class="stage-meta"><span>STEP 0</span></div>
        <h2>사전학습 준비하기</h2><p>SWEA Solving Club 가입하기</p></div>
        <img class="character" src="assets/welcome.png" alt="반갑게 손을 흔드는 쌓피">
      </div>
      <details data-step="prepare"><summary>SWEA 가입 방법 보기 <span aria-hidden="true"></span></summary>
      <div class="instructions17 swea-guide">
        <h3>Solving Club이란?</h3>
        <p>사전학습 기간 동안 학습 내용과 관련하여 소통할 수 있는 공간으로, Q&amp;A 게시판을 운영합니다.</p>
        <ol><li><div class="swea-signup"><h4>SW Expert Academy 회원가입</h4>
          <a class="button primary small" target="_blank" rel="noopener noreferrer" href="https://swexpertacademy.com/">SWEA 바로가기 ↗</a></div>
          <div class="nickname-guide">
          <dl class="nickname-format">
            <div><dt><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="5"/><path d="M2 22q0-7 10-7t10 7"/></svg>닉네임 양식</dt><dd>이름_SSAFY 학번</dd></div>
            <div><dt><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m7.5 12 3 3 6-6"/></svg>예시</dt><dd>김싸피_1712345</dd></div>
          </dl>
          <div class="nickname-method">
            <strong>닉네임 변경 방법</strong>
            <ol aria-label="닉네임 변경 순서">
              <li>우측 상단 닉네임 클릭</li>
              <li>마이 페이지</li>
              <li>Info</li>
              <li>정보변경</li>
              <li>닉네임 수정</li>
            </ol>
          </div>
          <p><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7v.5"/></svg>SSAFY 학번은 이전에 수신한 입과 안내 문자메시지에서 확인할 수 있습니다.</p></div></li>
        <li><h4>Solving Club 가입 신청</h4>
          <div class="nickname-guide">
            <div class="nickname-method">
              <ol aria-label="Solving Club 가입 신청 순서">
                <li>상단 &lt;TALK&gt; 메뉴</li>
                <li>&lt;Solving Club&gt;</li>
                <li>&lt;SSAFY 17기 사전학습&gt; 검색</li>
                <li>좌측 &lt;Club 가입하기&gt; 클릭</li>
              </ol>
            </div>
          </div></li>
        <li><h4>Club 가입 승인</h4>
          <p>가입 신청은 평일 오전·오후에 순차적으로 확인하여 승인할 예정입니다.</p>
          <p>가입 승인이 되지 않는 경우, 닉네임을 안내된 양식에 맞게 작성했는지 확인해 주시기 바랍니다.</p></li>
        </ol>
      </div></details>
    </article></li>`;
}
