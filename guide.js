function examGuide() {
  return `<aside class="exam-info"><div><h2>분반테스트 안내</h2><p>분반테스트는 STEP 2. 트랙별 기초 지식 이해 과정의 필수학습 콘텐츠를 바탕으로 출제됩니다.</p><p>본인의 합격 트랙에 해당하는 필수학습 범위를 확인하고 충분히 학습해 주시기 바랍니다.</p><p class="python-warning">Python은 모든 트랙의 AI 교육과정에 필요한 기초 과목으로, 분반테스트 이후의 교육과정 및 평가에도 활용되므로 반드시 학습해 주시기 바랍니다.</p><p>※ 분반테스트 관련 세부 안내는 SWEA Solving Club 내 별도의 공지사항을 확인해 주시기 바랍니다.</p></div><img class="character" src="assets/notice.png" alt="깜짝 놀란 쌓피"></aside>`;
}
function orientation17(choice) {
  return `<div class="orientation"><section class="intro17"><div>
 <p class="eyebrow"><span></span>SSAFY 17기 예비 교육생 여러분, 환영합니다!</p><h1 tabindex="-1">SSAFY 17기 사전학습 소개</h1><p>본 사전학습은 SSAFY 17기 예비 교육생을 대상으로 진행되는 필수 과정입니다.</p><p>정규 교육과정에 앞서 필요한 SW·AI 기초 역량을 갖출 수 있도록 온라인 학습 콘텐츠로 구성되어 있습니다.</p><p>수학적 사고력, 트랙별 프로그래밍 기초 지식, 알고리즘 문제해결, AI 기초수학 및 최신 AI 트렌드를 학습하고, 생성형 AI를 활용한 실습을 통해 SW·AI 개발을 직접 경험할 수 있습니다.</p><p>합격 유형과 트랙에 따라 제공되는 필수학습 및 자율학습 콘텐츠를 확인하고, 정규 교육과정을 위한 기초 역량을 준비해 보세요.</p>
 </div><img class="character" src="assets/hero.png" alt="SSAFY 팻말을 든 쌓피"></section>
 <section class="term17"><h2>학습 기간</h2><strong>2026년 12월 23일 (수) ~ 2027년 1월 17일 (일)</strong></section>
 <section class="steps17"><h2>사전학습 로드맵</h2><ol><li><b>STEP 1</b><h3>수학적 사고력 이해</h3><ul><li>논리적 사고와 문제해결을 위한 기초 역량 학습</li><li>합격 유형별 맞춤 학습</li></ul></li><li><b>STEP 2</b><h3>트랙별 기초 지식 이해</h3><ul><li>전 트랙 공통 Python 기초 학습</li><li>합격 트랙별 Java, C, C++ 등 프로그래밍 기초 학습</li></ul><strong class="exam-badge">필수학습만 · 분반테스트 출제 범위</strong></li><li><b>STEP 3</b><h3>알고리즘 유형별 사전학습</h3><ul><li>프로그래밍 기초 지식을 활용한 알고리즘 문제 풀이</li><li>SW전공/SW비전공에 따른 수준별 문제해결 학습</li></ul></li><li><b>STEP 4</b><h3>AI 기초 학습</h3><ul><li>최신 AI 트렌드 및 AI 활용 역량 학습</li><li>생성형 AI 체험과제</li><li>AI 기초수학 학습</li></ul></li></ol></section>
 ${examGuide()}
 <section class="honors"><h2>우수 학습자 선정 안내</h2><p>사전학습 기간 동안 적극적으로 참여한 교육생을 대상으로 우수 학습자를 선정할 예정입니다.<br>교육생 여러분의 많은 관심과 적극적인 참여 바랍니다.</p><ol><li>생성형 AI 체험과제를 성실히 수행하고, 활용 후기를 인상적으로 작성한 교육생</li><li>SWEA Q&A 게시판에서 질문·답변·팁 공유 등 댓글 활동에 적극적으로 참여한 교육생</li><li>알고리즘 문제 풀이에 적극적으로 참여하고 우수한 성과를 보인 교육생</li><li>AI 기초수학 콘텐츠를 꾸준히 학습한 교육생</li></ol></section>
 <button type="button" class="button primary begin17" data-action="${choice ? "resume" : "start"}">사전학습 시작하기! <span aria-hidden="true">→</span></button></div>`;
}

function guideTab17(active) {
  for (const btn of document.querySelectorAll("[data-guide]")) {
    if (btn.dataset.guide === active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }
}
function examPage17() {
  return '<section class="exam-page" aria-labelledby="exam-title"><h1 tabindex="-1" id="exam-title">분반테스트 안내</h1><div id="exam-png"></div></section>';
}
