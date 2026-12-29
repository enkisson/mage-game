// The camera that "took" the picture, and small vector helpers. The picture is 2000 x 1125 points; nearness n = height of a 1.8 m person in points.
export const PW = 2000, PH = 1125, F = 1545, SCALE = 1.8 * F, HORIZON = 400, PITCH = Math.atan((PH / 2 - HORIZON) / F), cosP = Math.cos(PITCH), sinP = Math.sin(PITCH), G = [770, 434], UP = [0, 1, 0];
export const V = (x, y, z) => [x, y, z], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => mul(a, 1 / (len(a) || 1));
export const place = (x, y, n) => { const z = SCALE / n, a = (x - PW / 2) / F * z, b = (PH / 2 - y) / F * z; return [a, b * cosP - z * sinP, -b * sinP - z * cosP]; };
const eye = p => [p[0], p[1] * cosP - p[2] * sinP, -(p[1] * sinP + p[2] * cosP)];
export const inPicture = p => { const e = eye(p); return [PW / 2 + e[0] / e[2] * F, PH / 2 - e[1] / e[2] * F, SCALE / e[2]]; };
// how far to go from p along d until the picture shows it at column x, or at row y
export const toX = (p, d, x) => { const a = eye(p), b = eye(d), K = (x - PW / 2) / F; return (K * a[2] - a[0]) / (b[0] - K * b[2]); };
export const toY = (p, d, y) => { const a = eye(p), b = eye(d), K = (PH / 2 - y) / F; return (K * a[2] - a[1]) / (b[1] - K * b[2]); };
// where the line of sight through x, y meets the level Y, or the upright plane through p with the normal n
export const onLevel = (x, y, Y) => { const d = place(x, y, 1); return mul(d, Y / d[1]); };
export const onPlane = (x, y, p, n) => { const d = place(x, y, 1); return mul(d, dot(p, n) / dot(d, n)); };
