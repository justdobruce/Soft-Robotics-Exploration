import { getProject, initialProject } from './curriculum.js';

const {lessons, experiments, exercises} = getProject(initialProject).content;

export const namespace = 'sre-bruce-v1';
export const sharedOrigin = /(^|\.)github\.io$/i.test(globalThis.location?.hostname || '');
const types = new Set(['visit', 'lesson', 'quiz', 'experiment', 'sim', 'code', 'attempt', 'time', 'note', 'complete']);
const exerciseIds = exercises.map(({id}) => id);
const lessonIds = lessons.map(({id}) => id);
const experimentIds = experiments.map(({id}) => id);
export const activityPattern = /^#learning(?:\/(?:theory\/(?:[a-z-]+)|simulation(?:\/[a-z-]+)?|coding\/[a-z-]+|assessment))?$/;
const idPattern = /^[a-zA-Z0-9-]{12,80}$/;
const maxDate = () => Date.now() + 86400000;

export function validEvent(event) {
  const curriculum = event && getProject(event.project);
  if (!curriculum?.content || event.v !== 1 || !idPattern.test(event.id || '')
    || !types.has(event.type) || !Number.isInteger(event.at) || event.at < 1577836800000 || event.at > maxDate()) return false;
  const d = event.data;
  if (!d || typeof d !== 'object' || Array.isArray(d)) return false;
  const smallText = (s, length) => typeof s === 'string' && s.length <= length;
  const finite = (n) => typeof n === 'number' && Number.isFinite(n);
  switch (event.type) {
    case 'visit': return smallText(d.route, 90) && activityPattern.test(d.route);
    case 'lesson': return lessonIds.includes(d.lesson);
    case 'quiz': return Number.isInteger(d.score) && d.score >= 0 && d.score <= 100;
    case 'experiment': return experimentIds.includes(d.experiment) && Number.isInteger(d.samples) && d.samples >= 2 && d.samples <= 10;
    case 'sim': return [d.x, d.y, d.l1, d.l2, d.q1, d.q2, d.det, d.error].every(finite)
      && smallText(d.state, 25) && (d.experiment === '' || experimentIds.includes(d.experiment))
      && typeof d.sample === 'boolean' && Number.isInteger(d.branch) && Math.abs(d.branch) <= 1;
    case 'code': return exerciseIds.includes(d.exercise) && smallText(d.source, 24000)
      && (d.parent === null || idPattern.test(d.parent));
    case 'attempt': return exerciseIds.includes(d.exercise) && Number.isInteger(d.passed) && d.passed >= 0 && d.passed <= d.total
      && ((d.mode === 'test' && d.total === (d.exercise === 'fk-code' ? 4 : 9)) || (d.mode === 'run' && d.total === 0))
      && (d.revision === null || idPattern.test(d.revision)) && ['done','fatal','timeout','stopped'].includes(d.outcome);
    case 'time': return Number.isInteger(d.start) && Number.isInteger(d.end) && d.start >= 1577836800000
      && d.end <= event.at && d.end > d.start && d.end - d.start <= 65000;
    case 'note': return smallText(d.text, 10000);
    case 'complete': return Object.keys(d).length === 0;
    default: return false;
  }
}

function cleanEvent(event) {
  if (!validEvent(event)) return null;
  const keys = {
    visit: ['route'], lesson: ['lesson'], quiz: ['score'], experiment: ['experiment', 'samples'],
    sim: ['x', 'y', 'l1', 'l2', 'q1', 'q2', 'det', 'error', 'state', 'experiment', 'branch', 'sample'],
    code: ['exercise', 'source', 'parent'], attempt: ['exercise', 'passed', 'total', 'mode', 'revision', 'outcome'],
    time: ['start', 'end'], note: ['text'], complete: [],
  }[event.type];
  return { id:event.id, v:1, project:event.project, at:event.at, type:event.type,
    data:Object.fromEntries(keys.map((key) => [key, event.data[key]])) };
}

function openStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(namespace + '-records', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('events', { keyPath: 'id' });
      request.result.createObjectStore('meta');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export class RecordStore extends EventTarget {
  events = new Map();
  persistent = false;
  db = null;
  channel = null;
  failure = '';

  async load() {
    if (sharedOrigin || !globalThis.indexedDB || this.persistent) return;
    try {
      this.db = await openStore();
      const stored = await this.request('events', 'readonly', (store) => store.getAll());
      const guest = [...this.events.values()];
      this.events.clear();
      for (const raw of stored) {
        const event = cleanEvent(raw);
        if (event) this.events.set(event.id, event);
      }
      this.persistent = true;
      if (globalThis.BroadcastChannel) {
        this.channel = new BroadcastChannel(namespace + '-events');
        this.channel.onmessage = ({data}) => this.merge(data, {broadcast:false});
      }
      this.merge(guest);
      this.dispatchEvent(new Event('unlock'));
    } catch {
      this.failure = '로컬 저장소에 접근할 수 없습니다.';
    }
  }

  lock() {
    if (!this.persistent) return;
    this.dispatchEvent(new Event('beforelock'));
    this.channel?.close();
    this.channel = null;
    this.db?.close();
    this.db = null;
    this.persistent = false;
    this.events.clear();
    this.dispatchEvent(new Event('lock'));
  }

  request(name, mode, call) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(name, mode);
      const request = call(transaction.objectStore(name));
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  }

  getMeta(key) {
    return this.persistent ? this.request('meta', 'readonly', (store) => store.get(key)) : Promise.resolve(undefined);
  }

  setMeta(key, value) {
    return this.persistent ? this.request('meta', 'readwrite', (store) => store.put(value, key)) : Promise.resolve();
  }

  get all() {
    return [...this.events.values()].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  }

  add(type, data, at = Date.now(), project = initialProject) {
    const event = cleanEvent({id:crypto.randomUUID(), v:1, project, type, at, data});
    if (!event) throw new Error('Invalid activity record');
    this.merge([event]);
    return event;
  }

  merge(incoming, {broadcast = true} = {}) {
    if (!Array.isArray(incoming)) return 0;
    const added = [];
    for (const raw of incoming) {
      const event = cleanEvent(raw);
      if (!event || this.events.has(event.id)) continue;
      this.events.set(event.id, event);
      added.push(event);
    }
    if (added.length === 0) return 0;
    if (this.persistent) {
      this.writes = this.request('events', 'readwrite', (store) => {
        for (const event of added) {
          const request = store.add(event);
          request.onerror = (error) => {
            if (request.error?.name === 'ConstraintError') error.preventDefault();
          };
        }
      }).catch(() => {
        this.failure = '기기에 저장할 수 없습니다. 설정에서 백업을 다운로드하세요.';
        this.dispatchEvent(new Event('storageerror'));
      });
    }
    if (broadcast) this.channel?.postMessage(added);
    this.dispatchEvent(new CustomEvent('change', {detail:added}));
    return added.length;
  }

  import(raw) {
    if (!raw || raw.schema !== namespace || raw.version !== 1 || !Array.isArray(raw.events)
      || raw.events.length > 50000 || !raw.events.every(validEvent)) throw new Error('백업 형식 또는 기록이 올바르지 않습니다.');
    return this.merge(raw.events);
  }
}

