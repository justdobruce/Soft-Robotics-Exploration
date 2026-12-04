import { project, lessons, quiz, experiments } from '../projects/01-kinematics/content.js';
import { availability, curriculum } from './curriculum.js';
import { exercises } from '../projects/01-kinematics/exercises.js';
import { RecordStore, activityPattern, namespace, sharedOrigin, stateFor, dayKey, dayStart, activeSeconds, nextActivity, startStudyClock } from './records.js';
import { Sync } from './sync.js';
import { simulatorView, mountTheoryDiagram } from './simulator.js';
import { codingView } from './coding.js';
import { backup, journalView } from './journal.js';
import { icon, escape, progressBar, formatDuration, formatMath, download } from './ui.js';

const nav = [
  ['dashboard', 'Dashboard', 'dashboard'],
  ['learning', 'Learning Space', 'book'],
  ['journal', 'Study Journal', 'journal'],
  ['roadmap', 'Learning Roadmap', 'roadmap'],
  ['settings', 'Settings', 'settings'],
];

const app = document.querySelector('#app');
const records = new RecordStore();
const sync = new Sync(records);
let theme = 'light';
if (!sharedOrigin) {
  try { theme = localStorage.getItem(namespace + '-theme') || 'light'; } catch {}
}
let cleanup;
let currentPage = '';
let currentRoute = '';
let renderScheduled = false;
let stopClock;

app.innerHTML = `<div class="shell">
  <aside class="side">
    <a class="brand" href="#dashboard" aria-label="Soft Robotics Exploration by Bruce">
      <span class="brand-mark">${icon('logo',25)}</span><span><span class="brand-title">Soft Robotics<br>Exploration</span><span class="brand-by">by Bruce</span></span>
    </a>
    <div class="nav-label">학습 워크스페이스</div>
    <nav class="nav" aria-label="주 메뉴">${nav.map(([id,title,symbol]) => `<a href="#${id}" data-nav="${id}">${icon(symbol,18)}<span>${title}</span></a>`).join('')}</nav>
    <div class="side-bottom">
      <a class="side-course" href="#learning"><small>현재 프로젝트</small><strong>Project 01 · Robot Kinematics</strong><span>2-DOF 평면 로봇 팔</span></a>
      <div class="side-profile"><span class="avatar" aria-hidden="true">B</span><div><strong>Bruce</strong><small id="side-status">학습 저장소</small></div></div>
    </div>
  </aside>
  <div class="main-shell">
    <header class="top">
      <div class="top-crumb"><span data-home>학습 공간</span><span data-home>${icon('chevron',13)}</span><span id="crumb">Dashboard</span></div>
      <div class="top-right">
        <span class="date">${icon('calendar',16)} <time datetime="${dayKey()}">${escape(new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Seoul'}).format())}</time></span>
        <a class="status" href="#settings" id="sync-label"><span class="status-dot"></span><span></span></a>
        <button class="icon-button" id="toggle-theme" aria-label="테마 전환"></button>
      </div>
    </header>
    <main id="page" class="page" tabindex="-1"></main>
  </div>
</div>`;
const page = app.querySelector('#page');

