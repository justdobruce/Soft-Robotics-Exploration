import { activeSeconds, dayKey, dayStart, namespace, stateFor, nextActivity } from './records.js';
import { lessons, experiments } from '../projects/01-kinematics/content.js';
import { exercises } from '../projects/01-kinematics/exercises.js';
import { download, escape, formatDuration, icon } from './ui.js';

const DAY = 86400000;
const types = [
  ['daily', '일간 기록'], ['weekly', '주간 보고서'], ['monthly', '월간 보고서'], ['all', '누적 통계'],
];
export const backup = (events) => JSON.stringify({schema:namespace,version:1,exportedAt:new Date().toISOString(),events}, null, 2);
const labelFor = (id) => [...lessons,...exercises,...experiments].find((item) => item.id === id)?.title ?? id;

function timeWindow(day, mode) {
  const date = dayStart(day);
  if (mode === 'all') return [0, Infinity];
  if (mode === 'weekly') {
    const weekday = (new Date(date + 9 * 3600000).getUTCDay() + 6) % 7;
    return [date - weekday * DAY, date + (7 - weekday) * DAY];
  }
  if (mode === 'monthly') {
    const [year, month] = day.split('-').map(Number);
    return [dayStart(day.slice(0,7) + '-01'), Date.UTC(year,month,1) - 9 * 3600000];
  }
  return [date, date + DAY];
}

function dayEvents(events, start, end) {
  return events.filter((event) => event.type === 'time'
    ? event.data.end > start && event.data.start < end
    : event.at >= start && event.at < end);
}

function recordLine({type,data}) {
  switch (type) {
    case 'lesson': return '이론 완료 · ' + labelFor(data.lesson);
    case 'quiz': return '이론 평가 · ' + data.score + '점';
    case 'experiment': return '시뮬레이션 실험 완료 · ' + labelFor(data.experiment);
    case 'sim': return `시뮬레이션 · X ${data.x} m, Y ${data.y} m · L₁ ${data.l1} m, L₂ ${data.l2} m · 잔차 ${data.error.toExponential(2)} m`;
    case 'code': return '저장한 코드 · ' + labelFor(data.exercise);
    case 'attempt': return `${labelFor(data.exercise)} · ${data.mode === 'test' ? data.passed + '/' + data.total + ' 테스트 통과' : 'Python 실행'} · ${({done:'완료',fatal:'오류',timeout:'시간 제한',stopped:'중지'})[data.outcome] ?? '기록'}`;
    case 'note': return '개인 메모';
    case 'complete': return 'Project 01 완료';
    default: return '';
  }
}

function visitedConcept(event) {
  const route = event.data.route;
  const id = route.split('/').at(-1);
  const content = [...lessons,...exercises,...experiments].find((item) => item.id === id);
  if (content) return content.concept ?? content.title;
  if (route.includes('/simulation')) return '평면 로봇 팔 시뮬레이션';
  if (route.includes('/assessment')) return '이론 평가';
  return '';
}

