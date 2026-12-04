import { experiments } from '../projects/01-kinematics/content.js';
import { forward, inverse, radians, degrees } from '../projects/01-kinematics/model.js';
import { icon, escape } from './ui.js';

const defaults = {q1:30,q2:55,l1:1,l2:.75,x:1.2,y:.65};
const states = {reachable:'두 자세 가능', boundary:'경계 · 특이 자세', inner:'안쪽 도달 불가', outer:'바깥쪽 도달 불가', infinite:'무한 해 · 대표 자세 표시'};
const symbols = {q1:'관절각 θ₁ (°)', q2:'관절각 θ₂ (°)', l1:'링크 길이 L₁ (m)', l2:'링크 길이 L₂ (m)', x:'목표 X (m)', y:'목표 Y (m)'};

function draw(canvas, model, result) {
  const rect = canvas.getBoundingClientRect();
  const width = rect.width;
  const height = rect.height;
  if (!width || !height) return null;
  const dpr = devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const dark = document.documentElement.dataset.theme === 'dark';
  const center = [width / 2, height / 2];
  const reach = model.l1 + model.l2;
  const displayRadius = Math.max(reach, Math.hypot(model.x, model.y) / 1.2);
  const scale = (Math.min(width, height) / 2 - 22) / displayRadius;
  const toPixel = ([x,y]) => [center[0] + x*scale, center[1] - y*scale];
  const circle = ([x,y], r) => {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
  };
  ctx.lineWidth = 1;
  ctx.strokeStyle = dark ? '#3c4b62' : '#dce5ef';
  const gap = scale * (displayRadius < 1 ? .2 : .5);
  for (let i = (center[0] % gap); i < width; i += gap) {
    ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,height); ctx.stroke();
  }
  for (let i = (center[1] % gap); i < height; i += gap) {
    ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(width,i); ctx.stroke();
  }
  circle(center, reach*scale);
  const inner = Math.abs(model.l1-model.l2)*scale;
  if (inner > 0.1) {
    ctx.moveTo(center[0]+inner,center[1]);
    ctx.arc(center[0],center[1],inner,0,Math.PI*2);
  }
  ctx.fillStyle = dark ? '#1c787341' : '#0e968821';
  ctx.fill('evenodd');
  ctx.strokeStyle = dark ? '#5abcaf' : '#2d9c92';
  ctx.setLineDash([5,4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = dark ? '#7990a6' : '#a1b0c2';
  ctx.beginPath();
  ctx.moveTo(0,center[1]); ctx.lineTo(width,center[1]);
  ctx.moveTo(center[0],0); ctx.lineTo(center[0],height);
  ctx.stroke();
  ctx.font = '12px Inter, sans-serif';
  ctx.fillStyle = dark ? '#bac9de' : '#50657c';
  ctx.fillText('+x', width-25, center[1]-6);
  ctx.fillText('+y', center[0]+6, 16);
  const elbow = toPixel(result.elbow);
  const tip = toPixel(result.tip);
  ctx.beginPath();
  ctx.moveTo(...center); ctx.lineTo(...elbow); ctx.lineTo(...tip);
  ctx.strokeStyle = dark ? '#6ed4cc' : '#197b7c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const point of [center, elbow, tip]) {
    circle(point, 5);
    ctx.fillStyle = dark ? '#d7eee9' : '#123a51';
    ctx.fill();
  }
  const [x,y] = toPixel([model.x, model.y]);
  ctx.strokeStyle = dark ? '#ffc380' : '#b36913';
  ctx.lineWidth = 2;
  circle([x,y], 8); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x-11,y); ctx.lineTo(x+11,y);
  ctx.moveTo(x,y-11); ctx.lineTo(x,y+11); ctx.stroke();
  return {center, scale};
}

