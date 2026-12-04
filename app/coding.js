import { exercises, grader, starterPlot } from '../projects/01-kinematics/exercises.js';
import { escape, icon, download } from './ui.js';
import { PythonRunner, feedback } from './runner.js';

const expectedCount = (id) => id === 'fk-code' ? 4 : 9;

export function codingView(exercise, records) {
  const isRevision = (e) => e.type === 'code' && e.data.exercise === exercise.id;
  return {
    html: `<section class="card prose">
      <div class="section-title"><h2>${escape(exercise.title)}</h2><span class="pill good">${escape(exercise.level)}</span></div>
      <p>${escape(exercise.task)}</p><p class="muted"><strong>예상 결과</strong> · ${escape(exercise.expect)}</p>
      <div class="actions spaced">
        <label for="revision-select" class="section-label">저장된 코드</label><select id="revision-select" aria-label="저장된 코드 버전"></select>
        <button id="load-revision" class="btn secondary">버전 불러오기</button>
      </div>
      <div class="spaced">
        <label class="editor-label" for="editor"><span>${icon('code',17)} &nbsp; ${escape(exercise.id)}.py</span><span id="code-state" role="status">자동 저장</span></label>
        <textarea id="editor" class="code" rows="12" maxlength="24000" spellcheck="false" autocapitalize="none" autocomplete="off" aria-describedby="editor-help"></textarea>
      </div>
      <p id="editor-help" class="small muted spaced">TODO를 채운 뒤 Run으로 출력 값을 확인하고 Test로 검증하세요. 입력한 코드는 자동 저장됩니다. 들여쓰기는 공백 네 칸을 사용합니다.</p>
      <div class="actions spaced">
        <button class="btn primary" id="run">${icon('play',16)} Run</button>
        <button class="btn secondary" id="stop" disabled>Stop</button>
        <button class="btn secondary" id="test">Test</button>
        <button class="btn secondary" id="save-code">Save</button>
        <button class="btn secondary" id="reset">Reset</button>
        <button class="btn secondary" id="download-code">${icon('download',16)} Download</button>
      </div>
      <details class="spaced"><summary>단계별 힌트</summary>${exercise.hints.map((hint,index) => `<details><summary>힌트 ${index+1}</summary><p>${escape(hint)}</p></details>`).join('')}</details>
      <details><summary>디버깅 실습</summary><p>${escape(exercise.debug)}</p></details>
      <details><summary>참조 해설 · 풀이 후 확인</summary><pre>${escape(exercise.solution)}</pre><a class="text-link" href="./projects/01-kinematics/reference.py" download>전체 Python 참조 파일</a></details>
      <details><summary>NumPy · Matplotlib 그래프 예제</summary><pre>${escape(starterPlot)}</pre><button id="demo-plot" class="btn secondary">예제 실행</button><p class="muted small">그래프만 실행하며 편집기 내용과 검증 기록은 그대로 유지됩니다.</p></details>
      <div class="spaced" id="python-output">
        <div class="flex-between"><h3>${icon('terminal',17)} 콘솔</h3><span class="status" id="runner-status" role="status">실행 대기</span></div>
        <pre class="console" id="console" aria-label="Python 콘솔 출력"></pre>
        <p id="feedback" role="status"></p>
        <div id="grades" aria-live="polite"></div><div id="plots"></div>
      </div>
    </section>`,
    mount(container) {
      const get = (id) => container.querySelector('#' + id);
      const editor = get('editor');
      const revisionSelect = get('revision-select');
      const output = get('console');
      const state = get('code-state');
      const revisions = () => records.all.filter(isRevision);
      let revision = revisions().at(-1);
      let baseline = revision?.data.source ?? exercise.start;
      editor.value = baseline;
      let draftTimer;
      let result;
      let activeJob;
      let fixturePromise;

      function refreshRevisions() {
        const previous = revisionSelect.value;
        const history = revisions().slice().reverse();
        const parents = new Set(history.map((e) => e.data.parent));
        revisionSelect.innerHTML = '<option value="">버전 선택</option>' + history.map((e,index) =>
          `<option value="${escape(e.id)}">${escape(new Intl.DateTimeFormat('ko-KR',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Seoul'}).format(e.at))} · ${index === 0 ? '최신' : parents.has(e.id) ? '이전' : '별도 버전'}</option>`).join('');
        if (history.some((event) => event.id === previous)) revisionSelect.value = previous;
      }
      function save(force = false) {
        clearTimeout(draftTimer);
        if (editor.value !== baseline || (!revision && force)) {
          revision = records.add('code', {exercise:exercise.id,source:editor.value,parent:revision?.id ?? null});
          baseline = editor.value;
          refreshRevisions();
        }
        state.textContent = records.persistent ? '기기 저장됨' : '현재 세션에 저장됨';
      }

      function report(kind, value) {
        const status = get('runner-status');
        if (kind === 'status' || kind === 'running') status.textContent = value;
        if (kind === 'output' && typeof value === 'string' && output.textContent.length < 36000) {
          output.textContent += value + '\n';
          output.scrollTop = output.scrollHeight;
        }
        if (kind === 'grade' && Array.isArray(value) && value.length === expectedCount(exercise.id)) {
          result = value.map((row) => ({name:String(row?.name).slice(0,110), pass:row?.pass === true, reason:String(row?.reason ?? '').slice(0,260)}));
          const passed = result.filter((row) => row.pass).length;
          get('grades').innerHTML = `<p class="notice">${passed} / ${result.length} 테스트 통과</p><ul class="result-list">${result.map((row) => `<li>${row.pass ? '통과' : '실패'} · ${escape(row.name)}${row.pass ? '' : ' · ' + escape(row.reason)}</li>`).join('')}</ul>`;
        }
        if (kind === 'plot' && typeof value === 'string' && value.length < 2700000 && /^[A-Za-z0-9+/=]+$/.test(value) && get('plots').children.length < 3) {
          const img = document.createElement('img');
          img.className = 'plot spaced';
          img.alt = 'Python Matplotlib 실행으로 생성된 그래프';
          img.src = 'data:image/png;base64,' + value;
          get('plots').append(img);
        }
        if (['done','fatal','timeout','stopped'].includes(kind)) {
          if (kind === 'fatal') {
            output.textContent += value;
            get('feedback').textContent = feedback(value);
          }
          status.textContent = ({done:'실행 완료',fatal:'실행 오류',timeout:'시간 초과',stopped:'실행 중지'})[kind];
          if (kind !== 'done') get('feedback').textContent ||= value || '';
          get('run').disabled = get('test').disabled = get('demo-plot').disabled = false;
          get('stop').disabled = true;
          if (activeJob?.mode && activeJob.mode !== 'demo') records.add('attempt', {
            exercise:exercise.id, mode:activeJob.mode, revision:activeJob.revision, outcome:kind,
            passed:kind === 'done' ? result?.filter((row) => row.pass).length ?? 0 : 0,
            total:activeJob.mode === 'test' ? expectedCount(exercise.id) : 0,
          });
          activeJob = null;
        }
      }
      const runner = new PythonRunner(report);

      async function launch(mode) {
        if (activeJob) return;
        if (mode !== 'demo') save(true);
        activeJob = {mode,revision:revision?.id ?? null};
        const job = activeJob;
        const code = mode === 'demo' ? starterPlot : editor.value;
        result = null;
        output.textContent = '';
        for (const id of ['grades','plots','feedback']) get(id).textContent = '';
        get('run').disabled = get('test').disabled = get('demo-plot').disabled = true;
        get('stop').disabled = false;
        try {
          let cases;
          if (mode === 'test') {
            fixturePromise ??= fetch(new URL('../projects/01-kinematics/cases.json', import.meta.url))
              .then((response) => {
                if (!response.ok) throw new Error('검증 데이터를 불러오지 못했습니다.');
                return response.text();
              }).catch((error) => { fixturePromise = null; throw error; });
            cases = await fixturePromise;
          }
          if (activeJob !== job) return;
          runner.run({kind:'job', code, exercise:exercise.id, grader:mode === 'test' ? grader : '', cases});
        } catch (error) {
          report('fatal', String(error));
        }
      }

      editor.addEventListener('input', () => {
        state.textContent = '저장 중…';
        clearTimeout(draftTimer);
        draftTimer = setTimeout(save, 1300);
      });
      get('load-revision').addEventListener('click', () => {
        const selected = revisions().find((e) => e.id === revisionSelect.value);
        if (!selected) return;
        if (editor.value !== selected.data.source && !confirm('현재 입력을 별도 버전으로 보관하고 선택한 코드를 불러올까요?')) return;
        save();
        revision = selected;
        baseline = editor.value = selected.data.source;
        state.textContent = '저장 버전 열림';
      });
      get('run').addEventListener('click', () => launch('run'));
      get('test').addEventListener('click', () => launch('test'));
      get('demo-plot').addEventListener('click', () => launch('demo'));
      get('stop').addEventListener('click', () => {
        if (runner.pending) runner.stop();
        else if (activeJob) report('stopped', '실행을 중지했습니다.');
      });
      get('save-code').addEventListener('click', () => save(true));
      get('reset').addEventListener('click', () => {
        if (editor.value !== exercise.start && confirm('현재 코드를 별도 버전으로 보관하고 시작 코드로 돌아갈까요?')) {
          save(true);
          editor.value = exercise.start;
          save(true);
        }
      });
      get('download-code').addEventListener('click', () => download(editor.value, exercise.id + '.py', 'text/x-python'));
      const onChange = ({detail}) => { if (detail.some(isRevision)) refreshRevisions(); };
      const flush = () => { if (editor.value !== baseline) save(); };
      records.addEventListener('change', onChange);
      addEventListener('pagehide', flush);
      refreshRevisions();

      return () => {
        records.removeEventListener('change', onChange);
        removeEventListener('pagehide', flush);
        flush();
        clearTimeout(draftTimer);
        if (activeJob) report('stopped', '화면을 이동하여 실행을 중지했습니다.');
        runner.finish();
      };
    },
  };
}
