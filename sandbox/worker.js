/* Executed as a blob worker created inside an opaque, CSP-restricted iframe. */
(() => {
  const cdn = 'https://runtime.invalid/';
  let runtime;
  let numpy;
  let matplotlib;
  let busy = false;
  self.onmessage = ({ports}) => {
    self.onmessage = null;
    const channel = ports[0];
    const send = channel.postMessage.bind(channel);
    const pending = new Map();
    let assetSequence = 0;
    const asset = (name) => new Promise((resolve, reject) => {
      const request = ++assetSequence;
      pending.set(request, {resolve,reject});
      send({kind:'asset', request, name});
    });
    const safeFetch = (input) => {
      const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, cdn);
      if (url.origin !== new URL(cdn).origin || url.search || url.hash || !/^\/[a-zA-Z0-9._-]+$/.test(url.pathname)) {
        throw new TypeError('Python worker network access is disabled');
      }
      const name = url.pathname.slice(1);
      const contentType = name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
      return asset(name).then((buffer) => new Response(buffer, {headers:{'Content-Type':contentType}}));
    };
    const loadScript = async (name) => {
      const url = URL.createObjectURL(new Blob([await asset(name)], {type:'text/javascript'}));
      try { importScripts(url); }
      finally { URL.revokeObjectURL(url); }
    };
    Object.defineProperties(globalThis, {
      fetch:{value:safeFetch,writable:false,configurable:false},
      indexedDB:{value:undefined,writable:false,configurable:false},
      caches:{value:undefined,writable:false,configurable:false},
    });
    channel.onmessage = async ({data:job}) => {
      if (job?.kind === 'asset-response') {
        const request = pending.get(job.request);
        pending.delete(job.request);
        if (job.error) request?.reject(new Error(job.error));
        else request?.resolve(job.buffer);
        return;
      }
      if (busy || job?.kind !== 'job') return;
      busy = true;
      let codeScope;
      let testScope;
      try {
        if (!runtime) {
          send({kind:'status', value:'Python 환경을 불러오는 중…'});
          await loadScript('pyodide.asm.js');
          await loadScript('pyodide.js');
          runtime = await loadPyodide({indexURL:cdn});
        }
        if (!numpy) {
          send({kind:'status', value:'NumPy를 불러오는 중…'});
          await runtime.loadPackage('numpy');
          numpy = true;
        }
        const needsPlot = /\bmatplotlib\b/.test(job.code);
        if (needsPlot && !matplotlib) {
          send({kind:'status', value:'Matplotlib을 불러오는 중…'});
          await runtime.loadPackage('matplotlib');
          runtime.runPython('import matplotlib\nmatplotlib.use("Agg")');
          matplotlib = true;
        }
        send({kind:'running', value:'Python 실행 중…'});
        let count = 0;
        const output = (line) => {
          if (count++ < 180) send({kind:'output', value:String(line).slice(0, 2000)});
        };
        runtime.setStdout({batched:output});
        runtime.setStderr({batched:output});
        codeScope = runtime.toPy({});
        if (matplotlib) runtime.runPython('import matplotlib.pyplot as plt\nplt.close("all")\nplt.show = lambda *_, **__: None');
        await runtime.runPythonAsync(job.code, {globals:codeScope});
        if (job.grader) {
          testScope = runtime.toPy({});
          testScope.set('learner', codeScope);
          testScope.set('exercise', job.exercise);
          testScope.set('fixtures', job.cases);
          const grade = runtime.runPython(job.grader + '\nvalidate(exercise, json.loads(fixtures), learner)', {globals:testScope});
          send({kind:'grade', value:JSON.parse(grade)});
        }
        if (matplotlib) {
          const plots = runtime.runPython(`
import io, base64, json
sre_plots = []
for sre_fig in plt.get_fignums()[:3]:
    with io.BytesIO() as buf:
        plt.figure(sre_fig).savefig(buf, format="png", dpi=100)
        if buf.tell() < 2000000:
            sre_plots.append(base64.b64encode(buf.getvalue()).decode())
plt.close("all")
json.dumps(sre_plots)
`);
          for (const value of JSON.parse(plots)) send({kind:'plot', value});
        }
        send({kind:'done'});
      } catch (error) {
        send({kind:'fatal', value:String(error).slice(-5000)});
      } finally {
        codeScope?.destroy();
        testScope?.destroy();
        busy = false;
      }
    };
  };
})();