function setTheme(next) {
  theme = next === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  if (!sharedOrigin) {
    try { localStorage.setItem(namespace + '-theme',theme); } catch {}
  }
  const button = app.querySelector('#toggle-theme');
  button.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon',18);
  button.setAttribute('aria-label',theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
  window.dispatchEvent(new Event('sretheme'));
}
app.querySelector('#toggle-theme').onclick = () => {
  setTheme(theme === 'dark' ? 'light' : 'dark');
  const select = page.querySelector('#theme');
  if (select) select.value = theme;
};
setTheme(theme);

function updateHeader() {
  app.querySelector('#sync-label span:last-child').textContent = records.failure ? '저장 오류' : sync.label;
  app.querySelector('#side-status').textContent = sync.user ? 'Google 계정 연결됨' : records.persistent ? '이 기기에 저장 중' : '현재 세션';
}

const intro = (title, detail, tail = '') => `<div class="page-intro"><div><h1>${title}</h1><p>${detail}</p></div>${tail}</div>`;
const metric = (title, value, subtitle, name, color = '') => `<article class="metric">
  <div class="metric-head"><span class="tile-icon ${color}">${icon(name,18)}</span>${title}</div>
  <strong>${value}</strong><small>${subtitle}</small></article>`;
const doneRow = (title, current, total, name, color = '') => `<div class="progress-row"><span class="tile-icon ${color}">${icon(name,16)}</span>
  <strong>${title}</strong><span>${current} / ${total}</span>${progressBar(current,total,title)}</div>`;

function roadmapItem(entry, state, minimal = false) {
  const {id,title,description,content} = entry;
  const current = id === 'p01';
  const completion = new Set(curriculum.filter((item) => stateFor(records.all,item.id).isComplete).map((item) => item.id));
  const status = availability(entry,completion);
  const ready = status === 'ready';
  const open = status === 'available' || status === 'completed';
  const label = ({available:'학습 가능',completed:'완료',ready:'Ready for Development',locked:content ? '잠금' : '미구현'})[status];
  const date = state.date && current ? dayKey(state.date) + ' 수료' : '';
  return `<div class="road-item ${current ? 'current' : ''}">
    <span class="road-id">${id.slice(1)}</span>
    <div><strong>${open && content?.href ? `<a href="${content.href}">${title}</a>` : title}</strong>
    <small>${date || (current ? '2-DOF 평면 로봇 팔' : description)}</small></div>
    <span class="pill ${open || ready ? 'good' : ''}">${open || ready ? '' : icon('lock',12)} ${minimal && ready ? '개발 준비' : label}</span></div>`;
}

function dashboard() {
  const events = records.all;
  const state = stateFor(events);
  const count = Number(state.isComplete);
  const today = dayStart(dayKey());
  const active = activeSeconds(events,today,today + 86400000);
  const next = nextActivity(events);
  const attempted = events.some((e) => e.type === 'quiz');
  return {html:`
  ${intro('학습 대시보드','프로젝트 실습으로 로봇공학의 기초부터 익혀 보세요.')}
  <section class="hero" aria-label="현재 프로젝트">
    <div class="hero-copy">
      <div class="hero-tag">${icon('layers',14)} PROJECT 01 ${state.isComplete ? '· 완료' : '· 현재 프로젝트'}</div>
      <h2>Robot Kinematics</h2>
      <div class="hero-ko">2-DOF 평면 로봇 팔</div>
      <p>관절의 움직임을 수식으로 모델링하고, 시뮬레이션과 Python으로 검증합니다.</p>
      <div class="actions">
        <a href="${state.isComplete ? '#learning' : next}" class="btn primary">${icon('play',17)} ${state.isComplete ? '프로젝트 복습' : '학습 계속하기'}</a>
        <a href="#learning/simulation" class="btn secondary">${icon('flask',17)} 시뮬레이터</a>
      </div>
    </div>
  </section>
  <div class="section-title"><h2>학습 현황</h2><span class="section-label">Project 01 기준</span></div>
  <div class="metrics">
    ${metric('프로젝트 진도',state.percent + '%',state.units + ' / ' + state.total + '개 요구사항','chart')}
    ${metric('이론 평가',attempted ? state.best + '점' : '—',attempted ? '최고 점수 · 기준 80점' : '아직 응시 기록 없음','book','blue')}
    ${metric('코딩 검증',state.codeDone.size + ' / ' + exercises.length,'최종 검증 포함','code','purple')}
    ${metric('오늘 학습',formatDuration(active),'활성 시간 · 서울 기준','clock','orange')}
  </div>
  <div class="cols">
    <section class="card">
      <div class="section-title"><h2>프로젝트 진행 현황</h2><a class="text-link" href="#learning">학습 공간</a></div>
      ${doneRow('이론 학습',state.complete.size,lessons.length,'book','blue')}
      ${doneRow('시뮬레이션 실험',state.experimentsDone.size,experiments.length,'flask','orange')}
      ${doneRow('코딩 실습과 최종 검증',state.codeDone.size,exercises.length,'code','purple')}
    </section>
    <section class="card">
      <div class="section-title"><h2>학습 로드맵</h2><a class="text-link" href="#roadmap">전체 보기</a></div>
      <p class="muted small">전체 로드맵 ${count}/${curriculum.length} 완료 · 구현된 프로젝트 ${count}/1 완료</p>
      ${curriculum.slice(0,3).map((item) => roadmapItem(item,state,true)).join('')}
    </section>
  </div>`};
}

function lessonPage(lesson) {
  const complete = stateFor(records.all).complete.has(lesson.id);
  const following = lessons[lessons.findIndex(({id}) => id === lesson.id) + 1];
  const captions = {
    dof:'베이스(원점)에서 첫 링크가 회전하고, 팔꿈치에서 둘째 링크가 첫 링크를 기준으로 회전합니다.',
    fk:'원점에서 팔꿈치까지의 벡터와, 팔꿈치에서 끝점까지의 벡터를 더합니다.',
    ik:'주황색 목표에서 베이스까지의 거리로 삼각형을 만든 뒤 두 관절각을 계산합니다.',
    workspace:'안쪽 원은 접힌 길이, 바깥 원은 펴진 길이입니다. 그 사이가 도달 가능한 영역입니다.',
    singular:'링크가 일직선으로 펴지면 끝점은 순간적으로 링크 길이 방향으로 이동할 수 없습니다.',
  };
  return {
    html:`<article class="card prose">
      <p class="section-label">이론 학습 · ${escape(lesson.concept)}</p><h2>${escape(lesson.title)}</h2>
      <p class="notice spaced"><strong>학습 목표</strong> · ${escape(lesson.goal)}</p>
      ${lesson.sections.map(([head,body]) => `<section><h3>${escape(head)}</h3><p>${escape(body)}</p></section>`).join('')}
      <div class="math" data-math="${escape(lesson.equation)}">${escape(lesson.equation)}</div>
      <figure class="theory-figure"><div class="canvas-box"><canvas data-theory-diagram="${lesson.id}" role="img" aria-label="${escape(captions[lesson.id])}"></canvas></div>
      <figcaption>${escape(captions[lesson.id])}</figcaption></figure>
      <h3>Python으로 읽기</h3><pre>${escape(lesson.code)}</pre>
      <div class="spaced"><h3>이해 확인</h3><p>${escape(lesson.check[0])}</p>
      <details><summary>힌트</summary><p>${escape(lesson.check[1])}</p></details>
      <details><summary>정답과 이유</summary><p>${escape(lesson.check[2])}</p></details></div>
      <p class="muted small spaced">학습 목표를 설명할 수 있고 확인 문제를 풀었다면 완료로 표시하세요.</p>
      <div class="actions spaced"><button class="btn primary" id="complete-lesson" ${complete ? 'disabled' : ''}>${icon('check',16)} ${complete ? '학습 완료' : '이론 학습 완료'}</button>
      <a class="btn secondary" href="${following ? '#learning/theory/' + following.id : '#learning/assessment'}">${following ? '다음 이론' : '이론 평가'}</a>
      <a class="text-link" href="#learning/simulation">시뮬레이터로 확인</a></div>
    </article>`,
    mount(container) {
      const stopDiagram = mountTheoryDiagram(container);
      const button = container.querySelector('#complete-lesson');
      button.onclick = () => {
        records.add('lesson',{lesson:lesson.id});
        button.disabled = true;
        button.textContent = '학습 완료';
        updateLearningMarkers();
      };
      return stopDiagram;
    },
  };
}

function assessment() {
  const best = stateFor(records.all).best;
  return {
    html:`<section class="card prose"><h2>이론 평가</h2>
      <p>문제 ${quiz.length}개 중 4개 이상을 맞히면 통과합니다. 제출하면 각 답의 이유를 확인할 수 있습니다.</p>
      <p class="muted">기록된 최고 점수 · ${records.all.some((e) => e.type === 'quiz') ? best + '점' : '응시 전'}</p>
      <form id="quiz-form" class="spaced">${quiz.map(([question,options],i) => `<fieldset><legend>${i+1}. ${escape(question)}</legend>
        ${options.map((option,j) => `<label class="choice"><input type="radio" name="q${i}" value="${j}" required>${escape(option)}</label>`).join('')}<div data-explanation="${i}"></div>
      </fieldset>`).join('')}<button class="btn primary">평가 제출</button></form>
      <div id="quiz-result" role="status" class="spaced"></div></section>`,
    mount(container) {
      const form = container.querySelector('#quiz-form');
      form.onsubmit = (event) => {
        event.preventDefault();
        const formData = new FormData(form);
        let correct = 0;
        quiz.forEach(([,options,answer,reason],i) => {
          const hit = Number(formData.get('q' + i)) === answer;
          if (hit) correct++;
          const panel = container.querySelector('[data-explanation="' + i + '"]');
          panel.className = 'notice' + (hit ? '' : ' error');
          panel.textContent = `${hit ? '정답' : '정답 · ' + options[answer]}. ${reason}`;
        });
        const score = 100 * correct / quiz.length;
        records.add('quiz',{score});
        container.querySelector('#quiz-result').textContent = `${score}점 · ${score >= 80 ? '통과했습니다.' : '해설을 확인한 후 다시 도전하세요.'}`;
        updateLearningMarkers();
      };
    },
  };
}

function updateLearningMarkers() {
  const state = stateFor(records.all);
  for (const node of page.querySelectorAll('[data-marker]')) {
    const id = node.dataset.marker;
    node.innerHTML = icon(state.complete.has(id) || state.codeDone.has(id) ? 'check' : 'circle',15);
  }
}

function learning(route) {
  const [, area, id] = route.split('/');
  const section = area || 'overview';
  const state = stateFor(records.all);
  const categories = [
    ['overview','프로젝트 개요','#learning'], ['theory','이론 학습','#learning/theory/dof'],
    ['simulation','시뮬레이션','#learning/simulation'], ['coding','코딩 실습','#learning/coding/fk-code'],
    ['assessment','이론 평가','#learning/assessment'],
  ];
  const prefix = intro('학습 공간', 'Project 01 · ' + project.title,
      `<span class="pill good">${state.isComplete ? '프로젝트 완료' : '학습 가능'}</span>`)
    + `<nav class="learn-nav" aria-label="Project 01 학습 단계">${categories.map(([key,title,href]) => `<a href="${href}" class="${key === section ? 'active' : ''}" ${key === section ? 'aria-current="page"' : ''}>${title}</a>`).join('')}</nav>`;
  if (section === 'simulation') {
    const sim = simulatorView(id,records);
    return {...sim, html:prefix + sim.html};
  }
  if (section === 'assessment') {
    const view = assessment();
    return {...view, html:prefix + view.html};
  }
  if (section === 'theory' || section === 'coding') {
    const entries = section === 'theory' ? lessons : exercises;
    const selected = entries.find((item) => item.id === id) || entries[0];
    const view = section === 'theory' ? lessonPage(selected) : codingView(selected,records);
    return {
      html:prefix + `<div class="learn-layout"><aside class="card"><h2>${section === 'theory' ? '이론 목차' : 'Python 실습'}</h2><div class="lessons">
        ${entries.map(({id,title}) => `<a href="#learning/${section}/${id}" class="${id === selected.id ? 'active' : ''}" ${id === selected.id ? 'aria-current="page"' : ''}><span data-marker="${id}">${icon(state.complete.has(id) || state.codeDone.has(id) ? 'check' : 'circle',15)}</span>${escape(title)}</a>`).join('')}
        </div></aside>${view.html}</div>`,
      mount: view.mount,
    };
  }
  return {html:prefix + `<div class="cols">
    <section class="card prose"><p class="section-label">PROJECT 01</p><h2>${project.name}</h2><p>${project.summary}</p>
      <h3>완료 기준</h3><ul><li>이론 ${lessons.length}개 학습 완료</li><li>이론 평가 80점 이상</li><li>시뮬레이션 실험 ${experiments.length}개 기록과 해석 통과</li><li>Python 실습 3개와 최종 프로젝트 자동 검증 통과</li></ul>
      <div class="actions"><a class="btn primary" href="${nextActivity(records.all)}">${state.isComplete ? '학습 로드맵' : '학습 계속하기'}</a>
        <a class="btn secondary" href="./projects/01-kinematics/reference.py" download>Python 참조 구현</a></div>
    </section>
    <section class="card"><h2>이론 학습 목차</h2><div class="lessons">${lessons.map(({id,title}) => `<a href="#learning/theory/${id}">${icon(state.complete.has(id) ? 'check' : 'book',16)}${escape(title)}</a>`).join('')}</div>
    <p class="small muted spaced">모바일과 PC에서 모든 실습을 브라우저로 진행할 수 있습니다.</p></section>
  </div>`};
}

function roadmapPage() {
  const state = stateFor(records.all);
  return {
    html: intro('학습 로드맵','로봇의 운동부터 소프트 로보틱스 연구까지 이어지는 학습 과정입니다.') + `
      <div class="cols"><section class="card"><h2>프로젝트</h2>
      <p class="muted small">전체 ${Number(state.isComplete)}/${curriculum.length} 완료 · 구현 완료 1개</p>
      ${curriculum.map((item) => roadmapItem(item,state)).join('')}</section>
      <section class="card">
        <h2>다음 프로젝트 설계</h2>
        <p>${state.isComplete ? 'Project 02 개발을 요청할 준비가 되었습니다.' : 'Project 01 수료 후 다음 프로젝트의 개발을 요청할 수 있습니다.'}</p>
        <p class="muted small spaced">관심 주제를 적어 두고, 개발을 요청할 때 프롬프트를 복사하세요.</p>
        <div class="controls spaced">
          <label>주제 <input id="topic" maxlength="100" value="Robot Dynamics"></label>
          <label>난이도 <select id="difficulty"><option>초급</option><option>중급</option><option>연구 입문</option></select></label>
          <label>프로그래밍 언어 <input id="language" maxlength="60" value="Python"></label>
        </div>
        <label class="block small spaced">학습 목표 <textarea id="goal" rows="2" maxlength="400">2-DOF 팔의 운동방정식을 유도하고 관성 및 중력 효과를 비교한다.</textarea></label>
        <label class="block small spaced">이론·수학·코딩·시뮬레이션·실험·연구 분석의 비중 <textarea id="emphasis" rows="2" maxlength="400">이론 15%, 수학 20%, 코딩 25%, 시뮬레이션 20%, 실험 10%, 연구 분석 10%</textarea></label>
        <button class="btn primary spaced" id="copy-project">Codex 요청문 만들기</button>
        <textarea class="spaced" aria-label="다음 프로젝트 Codex 요청문" id="project-prompt" readonly hidden rows="5"></textarea>
        <span id="copy-status" class="small block" role="status"></span>
      </section></div>`,
    mount(container) {
      container.querySelector('#copy-project').onclick = async () => {
        const value = (id) => container.querySelector('#' + id).value.trim();
        const output = container.querySelector('#project-prompt');
        output.value = `Soft Robotics Exploration by Bruce에 Project 02 하나를 추가해줘. 주제 ${value('topic')}, 난이도 ${value('difficulty')}, 언어 ${value('language')}. 목표 ${value('goal')} 비중 ${value('emphasis')}. 전용 저장소에서 AGENTS.md와 DEVELOPMENT_STATUS.md를 먼저 읽고, 기존 학습 기록을 보존해줘. 브라우저에서 무료로 학습·실행·검증할 수 있게 구성하고, 내가 첨부한 학습 결과만 참고해줘.`;
        output.hidden = false;
        const message = container.querySelector('#copy-status');
        try { await navigator.clipboard.writeText(output.value); message.textContent = '요청문을 복사했습니다.'; }
        catch { output.select(); message.textContent = '위 요청문을 길게 눌러 복사하세요.'; }
      };
    },
  };
}

function settings() {
  const status = sharedOrigin ? 'GitHub Pages의 공유 오리진에서는 화면을 떠나면 학습 세션이 종료됩니다. 앱 기록은 파일로 백업할 수 있습니다.'
    : sync.enabled ? '승인된 Google 계정으로 로그인하면 이 기기와 다른 기기의 학습 기록을 합칩니다.'
    : '현재 학습 기록은 이 브라우저에 저장됩니다. 다른 기기와 동기화하려면 전용 Firebase 연결이 필요합니다.';
  return {
    html: intro('설정','화면, 계정과 학습 데이터 저장 방식을 관리합니다.') + `
    <div class="cols even">
      <section class="card"><h2>계정과 동기화</h2><p>${status}</p><p class="notice spaced" id="sync-detail" role="status"></p>
        ${sync.enabled ? '<div class="actions spaced"><button class="btn primary" id="google-login">Google 로그인</button><button class="btn secondary" id="logout">로그아웃</button></div>' : ''}
        <p class="muted small spaced">코드와 메모가 포함될 수 있는 백업 파일은 안전한 곳에 보관하세요.</p>
      </section>
      <section class="card"><h2>화면 테마</h2><label for="theme" class="muted small">밝기 모드</label>
        <select id="theme"><option value="light">라이트 모드</option><option value="dark">다크 모드</option></select>
      </section>
      <section class="card"><h2>백업 및 복구</h2><p>하나의 JSON 백업으로 전체 기록을 저장하세요. 가져오기는 기존 기록을 보존하면서 새 ID만 추가합니다.</p>
        <div class="actions spaced"><button class="btn primary" id="backup">${icon('download',16)} 전체 백업</button>
          <button class="btn secondary" id="import">백업 가져오기</button><input id="backup-file" type="file" accept=".json,application/json" hidden></div>
        <p id="backup-status" class="small spaced" role="status"></p>
      </section>
    </div>`,
    mount(container) {
      const select = container.querySelector('#theme');
      select.value = theme;
      select.onchange = () => setTheme(select.value);
      const refresh = () => {
        container.querySelector('#sync-detail').textContent = [sync.label,records.failure || sync.detail].filter(Boolean).join(' · ');
        const login = container.querySelector('#google-login');
        if (login) {
          login.hidden = Boolean(sync.user);
          container.querySelector('#logout').hidden = !sync.user;
        }
      };
      refresh();
      sync.addEventListener('change',refresh);
      container.querySelector('#google-login')?.addEventListener('click', () => sync.login());
      container.querySelector('#logout')?.addEventListener('click', () => sync.logout().catch(refresh));
      container.querySelector('#backup').onclick = () => download(backup(records.all),'soft-robotics-' + dayKey() + '.json');
      const file = container.querySelector('#backup-file');
      container.querySelector('#import').onclick = () => file.click();
      file.onchange = async () => {
        const status = container.querySelector('#backup-status');
        try {
          const selected = file.files[0];
          if (!selected) return;
          if (selected.size > 16e6) throw new Error('16 MB 이하의 백업 파일을 선택하세요.');
          const raw = JSON.parse(await selected.text());
          if (!confirm('백업의 기록을 현재 기록에 합칠까요? 기존 기록과 개인 코드는 덮어쓰지 않습니다.')) return;
          const count = records.import(raw);
          status.textContent = `새 기록 ${count}개를 추가했습니다. 중복 기록은 한 번만 보관됩니다.`;
        } catch (error) {
          status.textContent = error instanceof SyntaxError ? '올바른 JSON 백업 파일을 선택하세요.' : error.message;
        } finally {
          file.value = '';
        }
      };
      return () => sync.removeEventListener('change',refresh);
    },
  };
}

function render(route = location.hash || '#dashboard', focus = false) {
  if (route === '#page') return;
  const destination = route.match(/^#([a-z]+)/)?.[1];
  const current = nav.find(([id]) => id === destination) || nav[0];
  if (route !== currentRoute) stopClock?.();
  const previousCleanup = cleanup;
  cleanup = null;
  previousCleanup?.();
  currentPage = current[0];
  currentRoute = route;
  app.querySelector('#crumb').textContent = current[1];
  app.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === currentPage) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  const view = ({
    dashboard, learning:() => learning(route), journal:() => journalView(records), roadmap:roadmapPage, settings,
  })[currentPage]();
  page.innerHTML = view.html + '<footer class="foot">Soft Robotics Exploration by Bruce · From Robotics Fundamentals to Soft Robotic Intelligence.</footer>';
  formatMath(page);
  cleanup = view.mount?.(page);
  if (focus) {
    window.scrollTo(0,0);
    page.focus({preventScroll:true});
  }
}

sync.addEventListener('change',updateHeader);
records.addEventListener('beforelock',() => { cleanup?.(); cleanup = null; });
for (const transition of ['lock','unlock']) {
  records.addEventListener(transition,() => {
    updateHeader();
    if (currentPage) render(currentRoute);
  });
}
records.addEventListener('storageerror',updateHeader);
records.addEventListener('change',() => {
  if (renderScheduled) return;
  renderScheduled = true;
  queueMicrotask(() => {
    const state = stateFor(records.all);
    renderScheduled = false;
    if (currentPage === 'dashboard' || currentPage === 'roadmap' && state.isComplete && !page.querySelector('input:focus, textarea:focus, select:focus')) render(currentRoute);
    if (currentPage === 'learning') updateLearningMarkers();
  });
});

addEventListener('hashchange',() => {
  if (location.hash === '#page') return page.focus();
  const route = location.hash || '#dashboard';
  render(route,true);
  if (activityPattern.test(route)) records.add('visit',{route});
});
if (!sync.enabled) await records.load();
render();
if (currentPage === 'learning' && activityPattern.test(currentRoute)) records.add('visit',{route:currentRoute});
updateHeader();
sync.init();
stopClock = startStudyClock(records,() => currentPage === 'learning');
if ('serviceWorker' in navigator && !sharedOrigin) navigator.serviceWorker.register('./sw.js').catch(() => {});
