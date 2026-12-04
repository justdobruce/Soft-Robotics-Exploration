import { runtimeAssets } from './runtime-assets.js';

export class PythonRunner {
  constructor(report) {
    this.report = report;
  }

  async run(job) {
    if (this.pending) return;
    this.pending = true;
    const token = this.token = {};
    this.report('status', '격리된 실행 환경을 준비하는 중…');
    this.timer = setTimeout(() => this.finish('timeout', '준비 시간 90초를 초과했습니다.'), 90000);
    try {
      const response = await fetch(new URL('../sandbox/worker.js', import.meta.url));
      if (!response.ok) throw new Error('Python 실행 파일을 불러올 수 없습니다.');
      const code = await response.text();
      if (token !== this.token) return;
      if (this.port) return this.port.postMessage(job);
      const frame = document.createElement('iframe');
      frame.sandbox = 'allow-scripts';
      frame.referrerPolicy = 'no-referrer';
      frame.title = '격리된 Python 실행 환경';
      frame.hidden = true;
      this.frame = frame;
      const channel = new MessageChannel();
      this.port = channel.port1;
      this.port.onmessage = ({data}) => {
        if (!this.pending || !data || typeof data.kind !== 'string') return;
        const {kind, value} = data;
        if (kind === 'asset') {
          this.sendAsset(data);
          return;
        }
        if (kind === 'running') {
          clearTimeout(this.timer);
          this.timer = setTimeout(() => this.finish('timeout', '실행 시간 제한 12초를 초과했습니다.'), 12000);
        }
        if (kind === 'done') {
          clearTimeout(this.timer);
          this.pending = false;
        }
        if (kind === 'fatal') {
          this.finish(kind, String(value).slice(-5000));
        } else {
          this.report(kind, value);
        }
      };
      frame.addEventListener('load', () => {
        if (token !== this.token) return;
        frame.contentWindow.postMessage({kind:'sre-runner', worker:code}, '*', [channel.port2]);
        this.port.postMessage(job);
      }, {once:true});
      frame.src = new URL('../sandbox/runner.html', import.meta.url);
      document.body.append(frame);
    } catch (error) {
      if (token === this.token) this.finish('fatal', String(error));
    }
  }

  async sendAsset({request, name}) {
    const port = this.port;
    const token = this.token;
    if (!Number.isInteger(request) || !runtimeAssets.has(name)) {
      port?.postMessage({kind:'asset-response', request, error:'허용되지 않은 Python 파일입니다.'});
      return;
    }
    try {
      const response = await fetch(new URL('../assets/pyodide/' + name, import.meta.url), {credentials:'omit'});
      if (!response.ok) throw new Error('런타임 파일을 불러오지 못했습니다.');
      const buffer = await response.arrayBuffer();
      if (token === this.token) port?.postMessage({kind:'asset-response', request, buffer}, [buffer]);
    } catch {
      if (token === this.token) port?.postMessage({kind:'asset-response', request, error:'런타임 파일을 불러오지 못했습니다.'});
    }
  }

  finish(kind, value) {
    this.token = null;
    clearTimeout(this.timer);
    this.port?.postMessage({kind:'stop'});
    this.port?.close();
    this.frame?.remove();
    this.port = null;
    this.frame = null;
    this.pending = false;
    if (kind) this.report(kind, value);
  }

  stop() {
    if (this.pending) this.finish('stopped', '실행을 중지했습니다.');
  }
}

export function feedback(error) {
  if (/SyntaxError|IndentationError/.test(error)) return '괄호와 콜론이 맞는지, 함수 안이 공백 네 칸으로 들여쓰기 되었는지 확인하세요.';
  if (/NameError|KeyError/.test(error)) return '변수나 함수의 철자, 대소문자, 정의 순서와 반환 딕셔너리 키를 검사하세요.';
  if (/NotImplementedError/.test(error)) return 'TODO를 코드로 채우고 NotImplementedError 줄을 지우세요.';
  if (/ModuleNotFoundError/.test(error)) return '이 실습은 표준 라이브러리, NumPy, Matplotlib을 지원합니다.';
  if (/TypeError/.test(error)) return '인수 개수와 자료형, 반환 형태(튜플·목록·딕셔너리)를 확인하세요.';
  return '마지막 오류 줄의 위치부터 확인하세요. 코드를 간단한 입력으로 실행해 중간 값을 비교해 보세요.';
}