export function journalView(records) {
  let day = dayKey();
  let month = day.slice(0,7);
  let mode = 'daily';
  let noteDraft = '';
  return {
    html: `<div class="page-intro"><div><h1>학습 일지</h1><p>실제 학습 활동과 결과를 날짜별로 돌아봅니다.</p></div></div>
    <div class="stat-tabs" id="journal-tabs">${types.map(([id,title]) => `<button class="btn secondary" data-mode="${id}" aria-pressed="${id === 'daily'}">${title}</button>`).join('')}</div>
    <div class="cols"><section class="card"><div id="journal-report"></div></section>
    <div class="stack"><section class="card"><div id="journal-calendar"></div></section>
    <section class="card"><h2>개인 학습 메모</h2>
      <label class="block small muted" for="journal-note">오늘의 관찰이나 다음에 확인할 점을 적어 두세요.</label>
      <textarea id="journal-note" rows="3" maxlength="10000"></textarea>
      <button class="btn secondary spaced" id="save-note">메모 저장</button>
      <span class="small" role="status" id="note-status"></span>
    </section></div></div>`,
    mount(container) {
      const report = container.querySelector('#journal-report');
      const calendar = container.querySelector('#journal-calendar');
      const note = container.querySelector('#journal-note');

      function render() {
        const events = records.all;
        const [start,end] = timeWindow(day,mode);
        const range = dayEvents(events,start,end);
        const activities = range.filter((e) => !['time','visit','complete'].includes(e.type) && (e.type !== 'sim' || e.data.sample));
        const duration = activeSeconds(range,start,end);
        const before = stateFor(events.filter((e) => e.at < start));
        const after = stateFor(events.filter((e) => e.at < end));
        if (!before.isComplete && after.isComplete) activities.push({id:'p01-derived-completion',type:'complete',at:after.date,data:{}});
        const viewed = [...new Set(range.filter((e) => e.type === 'visit').map(visitedConcept).filter(Boolean))];
        const assessed = [...new Set(range.filter((e) => e.type === 'attempt' && e.data.mode === 'test' && e.data.total > 0 && e.data.passed === e.data.total).map((e) => labelFor(e.data.exercise)))];
        const quizzes = range.filter((e) => e.type === 'quiz');
        const completed = after.units - before.units;
        const title = types.find(([id]) => id === mode)[1];
        const period = mode === 'all' ? '전체 학습 기간' : mode === 'daily' ? day : `${dayKey(start)} ~ ${dayKey(end - 1)}`;
        const existing = new Set([...report.querySelectorAll('[open]')].map((el) => el.dataset.event));
        const summary = [];
        if (viewed.length) summary.push('Project 01에서 ' + viewed.join(', ') + '을(를) 살펴봤습니다.');
        if (completed > 0) summary.push(`학습 요구사항 ${completed}개를 새로 충족했습니다.`);
        if (assessed.length) summary.push('자동 테스트 통과 · ' + assessed.join(', ') + '.');
        if (quizzes.length) summary.push(`이론 평가 최고 ${Math.max(...quizzes.map((e) => e.data.score))}점.`);
        if (!summary.length) summary.push(activities.length ? '저장된 실험, 코드 또는 메모를 아래에서 확인할 수 있습니다.' : '이 기간에 요약할 학습 활동이 없습니다.');
        const next = nextActivity(events);
        report.innerHTML = `<div class="section-title"><div><p class="section-label">${escape(period)} · Asia/Seoul</p><h2>${title}</h2></div><button class="btn secondary" id="export-period">${icon('download',16)} 내보내기</button></div>
          <dl class="result-grid"><div><dt>활성 학습 시간</dt><dd>${formatDuration(duration)}</dd></div><div><dt>기간 종료 시 프로젝트 진도</dt><dd>${after.percent}% · +${completed}개</dd></div>
          <div><dt>코딩 시도</dt><dd>${range.filter((e) => e.type === 'attempt').length}회</dd></div><div><dt>남은 수료 요구사항</dt><dd>${after.total-after.units}개</dd></div></dl>
          <h3>자동 요약</h3><p>${escape(summary.join(' '))}</p>
          <p class="spaced"><a class="text-link" href="${next}">${next === '#roadmap' ? '다음 프로젝트 확인' : '남은 학습 이어가기'}</a></p>
          <div class="journal-items">${activities.slice(-100).reverse().map((event) => `<details data-event="${event.id}" ${existing.has(event.id) ? 'open' : ''}><summary>${escape(recordLine(event))}</summary>
          <small class="muted">${escape(new Intl.DateTimeFormat('ko-KR',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Seoul'}).format(event.at))}</small>
          ${event.type === 'code' ? `<pre>${escape(event.data.source)}</pre>` : ''}
          ${event.type === 'note' ? `<p class="note-output">${escape(event.data.text)}</p>` : ''}
          ${event.type === 'sim' ? `<p>${escape(event.data.state)} · θ₁ ${event.data.q1.toFixed(3)}° · θ₂ ${event.data.q2.toFixed(3)}° · det J ${event.data.det.toExponential(3)}</p>` : ''}</details>`).join('')}</div>
          ${activities.length > 100 ? '<p class="small muted">최근 활동 100개를 표시합니다. 기간 백업에 전체 기록이 포함됩니다.</p>' : ''}`;
        report.querySelector('#export-period').onclick = () => download(backup(range), 'robotics-' + mode + '-' + day + '.json');
        const [year,number] = month.split('-').map(Number);
        const pad = (new Date(Date.UTC(year,number - 1,1)).getUTCDay() + 6) % 7;
        const length = new Date(Date.UTC(year,number,0)).getUTCDate();
        calendar.innerHTML = `<div class="calendar-head"><button class="icon-button" data-shift="-1" aria-label="이전 달">‹</button><h2>${year}년 ${number}월</h2><button class="icon-button" data-shift="1" aria-label="다음 달">›</button></div>
          <div class="calendar-grid">${['월','화','수','목','금','토','일'].map((label) => `<small>${label}</small>`).join('')}${'<span></span>'.repeat(pad)}
          ${Array.from({length}, (_, i) => {
            const key = month + '-' + String(i+1).padStart(2,'0');
            const [a,b] = timeWindow(key,'daily');
            const hasData = events.some((e) => e.type === 'time' ? e.data.end > a && e.data.start < b : e.at >= a && e.at < b);
            return `<button class="${hasData ? 'has-data' : ''}" aria-label="${escape(key + (hasData ? ' 학습 기록 있음' : ''))}" data-day="${key}" aria-pressed="${key === day}">${i+1}</button>`;
          }).join('')}</div>
          <label class="block small muted spaced">날짜 선택 <input type="date" id="journal-date" value="${day}"></label>`;
      }

      function pick(key) {
        day = key;
        month = key.slice(0,7);
        render();
        calendar.querySelector('[data-day="' + key + '"]')?.focus();
      }
      calendar.addEventListener('click', (event) => {
        const key = event.target.dataset.day;
        if (key) return pick(key);
        if (!event.target.dataset.shift) return;
        const [y,m] = month.split('-').map(Number);
        const delta = Number(event.target.dataset.shift);
        month = new Date(Date.UTC(y,m - 1 + delta,2)).toISOString().slice(0,7);
        render();
        calendar.querySelector('[data-shift="' + delta + '"]')?.focus();
      });
      calendar.addEventListener('change', (event) => { if (event.target.value) pick(event.target.value); });
      container.querySelector('#journal-tabs').addEventListener('click', (event) => {
        if (!event.target.dataset.mode) return;
        mode = event.target.dataset.mode;
        container.querySelectorAll('[data-mode]').forEach((button) => button.setAttribute('aria-pressed',button.dataset.mode === mode));
        render();
      });
      note.value = noteDraft;
      note.addEventListener('input', () => { noteDraft = note.value; });
      container.querySelector('#save-note').onclick = () => {
        if (!note.value.trim()) return;
        records.add('note', {text:note.value.trim()});
        note.value = noteDraft = '';
        container.querySelector('#note-status').textContent = '오늘 날짜에 저장했습니다.';
      };
      const onChange = () => { if (!calendar.contains(document.activeElement)) render(); };
      records.addEventListener('change', onChange);
      render();
      return () => records.removeEventListener('change', onChange);
    },
  };
}