export function simulatorView(activeExperiment, records) {
  const experiment = experiments.find((item) => item.id === activeExperiment);
  const current = records.all.findLast((event) => event.type === 'sim' && event.data.experiment === (activeExperiment || ''))?.data;
  const model = {...defaults, ...(current || experiment?.values)};
  return {
    html: `<div class="cols">
      <section class="card"><div class="section-title"><h2>로봇 팔 시뮬레이터</h2><span class="pill good">2-DOF · 2R</span></div>
        <div class="canvas-box"><canvas id="arm" role="img" aria-label="작업공간과 평면 로봇 팔"></canvas></div>
        <p class="small muted spaced">청록색 영역은 작업공간, 주황색 십자는 목표입니다. 화면을 눌러 목표를 지정하거나 좌표를 입력하세요.</p>
        <div class="math" data-math="${escape(String.raw`r_{\min}=|L_1-L_2|,\quad r_{\max}=L_1+L_2,\quad \det J=L_1L_2\sin q_2`)}">r_min = |L₁−L₂|, r_max = L₁+L₂, det J = L₁L₂ sin θ₂</div>
        <p class="small muted">평면 강체 모형입니다. 관절 제한, 간섭, 유연성 및 센서 오차는 이 모델의 입력에 포함되지 않습니다.</p>
      </section>
      <section class="card"><h2>모델과 목표 좌표</h2>
        <div id="sim-controls" class="controls">${Object.entries(symbols).map(([key,label]) => {
          const isAngle = key.startsWith('q');
          const length = key.startsWith('l');
          return `<label>${label}<input id="sim-${key}" type="number" value="${model[key]}" min="${isAngle ? -180 : length ? .1 : -10}" max="${isAngle ? 180 : length ? 3 : 10}" step="any" inputmode="decimal">${isAngle ? `<input type="range" data-angle="${key}" aria-label="${label} 슬라이더" min="-180" max="180" step="1" value="${model[key]}">` : ''}</label>`;
        }).join('')}</div>
        <div class="result-grid" id="sim-values" aria-live="polite"></div>
        <div class="actions" id="sim-branches"></div>
        <p class="notice spaced" id="sim-message" role="status"></p>
        <div class="actions spaced">
          <button class="btn secondary" id="record-sim">${icon('journal',16)} 결과 기록</button>
          <button class="btn secondary" id="reset-sim">초기값</button>
        </div>
      </section>
    </div>
    <section class="card spaced"><div class="section-title"><h2>공학 실험</h2></div>
      <div class="actions">${experiments.map(({id,title}) => `<a class="btn ${id === activeExperiment ? 'primary' : 'secondary'}" href="#learning/simulation/${id}">${escape(title)}</a>`).join('')}</div>
      ${experiment ? `<div class="spaced">
        <h3>${escape(experiment.title)}</h3><p>${escape(experiment.goal)}</p>
        <p class="muted small">${experiment.id === 'two-solutions' ? '양의 분기와 음의 분기를 각각 적용하고 결과 기록을 누르세요.'
          : experiment.id === 'outside' ? '첫 결과를 기록한 다음 목표를 (0.1, 0)으로 바꾸고 다시 기록하세요.'
          : '경계에서 해를 적용하고 기록한 뒤 목표 X를 1.70 m로 바꿔 해를 적용하고 다시 기록하세요.'}</p>
        <p id="experiment-samples" class="spaced small" aria-live="polite"></p>
        <fieldset class="spaced"><legend>결과 해석</legend>${experiment.choices.map((choice,index) => `<label class="choice"><input type="radio" name="interpretation" value="${index}">${escape(choice)}</label>`).join('')}</fieldset>
        <button class="btn primary" id="complete-experiment">실험 제출</button>
        <p class="spaced" role="status" id="experiment-result"></p>
      </div>` : '<p class="small muted spaced">실험을 선택하면 초기값과 비교 방법, 완료 조건이 표시됩니다.</p>'}
    </section>`,
    mount(container) {
      const canvas = container.querySelector('#arm');
      let transform;
      let data;
      let chosen = 0;
      let timer;
      let lastKey = '';
      let valid = true;
      const samples = records.all.filter((e) => e.type === 'sim' && e.data.experiment === activeExperiment && e.data.sample === true);
      const fields = Object.fromEntries(Object.keys(symbols).map((key) => [key,container.querySelector('#sim-' + key)]));
      function write() {
        for (const [key, input] of Object.entries(fields)) input.value = model[key];
        container.querySelectorAll('[data-angle]').forEach((input) => { input.value = model[input.dataset.angle]; });
      }
      function message(text) {
        container.querySelector('#sim-message').textContent = text;
      }
      function measure() {
        const actual = forward(radians(model.q1), radians(model.q2), model.l1, model.l2);
        const solved = inverse(model.x, model.y, model.l1, model.l2);
        const error = Math.hypot(actual.tip[0]-model.x, actual.tip[1]-model.y);
        data = {...Object.fromEntries(Object.keys(symbols).map((key) => [key,model[key]])), det:actual.determinant, error,
          state:solved.state, experiment:activeExperiment || '', branch:chosen};
        const metrics = [
          ['끝점 (x, y) · m', actual.tip.map((n) => n.toFixed(3)).join(', ')],
          ['목표까지 잔차 · m', error.toExponential(3)],
          ['작업공간 반경 · m', `${Math.abs(model.l1-model.l2).toFixed(2)} – ${(model.l1+model.l2).toFixed(2)}`],
          ['det J · m²/rad²', actual.determinant.toExponential(3)],
        ];
        container.querySelector('#sim-values').innerHTML = metrics.map(([key,value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('');
        const label = Math.abs(actual.determinant) <= 1e-6 * model.l1 * model.l2 ? ' · 현재 자세 특이 또는 특이 근처' : '';
        message(states[solved.state] + label);
        canvas.setAttribute('aria-label', `로봇 팔 끝점 ${actual.tip.map((n) => n.toFixed(3)).join(', ')} m. ${states[solved.state]}.`);
        const containerButtons = container.querySelector('#sim-branches');
        // Update in place so a keyboard-activated solution can retain focus.
        while (containerButtons.children.length > solved.solutions.length) containerButtons.lastChild.remove();
        for (const [index, solution] of solved.solutions.entries()) {
          if (!containerButtons.children[index]) {
            const button = document.createElement('button');
            button.className = 'btn secondary';
            button.type = 'button';
            button.dataset.solution = index;
            containerButtons.append(button);
          }
          const button = containerButtons.children[index];
          button.textContent = solved.solutions.length === 1 ? 'IK 해 적용' : (index === 0 ? '양의 분기 적용' : '음의 분기 적용');
          button.title = solution.map((q) => degrees(q).toFixed(2) + '°').join(', ');
        }
        transform = draw(canvas, model, actual);
      }
      function save(sample = false) {
        if (!valid || !data) return;
        const serialized = JSON.stringify(data);
        if (sample || serialized !== lastKey) {
          lastKey = serialized;
          const event = records.add('sim', {...data, sample});
          if (sample && activeExperiment) {
            if (!samples.some((e) => Object.keys(data).every((key) => e.data[key] === data[key]))) samples.push(event);
            sampleSummary();
          }
        }
      }
      function schedule() {
        measure();
        clearTimeout(timer);
        timer = setTimeout(save, 750);
      }
      function read() {
        valid = true;
        for (const [key, input] of Object.entries(fields)) {
          if (!input.value || !input.validity.valid) {
            valid = false;
            message('각도 −180~180°, 길이 0.1~3 m, 좌표 −10~10 m 범위에서 입력하세요.');
            return;
          }
          model[key] = Number(input.value);
        }
        chosen = 0;
        container.querySelectorAll('[data-angle]').forEach((input) => { input.value = model[input.dataset.angle]; });
        schedule();
      }
      function sampleSummary() {
        const node = container.querySelector('#experiment-samples');
        if (node) node.textContent = samples.length ? '기록한 상태 · ' + samples.map((e) => states[e.data.state]).slice(-6).join(' / ') : '아직 기록한 결과가 없습니다.';
      }
      container.querySelector('#sim-controls').addEventListener('input', (event) => {
        const key = event.target.dataset.angle;
        if (key) fields[key].value = event.target.value;
        read();
      });
      container.querySelector('#sim-branches').addEventListener('click', (event) => {
        if (!valid) return;
        const index = Number(event.target.dataset.solution);
        const q = inverse(model.x, model.y, model.l1, model.l2).solutions[index];
        if (!q) return;
        [model.q1, model.q2] = q.map(degrees);
        chosen = index === 0 ? 1 : -1;
        write();
        schedule();
      });
      container.querySelector('#record-sim').addEventListener('click', () => {
        save(true);
        if (valid) message(states[data.state] + ' · 결과를 일지에 기록했습니다.');
      });
      container.querySelector('#reset-sim').addEventListener('click', () => {
        Object.assign(model, defaults, experiment?.values);
        valid = true;
        chosen = 0;
        write();
        schedule();
      });
      canvas.addEventListener('click', (event) => {
        if (!transform) return;
        const rect = canvas.getBoundingClientRect();
        const coordinate = (value) => Math.max(-10,Math.min(10,Number(value.toFixed(3))));
        model.x = coordinate((event.clientX - rect.left - transform.center[0]) / transform.scale);
        model.y = coordinate((transform.center[1] - event.clientY + rect.top) / transform.scale);
        write();
        read();
      });
      container.querySelector('#complete-experiment')?.addEventListener('click', () => {
        const response = container.querySelector('[name=interpretation]:checked');
        const result = container.querySelector('#experiment-result');
        const data = samples.map((e) => e.data).filter((d) => d.l1 === experiment.values.l1 && d.l2 === experiment.values.l2);
        const derived = data.filter((d) => d.error <= 1e-8);
        const enough = experiment.id === 'two-solutions'
          ? [1,-1].every((branch) => derived.some((d) => d.branch === branch && d.x === experiment.values.x && d.y === experiment.values.y))
          : experiment.states.every((state) => (state === 'inner' || state === 'outer' ? data : derived).some((d) => d.state === state));
        if (!enough || !response || Number(response.value) !== experiment.answer) {
          result.textContent = !enough ? '안내에 따라 두 조건의 결과를 각각 기록하세요.' : '기록한 결과를 비교하고 해석 문항에 다시 답해 보세요.';
          return;
        }
        records.add('experiment', {experiment:activeExperiment,samples:Math.min(10,data.length)});
        result.textContent = '실험 완료. 기록과 해석을 학습 일지에 반영했습니다.';
      });
      sampleSummary();
      measure();
      const resize = new ResizeObserver(measure);
      resize.observe(canvas);
      addEventListener('sretheme', measure);
      return () => { resize.disconnect(); removeEventListener('sretheme', measure); clearTimeout(timer); if (timer) save(); };
    },
  };
}

export function mountTheoryDiagram(container) {
  const canvas = container.querySelector('[data-theory-diagram]');
  if (!canvas) return;
  const models = {
    dof:{q1:55,q2:-35}, fk:{q1:37,q2:58}, ik:{q1:30,q2:55},
    workspace:{q1:55,q2:-130}, singular:{q1:25,q2:0},
  };
  const model = {...defaults,...models[canvas.dataset.theoryDiagram]};
  const actual = forward(radians(model.q1),radians(model.q2),model.l1,model.l2);
  [model.x,model.y] = actual.tip;
  const redraw = () => draw(canvas,model,actual);
  const resize = new ResizeObserver(redraw);
  resize.observe(canvas);
  addEventListener('sretheme',redraw);
  redraw();
  return () => { resize.disconnect(); removeEventListener('sretheme',redraw); };
}
