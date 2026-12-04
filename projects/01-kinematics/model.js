export const EPS = 1e-9;
export const radians = (angle) => angle * Math.PI / 180;
export const degrees = (angle) => angle * 180 / Math.PI;

export function forward(q1, q2, l1, l2) {
  const elbow = [l1 * Math.cos(q1), l1 * Math.sin(q1)];
  const tip = [elbow[0] + l2 * Math.cos(q1 + q2), elbow[1] + l2 * Math.sin(q1 + q2)];
  return { elbow, tip, determinant: l1 * l2 * Math.sin(q2) };
}

export function inverse(x, y, l1, l2) {
  const r = Math.hypot(x, y);
  const inner = Math.abs(l1 - l2);
  const outer = l1 + l2;
  const tolerance = EPS * outer;
  if (r < inner - tolerance) return { state: 'inner', solutions: [] };
  if (r > outer + tolerance) return { state: 'outer', solutions: [] };
  if (r === 0 && l1 === l2) return { state: 'infinite', solutions: [[0, Math.PI]] };

  const boundary = Math.min(Math.abs(r - inner), Math.abs(r - outer)) <= tolerance;
  const c2 = (r ** 2 - l1 ** 2 - l2 ** 2) / (2 * l1 * l2);
  const magnitude = boundary ? (r > (inner + outer) / 2 ? 0 : Math.PI) :
    Math.acos(Math.min(1, Math.max(-1, c2)));
  const solutions = (boundary ? [magnitude] : [magnitude, -magnitude]).map((q2) => {
    const q1 = Math.atan2(y, x) - Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2));
    return [Math.atan2(Math.sin(q1), Math.cos(q1)), q2];
  });
  return { state: boundary ? 'boundary' : 'reachable', solutions };
}
