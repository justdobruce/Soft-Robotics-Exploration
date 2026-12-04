const paths = {
  logo:'<path d="m4 19 5-5m6-6 5-5M5.5 10.5l5-5m3 13 5-5"/><circle cx="12" cy="12" r="4"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="4" r="2"/>',
  dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.25"/><rect x="14" y="3" width="7" height="7" rx="1.25"/><rect x="3" y="14" width="7" height="7" rx="1.25"/><rect x="14" y="14" width="7" height="7" rx="1.25"/>',
  book:'<path d="M12 7v14M3 4.5h5.5A3.5 3.5 0 0 1 12 8a3.5 3.5 0 0 1 3.5-3.5H21V19h-5.5a4 4 0 0 0-3.5 2 4 4 0 0 0-3.5-2H3Z"/>',
  journal:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4m-4 5h4m-4 5h4m4-9h5m-5 4h5"/>',
  roadmap:'<circle cx="6" cy="5" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="6" cy="19" r="2"/><path d="M6 7v10m12-8v1a4 4 0 0 1-4 4H6"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-.6 2.2-2 .9-2-.9-2 3.4L5 10.3v3.4l-1.6 1.7 2 3.4 2-.9 2 .9.6 2.2h4l.6-2.2 2-.9 2 .9 2-3.4-1.6-1.7v-3.4l1.6-1.7-2-3.4-2 .9-2-.9L14 3z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon:'<path d="M20.5 14.1A8.6 8.6 0 0 1 9.9 3.5a8.9 8.9 0 1 0 10.6 10.6Z"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 4h2m4 0h2"/>',
  chart:'<path d="M4 4v16h16M9 15v-3m5 3V8m5 7V5"/>',
  code:'<path d="m8 6-5 6 5 6m8-12 5 6-5 6m-2-14-4 16"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  play:'<path d="m8 5 12 7-12 7z"/>',
  lock:'<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  flask:'<path d="M9 3h6m-5 0v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3M8 14h8"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  sync:'<path d="M20 7v5h-5M4 17v-5h5m-3.8-3a8 8 0 0 1 13.7-3L20 8M4 16l1.1 2A8 8 0 0 0 19 15"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  file:'<path d="M6 3h8l4 4v14H6zM14 3v5h4m-9 4h6m-6 4h6"/>',
  circle:'<circle cx="12" cy="12" r="8"/>',
  terminal:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
};
export const icon = (name, size = 20) => `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.circle}</svg>`;
export const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const progressBar = (now, max, label) => `<progress value="${now}" max="${max}" aria-label="${escape(label)}"></progress>`;
export function download(text, filename, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분` : minutes ? `${minutes}분` : `${Math.floor(seconds)}초`;
}
export function formatMath(container) {
  const katex = globalThis.katex;
  if (katex) {
    for (const node of container.querySelectorAll('[data-math]')) {
      katex.render(node.dataset.math, node, {displayMode:true, throwOnError:false, trust:false});
    }
  }
}