export function stateFor(events, projectId = initialProject) {
  const content = getProject(projectId)?.content;
  if (!content) return {isComplete:false};
  events = events.filter((event) => event.project === projectId);
  const completedAt = [];
  const ids = (type, key, passed = () => true) => {
    const done = new Set();
    for (const event of events) {
      const value = event.data[key];
      if (event.type === type && !done.has(value) && passed(event.data)) {
        done.add(value);
        completedAt.push(event.at);
      }
    }
    return done;
  };
  const complete = ids('lesson','lesson');
  const experimentsDone = ids('experiment','experiment');
  const codeDone = ids('attempt','exercise',(d) => d.mode === 'test' && d.outcome === 'done' && d.passed === d.total);
  const scores = events.filter((e) => e.type === 'quiz');
  const best = scores.reduce((score,e) => Math.max(score,e.data.score),0);
  const passed = scores.find((e) => e.data.score >= content.passScore);
  if (passed) completedAt.push(passed.at);
  const total = content.lessons.length + content.experiments.length + content.exercises.length + 1;
  const units = complete.size + experimentsDone.size + codeDone.size + Number(Boolean(passed));
  return {
    complete, experimentsDone, codeDone, best, units, total, percent: Math.round(units * 100 / total),
    isComplete: units === total,
    date: units === total ? Math.max(...completedAt) : null,
  };
}

export function nextActivity(events) {
  const state = stateFor(events);
  const last = events.findLast((event) => {
    if (event.type !== 'visit') return false;
    const {route} = event.data;
    const id = route.split('/').at(-1);
    return (route.includes('/theory/') && lessonIds.includes(id) && !state.complete.has(id))
      || (route.includes('/simulation/') && experimentIds.includes(id) && !state.experimentsDone.has(id))
      || (route.includes('/coding/') && exerciseIds.includes(id) && !state.codeDone.has(id))
      || (route.endsWith('/assessment') && state.best < 80);
  });
  if (last) return last.data.route;
  const lesson = lessonIds.find((id) => !state.complete.has(id));
  if (lesson) return '#learning/theory/' + lesson;
  const experiment = experimentIds.find((id) => !state.experimentsDone.has(id));
  if (experiment) return '#learning/simulation/' + experiment;
  if (state.best < 80) return '#learning/assessment';
  const exercise = exerciseIds.find((id) => !state.codeDone.has(id));
  return exercise ? '#learning/coding/' + exercise : '#roadmap';
}

const dateFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit' });
export const dayKey = (at = Date.now()) => dateFormatter.format(new Date(at));
export const dayStart = (day) => Date.parse(day + 'T00:00:00+09:00');

export function activeSeconds(events, start = 0, end = Infinity) {
  const intervals = events.filter((e) => e.type === 'time')
    .map(({data}) => [Math.max(data.start, start), Math.min(data.end, end)])
    .filter(([a, b]) => b > a)
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let last = start;
  for (const [a, b] of intervals) {
    if (b > last) total += b - Math.max(a, last);
    last = Math.max(last, b);
  }
  return total / 1000;
}

export function startStudyClock(records, isStudying) {
  let interaction = Date.now();
  let previous = interaction;
  let pending = null;
  const flush = () => {
    if (pending && pending.end > pending.start) records.add('time', pending);
    pending = null;
  };
  const tick = () => {
    const now = Date.now();
    const end = Math.min(now, interaction + 45000);
    if (isStudying() && !document.hidden && document.hasFocus() && now - previous < 16000 && end > previous) {
      pending ??= {start:previous, end};
      pending.end = end;
      if (end - pending.start >= 55000) flush();
    } else {
      flush();
    }
    previous = now;
  };
  for (const kind of ['pointerdown', 'keydown', 'input', 'touchstart', 'scroll']) {
    addEventListener(kind, () => { interaction = Date.now(); }, {passive:true, capture:true});
  }
  addEventListener('visibilitychange', () => { flush(); previous = Date.now(); });
  addEventListener('blur', () => { flush(); previous = Date.now(); });
  addEventListener('pagehide', flush);
  setInterval(tick, 5000);
  return () => { tick(); flush(); };
}
