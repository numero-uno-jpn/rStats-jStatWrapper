import * as R from "@numero-uno-jpn/rstats";
import * as M from "@numero-uno-jpn/rstats/multivariate";

const unwrap = value => value && typeof value.toArray === "function" ? value.toArray() : value;
const flat = (x) => { x=unwrap(x); return Array.isArray(x?.[0]) ? x.flat() : x; };
const matrix = (x) => { x=unwrap(x); return Array.isArray(x?.[0]) ? x : [x]; };
const isMatrix = (x) => Array.isArray(unwrap(x)?.[0]);
const asMatrix = (x) => { x=unwrap(x); return isMatrix(x) ? x : [x]; };
const map2 = (a, b, fn) => {
  a=unwrap(a); b=unwrap(b);
  if (!Array.isArray(a)) return Array.isArray(b) ? b.map(v => map2(a, v, fn)) : fn(a, b);
  if (!Array.isArray(b)) return a.map(v => map2(v, b, fn));
  return a.map((v, i) => map2(v, b[i % b.length], fn));
};
const range = x => R.range(flat(x));
const summary = (name, p, field) => R.distSummary(name, p)[field];
const sampleProbability = () => {
  const value = (jStat._random_fn ?? Math.random)();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("random source must return a finite value in [0, 1)");
  }
  return value === 0 ? Number.EPSILON / 2 : value;
};
const INSTANCE = Symbol("jStatWrapperInstance");
const SYNC_ROWS = Symbol("jStatWrapperSyncRows");

function lagrangeValues(x, y, query) {
  const min = Math.min(...x), max = Math.max(...x);
  const outside = query.some(value => value < min || value > max);
  if (!outside) return R.barylag(x, y, query);
  const scale = Math.max(1, ...x.map(Math.abs));
  const nodes = x.map(value => value / scale);
  const weights = nodes.map((node, i) => {
    let sign = 1, logMagnitude = 0;
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const difference = node - nodes[j];
      if (difference === 0) throw new RangeError("Lagrange interpolation nodes must be distinct");
      sign *= Math.sign(difference);
      logMagnitude -= Math.log(Math.abs(difference));
    }
    return { sign, logMagnitude };
  });
  const maxLog = Math.max(...weights.map(weight => weight.logMagnitude));
  const normalizedWeights = weights.map(weight => weight.sign * Math.exp(weight.logMagnitude - maxLog));
  return query.map(value => {
    const point = value / scale;
    const exact = nodes.indexOf(point);
    if (exact >= 0) return y[exact];
    let numerator = 0, denominator = 0;
    for (let i = 0; i < nodes.length; i++) {
      const term = normalizedWeights[i] / (point - nodes[i]);
      numerator += term * y[i];
      denominator += term;
    }
    return numerator / denominator;
  });
}
function iterativeLinearSolve(a, b, x, tolerance, method, omega) {
  if (method === "sor" && !Number.isFinite(omega)) throw new TypeError("SOR requires a finite relaxation parameter");
  const n = a.length;
  if (!Array.isArray(x) || x.length !== n) throw new TypeError("initial guess must match the matrix row count");
  if (a.some(row => row.length !== n)) throw new RangeError("iterative solver requires a square matrix");
  const bIsMatrix = Array.isArray(b[0]);
  const xIsMatrix = Array.isArray(x[0]);
  const columns = xIsMatrix ? x[0].length : 1;
  const rhs = Array.from({length:n}, (_, i) => Array.from({length:columns}, (_, k) => bIsMatrix ? b[i][k] : b[i]));
  let current = xIsMatrix ? x.map(row => row.slice()) : x.map(value => [value]);
  for (let iteration = 0; iteration < 100000; iteration++) {
    const next = current.map(row => row.slice());
    for (let i = 0; i < n; i++) {
      if (a[i][i] === 0) throw new RangeError("zero diagonal entry in iterative solver");
      for (let k = 0; k < columns; k++) {
        let sum = rhs[i][k];
        for (let j = 0; j < n; j++) {
          if (j === i) continue;
          if (method === "jacobi") sum -= a[i][j] * current[j][k];
          else if (method === "seidel") sum -= a[i][j] * (j < i ? next[j][k] : current[j][k]);
          else sum -= a[i][j] * (j < i ? next[j][k] : current[j][k]);
        }
        const gaussSeidelValue = sum / a[i][i];
        next[i][k] = method === "sor" ? (1 - omega) * current[i][k] + omega * gaussSeidelValue : gaussSeidelValue;
      }
    }
    let difference = 0;
    for (let i = 0; i < n; i++) for (let k = 0; k < columns; k++) difference += (next[i][k] - current[i][k]) ** 2;
    current = next;
    if (!(Math.sqrt(difference) > tolerance)) {
      return xIsMatrix ? current : current.map(row => row[0]);
    }
  }
  throw new Error("iterative solver did not converge within 100000 iterations");
}

function jStat(value, ...args) {
  let data;
  if (value?.[INSTANCE]) data = value.toArray();
  else if (Array.isArray(value)) data = typeof args[0] === "function" ? jStat.map(value, args[0]) : value;
  else if (Number.isFinite(value)) data = jStat.seq(value, ...args);
  else data = [];
  const rows = isMatrix(data) ? data : [data];
  const target = { [INSTANCE]: true, data, length: rows.length, toArray: () => rows.length > 1 ? rows.slice() : rows[0] };
  target[SYNC_ROWS] = nextRows => {
    for (const key of Object.keys(target)) {
      if (/^(0|[1-9]\d*)$/.test(key)) delete target[key];
    }
    rows.splice(0, rows.length, ...nextRows);
    data = rows.length > 1 ? rows : rows[0];
    target.data = data;
    target.length = rows.length;
    rows.forEach((row, index) => { target[index] = row; });
  };
  rows.forEach((row, index) => { target[index] = row; });
  if (jStat.fn) Object.setPrototypeOf(target, jStat.fn);
  return new Proxy(target, {
    get(object, key, receiver) {
      if (key in object) return object[key];
      if (typeof key === "string" && /^(0|[1-9]\d*)$/.test(key)) return rows[Number(key)];
      const instanceMember = jStat.fn?.[key];
      if (typeof instanceMember === "function") return (...methodArgs) => instanceMember.apply(receiver, methodArgs);
      const member = jStat[key];
      if (typeof member === "function") return (...methodArgs) => {
        const result = member(data, ...methodArgs);
        return Array.isArray(result) ? jStat(result) : result;
      };
      return member;
    },
    set(object, key, value, receiver) {
      if (key === "length") {
        rows.length = value;
        for (const ownKey of Object.keys(object)) {
          if (/^(0|[1-9]\d*)$/.test(ownKey) && Number(ownKey) >= rows.length) delete object[ownKey];
        }
        data = rows.length > 1 ? rows : rows[0];
        object.data = data;
        return Reflect.set(object, key, value, receiver);
      }
      if (typeof key === "string" && /^(0|[1-9]\d*)$/.test(key)) {
        rows[Number(key)] = value;
        data = rows.length > 1 ? rows : rows[0];
        object.data = data;
        if (rows.length > object.length) object.length = rows.length;
      }
      return Reflect.set(object, key, value, receiver);
    },
    deleteProperty(object, key) {
      if (typeof key === "string" && /^(0|[1-9]\d*)$/.test(key)) {
        delete rows[Number(key)];
        data = rows.length > 1 ? rows : rows[0];
        object.data = data;
      }
      return Reflect.deleteProperty(object, key);
    },
  });
}

Object.assign(jStat, {
  utils: {
    isArray: Array.isArray,
    isFunction: x => Object.prototype.toString.call(x) === "[object Function]",
    isNumber: Number.isFinite,
    toVector: x => flat(x).slice(),
    calcRdx: (n, m) => {
      const value = n > m ? n : m;
      return Math.pow(10, 17 - ~~(Math.log(Math.abs(value)) * Math.LOG10E));
    },
  },
  rows: a => a.length || 1,
  cols: a => a[0]?.length || 1,
  dimensions: a => ({ rows: jStat.rows(a), cols: jStat.cols(a) }),
  row: (a, i) => Array.isArray(i) ? i.map(k => jStat.row(a, k)) : a[i],
  rowa: (a, i) => jStat.row(a, i),
  col: (a, index) => {
    const ids = Array.isArray(index) ? index : [index];
    const out = asMatrix(a).map(row => ids.map(j => row[j]));
    return out;
  },
  cola: (a, index) => jStat.col(a, index).map(row => row[0]),
  diag: a => asMatrix(a).map((r, i) => [r[i]]),
  antidiag: a => {
    const rows = asMatrix(a);
    let column = rows.length - 1;
    return rows.map(row => [row[column--]]);
  },
  diagonal: a => {
    const out = Array.from({ length: a.length }, () => Array(a.length).fill(0));
    a.forEach((v, i) => { out[i][i] = v; });
    return out;
  },
  transpose: a => {
    const rows = asMatrix(a);
    const out = rows[0].map((_, j) => rows.map(row => row[j]));
    return out.length === 1 ? out[0] : out;
  },
  map: (a, f, toAlter = false) => {
    const rows = asMatrix(a);
    const out = toAlter ? rows : rows.map(row => new Array(row.length));
    for (let i = 0; i < rows.length; i++) {
      for (let j = 0; j < rows[i].length; j++) out[i][j] = f(rows[i][j], i, j);
    }
    return out.length === 1 ? out[0] : out;
  },
  cumreduce: (a, f, toAlter = false) => {
    const rows = asMatrix(a);
    const out = toAlter ? rows : rows.map(r => r.slice());
    for (let i = 0; i < out.length; i++) for (let j = 1; j < out[i].length; j++) out[i][j] = f(out[i][j - 1], rows[i][j]);
    return out.length === 1 ? out[0] : out;
  },
  alter: (a, f) => {
    const rows = asMatrix(a);
    rows.forEach((r, i) => r.forEach((v, j) => { r[j] = f(v, i, j); }));
    return a;
  },
  create: (m, n, f) => {
    if (Object.prototype.toString.call(n) === "[object Function]") { f = n; n = m; }
    const result = new Array(m);
    for (let i = 0; i < m; i++) {
      result[i] = new Array(n);
      for (let j = 0; j < n; j++) result[i][j] = f(i, j);
    }
    return result;
  },
  zeros: (m, n) => {
    if (!Number.isFinite(n)) n = m;
    return jStat.create(m, n, () => 0);
  },
  ones: (m, n) => {
    if (!Number.isFinite(n)) n = m;
    return jStat.create(m, n, () => 1);
  },
  rand: (n, m) => {
    if (!Number.isFinite(m)) m = n;
    const random = () => (jStat._random_fn ?? Math.random)();
    return n === undefined ? random() : jStat.create(n, m, random);
  },
  identity: (n, m) => {
    if (!Number.isFinite(m)) m = n;
    return jStat.create(n, m, (i, j) => i === j ? 1 : 0);
  },
  symmetric: a => a.length === (a[0]?.length ?? 0) && a.every((r, i) => r.every((v, j) => v === a[j]?.[i])),
  clear: a => jStat.alter(a, () => 0),
  seq: (a, b, n, f) => {
    const values = [];
    const hival = jStat.utils.calcRdx(a, b);
    const step = (b * hival - a * hival) / ((n - 1) * hival);
    let current = a;
    for (let count = 0; current <= b && count < n; count++) {
      values.push(typeof f === "function" ? f(current, count) : current);
      current = (a * hival + step * hival * (count + 1)) / hival;
    }
    return values;
  },
  arange: (start, end, step) => {
    step = step || 1;
    if (end === undefined) { end = start; start = 0; }
    if (start === end || step === 0 || (start < end && step < 0) || (start > end && step > 0)) return [];
    const out = [];
    if (step > 0) for (let x = start; x < end; x += step) out.push(x);
    else for (let x = start; x > end; x += step) out.push(x);
    return out;
  },
  slice: (a, rcSlice = {}) => {
    const take = (values, spec = {}) => {
      let start = spec.start || 0, end = spec.end || values.length, step = spec.step || 1;
      if (start < 0) start += values.length;
      if (end < 0) end += values.length;
      const out = [];
      if (step === 0 || (start < end && step < 0) || (start > end && step > 0)) return out;
      if (step > 0) for (let i = start; i < end; i += step) out.push(values[i]);
      else for (let i = start; i > end; i += step) out.push(values[i]);
      return out;
    };
    const row = rcSlice.row, col = rcSlice.col;
    if (typeof row === "number") {
      if (typeof col === "number") return a[row][col];
      return take(a[row], col || {});
    }
    if (typeof col === "number") return take(jStat.cola(a, col), row || {});
    return take(a, row || {}).map(values => take(values, col || {}));
  },
  sliceAssign: (a, rcSlice, value) => {
    const indices = (length, spec = {}) => {
      const list = Array.from({length}, (_, i) => i);
      let start = spec.start || 0, end = spec.end || length, step = spec.step || 1;
      if (start < 0) start += length;
      if (end < 0) end += length;
      const out = [];
      if (step === 0 || (start < end && step < 0) || (start > end && step > 0)) return out;
      if (step > 0) for (let i=start;i<end;i+=step) out.push(list[i]);
      else for (let i=start;i>end;i+=step) out.push(list[i]);
      return out;
    };
    const row = rcSlice.row, col = rcSlice.col;
    if (typeof row === "number" && typeof col === "number") return a[row][col] = value;
    if (typeof row === "number") {
      const cols = indices(a[row].length, col || {});
      cols.forEach((j, i) => { a[row][j] = value[i]; });
      return a;
    }
    if (typeof col === "number") {
      const rows = indices(a.length, row || {});
      rows.forEach((i, j) => { a[i][col] = value[j]; });
      return a;
    }
    const rows = indices(a.length, row || {}), cols = indices(a[0].length, col || {});
    const values = Array.isArray(value[0]) ? value : [value];
    rows.forEach((i, ri) => cols.forEach((j, ci) => { a[i][j] = values[ri][ci]; }));
    return a;
  },
  copy: a => a.map(r => Array.isArray(r) ? r.slice() : r),
  setRandom: fn => {
    if (typeof fn !== "function") throw new TypeError("fn is not a function");
    jStat._random_fn = fn;
  },
  extend: (...args) => {
    if (args.length === 1) {
      for (const key in args[0]) jStat[key] = args[0][key];
      return jStat;
    }
    const target = args[0];
    for (let i = 1; i < args.length; i++) {
      for (const key in args[i]) target[key] = args[i][key];
    }
    return target;
  },
  sum: x => R.sum(flat(x)),
  sumsqrd: x => R.sum(flat(x).map(v => v*v)),
  sumsqerr: x => {
    const values = flat(x), mean = R.mean(values);
    return R.sum(values.map(value => (value - mean) ** 2));
  },
  sumrow: x => R.sum(flat(x)),
  product: x => R.prod(flat(x)),
  min: x => { const values = flat(x); return values.length ? range(values)[0] : undefined; },
  max: x => { const values = flat(x); return values.length ? range(values)[1] : undefined; },
  unique: x => R.unique(flat(x)),
  mean: x => R.mean(flat(x)),
  meansqerr: x => jStat.sumsqerr(x) / flat(x).length,
  geomean: x => R.geometricMean(flat(x)),
  median: x => R.median(flat(x)),
  cumsum: x => R.cumsum(flat(x)),
  cumprod: x => R.cumprod(flat(x)),
  diff: x => R.diff(flat(x)),
  rank: x => R.rank(flat(x)),
  mode: x => {
    const data = flat(x);
    if (!data.length) return undefined;
    const values = R.modes(data).value;
    if (values === undefined || (typeof values === "number" && Number.isNaN(values)) ||
        (Array.isArray(values) && (values.length === 0 || values.every(value => Number.isNaN(value))))) {
      return R.unique(data).sort((a, b) => a - b);
    }
    return Array.isArray(values) && values.length === 1 ? values[0] : values;
  },
  range: x => { const values = flat(x); if (!values.length) return NaN; const r=range(values); return r[1]-r[0]; },
  variance: (x, sample = false) => jStat.sumsqerr(x) / (flat(x).length - (sample ? 1 : 0)),
  stdev: (x, sample = false) => Math.sqrt(jStat.variance(x, sample)),
  pooledvariance: groups => {
    const count = groups.reduce((total, group) => total + group.length, 0);
    return R.sum(groups.map(group => jStat.sumsqerr(group))) / (count - groups.length);
  },
  pooledstdev: groups => Math.sqrt(jStat.pooledvariance(groups)),
  deviation: (x, m = R.mean(flat(x))) => flat(x).map(v => v-m),
  meandev: x => R.meanAD(flat(x)),
  meddev: x => R.mad(flat(x), { constant: 1 }),
  coeffvar: x => Math.sqrt(jStat.variance(x)) / R.mean(flat(x)),
  quartiles: x => {
    const values = flat(x).slice().sort((a, b) => a - b);
    const n = values.length;
    return [
      values[Math.round(n / 4) - 1],
      values[Math.round(n / 2) - 1],
      values[Math.round(3 * n / 4) - 1],
    ];
  },
  quantiles: (x, probabilities, alphap = 3 / 8, betap = 3 / 8) => {
    const values = flat(x).slice().sort((a, b) => a - b);
    if (alphap === 3 / 8 && betap === 3 / 8) return R.quantile(values, probabilities, { type: 9 });
    const n = values.length;
    const clip = (value, minimum, maximum) => Math.max(minimum, Math.min(value, maximum));
    return probabilities.map(probability => {
      const m = alphap + probability * (1 - alphap - betap);
      const aleph = n * probability + m;
      const k = Math.floor(clip(aleph, 1, n - 1));
      const gamma = clip(aleph - k, 0, 1);
      return (1 - gamma) * values[k - 1] + gamma * values[k];
    });
  },
  percentile: (x, p, exclusive = false) => {
    const values = flat(x);
    return values.length ? R.quantile(values, p, { type: exclusive ? 6 : 7 }) : undefined;
  },
  percentileOfScore: (x, score, kind) => {
    const values = flat(x);
    if (!values.length) return NaN;
    return kind === "strict"
      ? R.mean(values.map(value => value < score ? 1 : 0))
      : R.ecdf(values)(score);
  },
  histogram: (x, bins = 4) => {
    const values = flat(x);
    if (bins === 0) bins = 4;
    if (!Number.isInteger(bins) || bins < 1) throw new RangeError("bins must be a positive integer");
    if (values.length === 0) return Array(bins).fill(0);
    const [min, max] = R.range(values);
    if (min === max) {
      const counts = Array(bins).fill(0);
      counts[0] = values.length;
      return counts;
    }
    const breaks = Array.from({ length: bins + 1 }, (_, i) => min + (max - min) * i / bins);
    return R.hist(values, { breaks, right: false, includeLowest: true }).counts;
  },
  covariance: (x, y) => R.cov(flat(x), flat(y)),
  corrcoeff: (x, y) => R.cor(flat(x), flat(y)),
  spearmancoeff: (x, y) => R.cor(flat(x), flat(y), { method: "spearman" }),
  stanMoment: (x, n) => { const a=flat(x), m=R.mean(a), s=Math.sqrt(jStat.variance(a)); return R.mean(a.map(v => ((v-m)/s)**n)); },
  skewness: x => R.skewness(flat(x), { type: 1 }),
  kurtosis: x => R.kurtosis(flat(x), { type: 1 }),
  add: (a,b) => map2(a,b,(x,y)=>x+y),
  subtract: (a,b) => map2(a,b,(x,y)=>x-y),
  divide: (a,b) => {
    a=unwrap(a); b=unwrap(b);
    if (Array.isArray(b)) {
      const left = asMatrix(a), right = asMatrix(b);
      const result = R.matMul(left, R.solve(right));
      return result.length === 1 && result[0].length === 1 ? result[0][0] : result;
    }
    return map2(a,b,(x,y)=>x/y);
  },
  multiply: (a,b) => {
    a=unwrap(a); b=unwrap(b);
    if (Array.isArray(a) && Array.isArray(b) && Array.isArray(a[0]) && Array.isArray(b[0])) {
      const result = R.matMul(a,b);
      return result.length === 1 && result[0].length === 1 ? result[0][0] : result;
    }
    return map2(a,b,(x,y)=>x*y);
  },
  outer: (a,b) => R.outer(flat(a),flat(b)),
  dot: (a,b) => {
    a=unwrap(a); b=unwrap(b);
    const leftMatrix = isMatrix(a) ? a : [a];
    const rightMatrix = isMatrix(b) ? b : [b];
    const left = leftMatrix[0]?.length === 1 && leftMatrix.length !== 1 ? jStat.transpose(leftMatrix) : leftMatrix;
    const right = rightMatrix[0]?.length === 1 && rightMatrix.length !== 1 ? jStat.transpose(rightMatrix) : rightMatrix;
    const result = left.map((row, i) => R.sum(row.map((value, j) => value * right[i][j])));
    return result.length === 1 ? result[0] : result;
  },
  pow: (a,p) => map2(unwrap(a),p,(x,y)=>x**y),
  exp: a => jStat.map(unwrap(a), Math.exp),
  log: a => jStat.map(unwrap(a), Math.log),
  abs: a => jStat.map(unwrap(a), Math.abs),
  norm: (a, p = 2) => {
    a=unwrap(a);
    const values = isMatrix(a) ? a[0] : a;
    return Math.pow(R.sum(values.map(value => Math.abs(value) ** p)), 1 / p);
  },
  angle: (a,b) => Math.acos(jStat.dot(unwrap(a),unwrap(b))/(jStat.norm(unwrap(a))*jStat.norm(unwrap(b)))),
  aug: (a,b) => unwrap(a).map((r,i)=>[...r,...(Array.isArray(unwrap(b)[i])?unwrap(b)[i]:[unwrap(b)[i]])]),
  inv: a => R.solve(unwrap(a)),
  det: a => R.det(unwrap(a)),
  gauss_elimination: (a,b) => {
    a=unwrap(a); b=unwrap(b);
    const rhs = Array.isArray(b[0]) ? b.map(row => row[row.length - 1]) : b;
    return R.solve(a, rhs);
  },
  gauss_jordan: (a,b) => {
    a=unwrap(a); b=unwrap(b);
    const solution = R.solve(a,b);
    const values = Array.isArray(solution[0]) ? solution : solution.map(value => [value]);
    const n = a.length;
    return a.map((_, i) => [...Array.from({length:n}, (_, j) => i === j ? 1 : 0), ...values[i]]);
  },
  triaUpSolve: (a,b) => {
    a=unwrap(a);
    const rhs=unwrap(b), matrixMode=Array.isArray(rhs[0]);
    if (!matrixMode) return R.backsolve(a,rhs);
    const columns=rhs[0].map((_,j)=>R.backsolve(a,rhs.map(row=>row[j])));
    return columns[0].map((_,i)=>columns.map(column=>column[i]));
  },
  triaLowSolve: (a,b) => {
    a=unwrap(a);
    const rhs=unwrap(b), matrixMode=Array.isArray(rhs[0]);
    if (!matrixMode) return R.forwardsolve(a,rhs);
    const columns=rhs[0].map((_,j)=>R.forwardsolve(a,rhs.map(row=>row[j])));
    return columns[0].map((_,i)=>columns.map(column=>column[i]));
  },
  lu: a => {
    a=unwrap(a);
    const n = a.length;
    if (a.some(row => row.length !== n)) throw new RangeError("lu requires a square matrix");
    const lower = jStat.identity(n);
    const upper = jStat.zeros(n, n);
    for (let i = 0; i < n; i++) {
      for (let k = i; k < n; k++) {
        let sum = 0;
        for (let j = 0; j < i; j++) sum += lower[i][j] * upper[j][k];
        upper[i][k] = a[i][k] - sum;
      }
      if (upper[i][i] === 0) throw new RangeError("matrix requires pivoting for LU decomposition");
      for (let k = i + 1; k < n; k++) {
        let sum = 0;
        for (let j = 0; j < i; j++) sum += lower[k][j] * upper[j][i];
        lower[k][i] = (a[k][i] - sum) / upper[i][i];
      }
    }
    return [lower, upper];
  },
  cholesky: a => R.t(R.chol(unwrap(a))),
  lstsq: (a,b) => {
    a=unwrap(a);
    const rhs=unwrap(b), matrixMode=Array.isArray(rhs[0]);
    if (!matrixMode) return R.qrSolve(unwrap(a),rhs);
    const columns=rhs[0].map((_,j)=>R.qrSolve(unwrap(a),rhs.map(row=>row[j])));
    return columns[0].map((_,i)=>columns.map(column=>column[i]));
  },
  householder: input => {
    input=unwrap(input);
    const m = input.length, n = input[0]?.length ?? 0;
    if (m !== n) throw new RangeError("householder requires a square matrix");
    let a = input.map(row => row.slice());
    for (let i = 0; i < m - 1; i++) {
      const alphaMagnitude = Math.sqrt(R.sum(a.slice(i + 1).map(row => row[i] * row[i])));
      const alpha = (a[i + 1][i] > 0 ? -1 : 1) * alphaMagnitude;
      const r = Math.sqrt((alpha * alpha - a[i + 1][i] * alpha) / 2);
      if (r <= Number.EPSILON) continue;
      const w = Array.from({length:m}, (_, k) => [k === i + 1 ? (a[i + 1][i] - alpha) / (2 * r) : k > i + 1 ? a[k][i] / (2 * r) : 0]);
      const outer = R.matMul(w, R.t(w));
      const reflector = jStat.identity(m).map((row, r) => row.map((value, c) => value - 2 * outer[r][c]));
      a = R.matMul(reflector, R.matMul(a, reflector));
    }
    return a;
  },
  jacobi: a => { const z=R.eigen(unwrap(a),{symmetric:true}); return [z.vectors,z.values]; },
  PCA: x => {
    x=unwrap(x);
    const observations = R.t(x);
    const fit = M.princomp(observations);
    const n = observations.length;
    return [x, fit.sdev.map(value => value * value * n / (n - 1)), R.t(fit.loadings), R.t(fit.scores)];
  },
  gauss_quadrature: () => { throw new Error("gauss_quadrature not yet implemented"); },
  QR: a => { const z = R.qr(unwrap(a), { tol: 0 }); return [R.qrQ(z), R.qrR(z)]; },
  gauss_jacobi: (a,b,x,tolerance) => iterativeLinearSolve(unwrap(a),unwrap(b),unwrap(x),tolerance,"jacobi"),
  gauss_seidel: (a,b,x,tolerance) => iterativeLinearSolve(unwrap(a),unwrap(b),unwrap(x),tolerance,"seidel"),
  SOR: (a,b,x,tolerance,omega) => iterativeLinearSolve(unwrap(a),unwrap(b),unwrap(x),tolerance,"sor",omega),
  rungekutta: (f,h,end,start,initial,order) => {
    if (order !== 2 && order !== 4) return initial;
    if (!(h > 0) || !Number.isFinite(h) || end < start) throw new RangeError("rungekutta requires a positive step and end >= start");
    const times = [start];
    for (let t = start; t <= end;) {
      const next = t + h;
      if (next === t) throw new RangeError("step is too small to advance time");
      times.push(next);
      t = next;
    }
    const result = R.ode([initial], times, (t, y) => [f(t, y[0])], [], { method: order === 2 ? "rk2" : "rk4" });
    return result[result.length - 1][1];
  },
  cubic_spline: (x,y,value) => R.spline(x,y,{xout:[value],method:"natural"}).y[0],
  qscore: (...args) => {
    let mean1, mean2, n1, n2, sd;
    if (typeof args[0] === "number") [mean1,mean2,n1,n2,sd] = args;
    else { mean1=R.mean(args[0]); mean2=R.mean(args[1]); n1=args[0].length; n2=args[1].length; sd=args[2]; }
    return Math.abs(mean1-mean2)/(sd*Math.sqrt((1/n1+1/n2)/2));
  },
  qtest: (...args) => {
    let q, n, k;
    if (args.length === 3) [q,n,k] = args;
    else if (args.length === 7) { q=jStat.qscore(...args.slice(0,5)); n=args[5]; k=args[6]; }
    else { q=jStat.qscore(...args.slice(0,3)); n=args[3]; k=args[4]; }
    return R.ptukey(q,k,n-k,{lowerTail:false});
  },
  richardson: (xValues, fValues, x, step) => {
    const position = value => xValues.indexOf(value);
    const center = position(x);
    const minimumStep = Math.abs(x - xValues[center + 1]);
    const estimates = [];
    while (step >= minimumStep) {
      const plus = position(x + step);
      const minus = 2 * center - plus;
      if (center < 0 || plus < 0 || minus < 0 || minus >= fValues.length) break;
      estimates.push((fValues[plus] - 2 * fValues[center] + fValues[minus]) / (step * step));
      step /= 2;
    }
    let order = 1;
    while (estimates.length > 1) {
      const factor = 4 ** order;
      for (let i = 0; i < estimates.length - 1; i++) estimates[i] = (factor * estimates[i + 1] - estimates[i]) / (factor - 1);
      estimates.pop();
      order++;
    }
    return estimates;
  },
  romberg: (f,a,b,_order) => [R.integrate(f,a,b).value],
  simpson: (f,a,b,_n) => R.integrate(f,a,b).value,
  hermite: (x,y,dy,z) => {
    const values = R.hermiteInterp(x,y,dy,Array.isArray(z)?z:[z]);
    return Array.isArray(z) ? values : values[0];
  },
  lagrange: (x,y,z) => {
    const values = lagrangeValues(x, y, Array.isArray(z) ? z : [z]);
    return Array.isArray(z) ? values : values[0];
  },
  zscore: (value, meanOrData, sdOrSample, _sides) => {
    if (typeof meanOrData === "number") return (value - meanOrData) / sdOrSample;
    const data = flat(meanOrData);
    return (value - R.mean(data)) / jStat.stdev(data, Boolean(sdOrSample));
  },
  significant: (p,alpha) => p<alpha,
});

const dist = (pdf, cdf, inv, sample, fields) => ({
  pdf, cdf, inv,
  ...(sample ? { sample: (...args) => inv(sampleProbability(), ...args) } : {}),
  ...fields,
});
jStat.normal = dist(
  (x,m=0,s=1)=>R.dnorm(x,{mean:m,sd:s}),
  (x,m=0,s=1)=>R.pnorm(x,{mean:m,sd:s}),
  (p,m=0,s=1)=>R.qnorm(p,{mean:m,sd:s}),
  (n,m=0,s=1)=>R.rnorm(n,{mean:m,sd:s}),
  { mean:(m=0)=>m, median:(m=0)=>m, mode:(m=0)=>m, variance:(_m=0,s=1)=>s*s }
);
jStat.studentt = dist((x,df)=>R.dt(x,df),(x,df)=>R.pt(x,df),(p,df)=>R.qt(p,df),(n,df)=>R.rt(n,df),{
  mean:df=>summary("t",{df},"mean"),median:()=>0,mode:()=>0,variance:df=>summary("t",{df},"variance")
});
jStat.centralF = dist((x,a,b)=>R.df(x,a,b),(x,a,b)=>R.pf(x,a,b),(p,a,b)=>R.qf(p,a,b),(n,a,b)=>R.rf(n,a,b),{
  mean:(a,b)=>summary("f",{df1:a,df2:b},"mean"),mode:(a,b)=>summary("f",{df1:a,df2:b},"mode"),variance:(a,b)=>summary("f",{df1:a,df2:b},"variance")
});
jStat.chisquare = dist((x,df)=>R.dchisq(x,df),(x,df)=>R.pchisq(x,df),(p,df)=>R.qchisq(p,df),(n,df)=>R.rchisq(n,df),{
  mean:df=>summary("chisq",{df},"mean"),median:df=>summary("chisq",{df},"median"),mode:df=>summary("chisq",{df},"mode"),variance:df=>2*df
});
jStat.beta = dist((x,a,b)=>R.dbeta(x,a,b),(x,a,b)=>R.pbeta(x,a,b),(p,a,b)=>R.qbeta(p,a,b),(n,a,b)=>R.rbeta(n,a,b),{
  mean:(a,b)=>a/(a+b),median:(a,b)=>R.qbeta(.5,a,b),mode:(a,b)=>summary("beta",{shape1:a,shape2:b},"mode"),variance:(a,b)=>a*b/((a+b)**2*(a+b+1))
});
jStat.gamma = dist((x,shape,scale=1)=>R.dgamma(x,shape,{scale}),(x,shape,scale=1)=>R.pgamma(x,shape,{scale}),(p,shape,scale=1)=>R.qgamma(p,shape,{scale}),(n,shape,scale=1)=>R.rgamma(n,shape,{scale}),{
  mean:(shape,scale=1)=>shape*scale,mode:(shape,scale=1)=>Math.max(0,(shape-1)*scale),variance:(shape,scale=1)=>shape*scale*scale
});
jStat.exponential = dist((x,rate=1)=>R.dexp(x,{rate}),(x,rate=1)=>R.pexp(x,{rate}),(p,rate=1)=>R.qexp(p,{rate}),(n,rate=1)=>R.rexp(n,{rate}),{
  mean:(r=1)=>1/r,median:(r=1)=>Math.log(2)/r,mode:()=>0,variance:(r=1)=>1/(r*r)
});
jStat.uniform = dist((x,a=0,b=1)=>R.dunif(x,{min:a,max:b}),(x,a=0,b=1)=>R.punif(x,{min:a,max:b}),(p,a=0,b=1)=>R.qunif(p,{min:a,max:b}),(n,a=0,b=1)=>R.runif(n,{min:a,max:b}),{
  mean:(a=0,b=1)=>(a+b)/2,median:(a=0,b=1)=>(a+b)/2,mode:()=>NaN,variance:(a=0,b=1)=>(b-a)**2/12
});
jStat.cauchy = dist((x,l=0,s=1)=>R.dcauchy(x,{location:l,scale:s}),(x,l=0,s=1)=>R.pcauchy(x,{location:l,scale:s}),(p,l=0,s=1)=>R.qcauchy(p,{location:l,scale:s}),(n,l=0,s=1)=>R.rcauchy(n,{location:l,scale:s}),{
  median:(l=0)=>l,mode:(l=0)=>l
});
jStat.weibull = dist((x,scale,shape)=>R.dweibull(x,shape,{scale}),(x,scale,shape)=>R.pweibull(x,shape,{scale}),(p,scale,shape)=>R.qweibull(p,shape,{scale}),(n,scale,shape)=>R.rweibull(n,shape,{scale}),{
  mean:(s,k)=>s*R.gamma(1+1/k),median:(s,k)=>s*Math.pow(Math.LN2,1/k),mode:(s,k)=>k>1?s*Math.pow((k-1)/k,1/k):0,variance:(s,k)=>s*s*(R.gamma(1+2/k)-R.gamma(1+1/k)**2)
});
jStat.lognormal = dist((x,m=0,s=1)=>R.dlnorm(x,{meanlog:m,sdlog:s}),(x,m=0,s=1)=>R.plnorm(x,{meanlog:m,sdlog:s}),(p,m=0,s=1)=>R.qlnorm(p,{meanlog:m,sdlog:s}),(n,m=0,s=1)=>R.rlnorm(n,{meanlog:m,sdlog:s}),{
  mean:(m=0,s=1)=>Math.exp(m+s*s/2),median:(m=0)=>Math.exp(m),mode:(m=0,s=1)=>Math.exp(m-s*s),variance:(m=0,s=1)=>(Math.exp(s*s)-1)*Math.exp(2*m+s*s)
});
jStat.binomial = {pdf:(x,n,p)=>R.dbinom(x,n,p),cdf:(x,n,p)=>R.pbinom(x,n,p)};
jStat.negbin = {pdf:(x,n,p)=>R.dnbinom(x,n,{prob:p}),cdf:(x,n,p)=>R.pnbinom(x,n,{prob:p})};
jStat.hypgeom = {pdf:(x,N,m,n)=>R.dhyper(x,m,N-m,n),cdf:(x,N,m,n)=>R.phyper(x,m,N-m,n)};
jStat.poisson = {
  pdf:(x,l)=>R.dpois(x,l),cdf:(x,l)=>R.ppois(x,l),mean:l=>l,variance:l=>l,
  sample:(l)=>R.qpois(sampleProbability(),l),
  sampleSmall:(l)=>R.qpois(sampleProbability(),l),
  sampleLarge:(l)=>R.qpois(sampleProbability(),l)
};
jStat.tukey = {cdf:(q,k,df)=>R.ptukey(q,k,df),inv:(p,k,df)=>R.qtukey(p,k,df)};
jStat.noncentralt = {pdf:(x,df,ncp)=>R.dt(x,df,{ncp}),cdf:(x,df,ncp)=>R.pt(x,df,{ncp})};
jStat.triangular = {pdf:(x,a,b,c)=>R.dtriang(x,{a,b,c}),cdf:(x,a,b,c)=>R.ptriang(x,{a,b,c}),inv:(p,a,b,c)=>R.qtriang(p,{a,b,c}),sample:(a,b,c)=>R.qtriang(sampleProbability(),{a,b,c}),mean:(a,b,c)=>(a+b+c)/3,median:(a,b,c)=>summary("triang",{a,b,c},"median"),mode:(_a,_b,c)=>c,variance:(a,b,c)=>(a*a+b*b+c*c-a*b-a*c-b*c)/18};
jStat.arcsine = {pdf:(x,a,b)=>R.darcsine(x,{a,b}),cdf:(x,a,b)=>R.parcsine(x,{a,b}),inv:(p,a,b)=>R.qarcsine(p,{a,b}),sample:(a,b)=>R.qarcsine(sampleProbability(),{a,b}),mean:(a,b)=>(a+b)/2,median:(a,b)=>(a+b)/2,mode:()=>NaN,variance:(a,b)=>(b-a)**2/8};
jStat.laplace = {pdf:(x,mu=0,sigma=1)=>R.dlaplace(x,{mu,sigma}),cdf:(x,mu=0,sigma=1)=>R.plaplace(x,{mu,sigma}),mean:(mu=0)=>mu,median:(mu=0)=>mu,mode:(mu=0)=>mu,variance:(_mu=0,sigma=1)=>2*sigma*sigma,sample:(mu=0,sigma=1)=>R.qlaplace(sampleProbability(),{mu,sigma})};
jStat.pareto = {pdf:(x,scale,shape)=>R.dpareto(x,{a:shape,b:scale}),cdf:(x,scale,shape)=>R.ppareto(x,{a:shape,b:scale}),inv:(p,scale,shape)=>R.qpareto(p,{a:shape,b:scale}),mean:(scale,shape)=>shape>1?shape*scale/(shape-1):Infinity,median:(scale,shape)=>scale*Math.pow(2,1/shape),mode:scale=>scale,variance:(scale,shape)=>shape>2?scale*scale*shape/((shape-1)**2*(shape-2)):Infinity};
jStat.invgamma = {
  pdf:(x,a,b)=>R.dinvgamma(x,a,{beta:b}),
  cdf:(x,a,b)=>R.pinvgamma(x,a,{beta:b}),
  inv:(p,a,b)=>R.qinvgamma(p,a,{beta:b}),
  sample:(a,b)=>R.qinvgamma(sampleProbability(),a,{beta:b}),
  mean:(a,b)=>summary("invgamma",{alpha:a,beta:b},"mean"),
  mode:(a,b)=>summary("invgamma",{alpha:a,beta:b},"mode"),
  variance:(a,b)=>summary("invgamma",{alpha:a,beta:b},"variance")
};
jStat.kumaraswamy = {pdf:(x,a,b)=>R.dkumar(x,a,b),cdf:(x,a,b)=>R.pkumar(x,a,b),inv:(p,a,b)=>R.qkumar(p,a,b),mean:(a,b)=>summary("kumar",{a,b},"mean"),median:(a,b)=>summary("kumar",{a,b},"median"),mode:(a,b)=>summary("kumar",{a,b},"mode"),variance:(a,b)=>summary("kumar",{a,b},"variance")};

const distributionNames = [
  "beta", "centralF", "cauchy", "chisquare", "exponential", "gamma", "invgamma",
  "kumaraswamy", "laplace", "lognormal", "noncentralt", "normal", "pareto",
  "studentt", "weibull", "uniform", "binomial", "negbin", "hypgeom", "poisson",
  "triangular", "tukey", "arcsine",
];
for (const name of distributionNames) {
  const api = jStat[name];
  for (const method of ["pdf", "cdf", "inv"]) {
    if (typeof api[method] === "function") {
      const scalarMethod = api[method];
      api[method] = (x, ...args) => Array.isArray(x) ? NaN : scalarMethod(x, ...args);
    }
  }
  const Distribution = function(a, b, c) {
    if (!(this instanceof Distribution)) return new Distribution(a, b, c);
    this._a = a;
    this._b = b;
    this._c = c;
    return this;
  };
  Object.assign(Distribution, api);
  const parameters = instance => [instance._a, instance._b, instance._c];
  const valuesOf = value => value && typeof value.toArray === "function" ? value.toArray() : value;
  for (const method of ["pdf", "cdf", "inv"]) {
    Distribution.prototype[method] = function(x) {
      const args = parameters(this);
      if (!x && x !== 0) x = valuesOf(this.data);
      if (x?.[INSTANCE]) x = valuesOf(x);
      const evaluate = value => Array.isArray(value)
        ? value.map(evaluate)
        : Distribution[method](value, ...args);
      const result = evaluate(x);
      return Array.isArray(x) ? jStat(result) : result;
    };
  }
  for (const method of ["mean", "median", "mode", "variance"]) {
    Distribution.prototype[method] = function() {
      return Distribution[method](...parameters(this));
    };
  }
  Distribution.prototype.sample = function(target) {
    if (target === undefined) {
      if (typeof Distribution.sample !== "function") throw new TypeError(name + ".sample is not available");
      return Distribution.sample(...parameters(this));
    }
    const output = target?.[INSTANCE] ? target.toArray() : target;
    if (!Array.isArray(output)) throw new TypeError("sample target must be an array or jStat instance");
    if (typeof Distribution.sample !== "function") throw new TypeError(name + ".sample is not available");
    const count = output.reduce((total, row) => total + (Array.isArray(row) ? row.length : 1), 0);
    const samples = Array.from({ length: count }, () => Distribution.sample(...parameters(this)));
    let index = 0;
    const fill = value => Array.isArray(value) ? value.map(fill) : samples[index++];
    const generated = fill(output);
    const assign = (destination, source) => {
      for (let i = 0; i < destination.length; i++) {
        if (Array.isArray(destination[i])) assign(destination[i], source[i]);
        else destination[i] = source[i];
      }
    };
    assign(output, generated);
    return target;
  };
  jStat[name] = Distribution;
}

Object.assign(jStat, {
  gammaln: x=>R.lgamma(x), loggam:x=>R.lgamma(x), gammafn:x=>R.gamma(x),
  gammap:(a,x)=>R.gamma(a)*R.pgamma(x,a),
  lowRegGamma:(a,x)=>R.pgamma(x,a), gammapinv:(p,a)=>R.qgamma(p,a),
  factorialln:n=>R.lfactorial(n), factorial:n=>R.factorial(n),
  combination:(n,k)=>R.choose(n,k), combinationln:(n,k)=>R.lchoose(n,k), permutation:(n,k)=>R.perm(n,k),
  betafn:(a,b)=>R.beta(a,b), betaln:(a,b)=>R.lbeta(a,b),
  ibeta:(x,a,b)=>R.pbeta(x,a,b), ibetainv:(p,a,b)=>R.qbeta(p,a,b),
  betacf:(x,a,b)=>{
    const tiny=1e-30, qab=a+b, qap=a+1, qam=a-1;
    let c=1, d=1-qab*x/qap, h;
    if(Math.abs(d)<tiny) d=tiny;
    d=1/d; h=d;
    for(let m=1;m<=100;m++){
      const m2=2*m;
      let aa=m*(b-m)*x/((qam+m2)*(a+m2));
      d=1+aa*d; if(Math.abs(d)<tiny)d=tiny;
      c=1+aa/c; if(Math.abs(c)<tiny)c=tiny;
      d=1/d; h*=d*c;
      aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));
      d=1+aa*d; if(Math.abs(d)<tiny)d=tiny;
      c=1+aa/c; if(Math.abs(c)<tiny)c=tiny;
      d=1/d;
      const delta=d*c;
      h*=delta;
      if(Math.abs(delta-1)<3e-7) break;
    }
    return h;
  },
  erf:x=>R.erf(x), erfc:x=>R.erfc(x), erfcinv:p=>R.erfcinv(p),
  randn:(n,m)=>{
    if(m===undefined) m=n;
    const scalar = () => R.qnorm(sampleProbability());
    return n === undefined ? scalar() : jStat.create(n,m,scalar);
  },
  randg:(shape,n,m)=>{
    if(m===undefined) m=n;
    if(!shape) shape=1;
    const scalar = () => R.qgamma(sampleProbability(),shape);
    return n === undefined ? scalar() : jStat.create(n,m,scalar);
  },
  ztest:(...args)=>{
    let z, sides;
    if (Array.isArray(args[1])) { z=jStat.zscore(args[0],args[1],args[3]); sides=args[2]; }
    else if (args.length > 2) { z=jStat.zscore(args[0],args[1],args[2]); sides=args[3]; }
    else { z=args[0]; sides=args[1]; }
    const p=R.pnorm(-Math.abs(z));
    return sides===1 ? p : 2*p;
  },
  tscore:(...args)=>{
    if(args.length===4) return (args[0]-args[1])/(args[2]/Math.sqrt(args[3]));
    const a=flat(args[1]);
    return (args[0]-R.mean(a))/(R.sd(a)/Math.sqrt(a.length));
  },
  ttest:(...args)=>{
    let t, n, sides;
    if(args.length===5) { t=jStat.tscore(...args.slice(0,4)); n=args[3]; sides=args[4]; }
    else if(typeof args[1]==="number") { t=args[0]; n=args[1]; sides=args[2]; }
    else { t=jStat.tscore(args[0],args[1]); n=flat(args[1]).length; sides=args[2]; }
    const p=R.pt(-Math.abs(t),n-1);
    return sides===1 ? p : 2*p;
  },
  ftest:(f,df1,df2)=>R.pf(f,df1,df2,{lowerTail:false}),
  anovafscore:(...groups)=>R.aovSummary(R.aov(groups.length===1?groups[0]:groups)).table[0][3],
  anovaftest:(...groups)=>typeof groups[0]==="number"
    ? R.pf(groups[0],groups[1],groups[2],{lowerTail:false})
    : R.aovSummary(R.aov(groups.length===1?groups[0]:groups)).table[0][4],
  tukeyhsd:groups=>{
    const result = R.TukeyHSD(groups);
    return result.i.map((group, index) => [[result.j[index] - 1, group - 1], result.pAdj[index]]);
  },
  normalci:(mean,alpha,sigma,n)=>{
    if(Array.isArray(sigma)) { n=sigma.length; sigma=jStat.stdev(sigma); }
    const z=Math.abs(R.qnorm(alpha/2));
    return [mean-z*sigma/Math.sqrt(n),mean+z*sigma/Math.sqrt(n)];
  },
  tci:(mean,alpha,sdOrData,n)=>{
    const sample = Array.isArray(sdOrData);
    const values = sample ? flat(sdOrData) : null;
    const size = sample ? values.length : n;
    const sd = sample ? R.sd(values) : sdOrData;
    const se = sd / Math.sqrt(size);
    const critical = Math.abs(R.qt(alpha / 2, size - 1));
    return [mean - critical * se, mean + critical * se];
  },
  models:{
    ols:(y,x)=>olsCompatibility(x,y)
  },
});
jStat.fn = Object.assign([], {
  map: function(callback, toAlter = false) {
    return jStat(jStat.map(this.toArray(), callback, toAlter));
  },
  push: function(...items) {
    const rows = Array.from({ length: this.length }, (_, index) => this[index]);
    const length = rows.push(...items);
    this[SYNC_ROWS](rows);
    return length;
  },
  sort: function(compareFn) {
    const rows = Array.from({ length: this.length }, (_, index) => this[index]);
    rows.sort(compareFn);
    this[SYNC_ROWS](rows);
    return this;
  },
  splice: function(...args) {
    const rows = Array.from({ length: this.length }, (_, index) => this[index]);
    const removed = rows.splice(...args);
    this[SYNC_ROWS](rows);
    return removed;
  },
  slice: function(...args) {
    const rows = Array.from({ length: this.length }, (_, index) => this[index]);
    return rows.slice(...args);
  },
  alter: function(callback) {
    jStat.alter(this.toArray(), callback);
    return this;
  },
  cumsum: function(fullbool, callback) {
    if (typeof fullbool === "function") { callback = fullbool; fullbool = false; }
    const calculate = () => {
      if (this.length > 1) {
        const rows = fullbool === true ? this : jStat(jStat.transpose(this.toArray()));
        return Array.from({ length: rows.length }, (_, index) => jStat.cumsum(rows[index]));
      }
      return jStat.cumsum(this[0], fullbool);
    };
    if (callback) { setTimeout(() => callback.call(this, calculate())); return this; }
    return calculate();
  },
  cumprod: function(fullbool, callback) {
    if (typeof fullbool === "function") { callback = fullbool; fullbool = false; }
    const calculate = () => {
      if (this.length > 1) {
        const rows = fullbool === true ? this : jStat(jStat.transpose(this.toArray()));
        return Array.from({ length: rows.length }, (_, index) => jStat.cumprod(rows[index]));
      }
      return jStat.cumprod(this[0], fullbool);
    };
    if (callback) { setTimeout(() => callback.call(this, calculate())); return this; }
    return calculate();
  },
  cols: function() { return this[0]?.length || 1; },
  zscore: function(value, sample) { return (value - this.mean()) / this.stdev(sample); },
  ztest: function(value, sides, sample) {
    const z = Math.abs(this.zscore(value, sample));
    const p = R.pnorm(-z);
    return sides === 1 ? p : 2 * p;
  },
  tscore: function(value) { return (value - this.mean()) / (this.stdev(true) / Math.sqrt(this.cols())); },
  ttest: function(value, sides) {
    const p = R.pt(-Math.abs(this.tscore(value)), this.cols() - 1);
    return sides === 1 ? p : 2 * p;
  },
  anovafscore: function() { return jStat.anovafscore(this.toArray()); },
  anovaftes: function() {
    const groups = this.toArray();
    const n = groups.reduce((total, group) => total + group.length, 0);
    return jStat.ftest(this.anovafscore(), groups.length - 1, n - groups.length);
  },
  normalci: function(value, alpha) { return jStat.normalci(value, alpha, this.toArray()); },
  tci: function(value, alpha) { return jStat.tci(value, alpha, this.toArray()); },
  oneSidedDifferenceOfProportions:(p1,n1,p2,n2)=>{
    if (p1 > 1 || p2 > 1 || p1 <= 0 || p2 <= 0) {
      throw new Error("Proportions should be greater than 0 and less than 1");
    }
    return R.propTest([p1*n1,p2*n2],[n1,n2],{alternative:"greater",correct:false}).pValue;
  },
  twoSidedDifferenceOfProportions:(p1,n1,p2,n2)=>{
    if (p1 > 1 || p2 > 1 || p1 <= 0 || p2 <= 0) {
      throw new Error("Proportions should be greater than 0 and less than 1");
    }
    return R.propTest([p1*n1,p2*n2],[n1,n2],{correct:false}).pValue;
  },
});
for (const name of distributionNames) {
  jStat.fn[name] = function(a, b, c) {
    const instance = jStat[name](a, b, c);
    instance.data = this;
    return instance;
  };
}
const vectorInstanceMethods = [
  "sum", "sumsqrd", "sumsqerr", "sumrow", "product", "min", "max", "unique", "mean",
  "meansqerr", "geomean", "median", "diff", "rank", "mode", "range", "variance",
  "deviation", "stdev", "meandev", "meddev",
  "coeffvar", "quartiles", "histogram", "skewness", "kurtosis", "quantiles",
  "percentileOfScore",
];
for (const method of vectorInstanceMethods) {
  jStat.fn[method] = function(...args) {
    let callback;
    if (typeof args[args.length - 1] === "function") callback = args.pop();
    const calculate = () => {
      const data = this.toArray();
      if (this.length > 1) {
        const fullbool = typeof args[0] === "boolean" ? args[0] : false;
        const vectors = method === "sumrow" || fullbool ? this : jStat(jStat.transpose(data));
        const values = Array.from({ length: vectors.length }, (_, index) => jStat[method](vectors[index], ...args));
        return fullbool ? jStat[method](values.flat()) : values;
      }
      return jStat[method](this[0], ...args);
    };
    if (callback) { setTimeout(() => callback.call(this, calculate())); return this; }
    return calculate();
  };
}
// Core instance methods generated by jStat 1.9.6 include callback overloads.
for (const method of ["transpose", "clear", "symmetric", "diag", "antidiag"]) {
  jStat.fn[method] = function(callback) {
    const calculate = () => {
      const result = jStat[method](this.toArray());
      if (method === "clear" && this.length > 1) return this;
      return Array.isArray(result) ? jStat(result) : result;
    };
    if (typeof callback === "function") { setTimeout(() => callback.call(this, calculate())); return this; }
    return calculate();
  };
}
for (const method of ["rows", "cols", "dimensions"]) {
  jStat.fn[method] = function(callback) {
    const calculate = () => method === "rows"
      ? this.length || 1
      : method === "cols"
        ? this[0]?.length || 1
        : { rows: this.length || 1, cols: this[0]?.length || 1 };
    if (typeof callback === "function") { setTimeout(() => callback.call(this, calculate())); return this; }
    return calculate();
  };
}
for (const method of ["row", "col"]) {
  jStat.fn[method] = function(index, callback) {
    const calculate = () => {
      if (method === "row") {
        const result = Array.isArray(index) ? index.map(i => this[i]) : this[index];
        return jStat(result);
      }
      const columns = Array.isArray(index) ? index : [index];
      return jStat(Array.from({ length: this.length }, (_, i) => columns.map(column => this[i][column])));
    };
    if (typeof callback === "function") { setTimeout(() => callback.call(this, calculate())); return this; }
    return calculate();
  };
}
for (const method of ["create", "zeros", "ones", "rand", "identity"]) {
  jStat.fn[method] = function(...args) { return jStat(jStat[method](...args)); };
}
for (const method of ["add", "divide", "multiply", "subtract", "dot", "pow", "exp", "log", "abs", "norm", "angle"]) {
  jStat.fn[method] = function(...args) {
    let callback;
    if (typeof args[args.length - 1] === "function") callback = args.pop();
    const calculate = () => {
      const result = jStat[method](this.toArray(), ...args);
      return typeof result === "number" ? result : jStat(result);
    };
    if (callback) { setTimeout(() => callback.call(this, calculate()), 15); return this; }
    return calculate();
  };
}
for (const method of ["gammaln", "gammafn", "factorial", "factorialln"]) {
  jStat.fn[method] = function() {
    return jStat(jStat.map(this.toArray(), value => jStat[method](value)));
  };
}
jStat.fn.randn = function(...args) { return jStat(jStat.randn(...args)); };

jStat.prototype = jStat.fn;
jStat.fn.constructor = jStat;
jStat.models = jStat.models;
jStat.buildxmatrix = (...predictors) => jStat(predictors.map(x => [1, ...x]));
jStat.builddxmatrix = predictors => jStat(predictors.map(x => [1, ...x]));
jStat.buildjxmatrix = matrix => jStat(jStat.builddxmatrix(matrix.toArray ? matrix.toArray() : matrix));
jStat.buildymatrix = values => jStat(values).transpose();
jStat.buildjymatrix = matrix => jStat(matrix.toArray ? matrix.toArray() : matrix).transpose();
jStat.matrixmult = (a,b)=>jStat(R.matMul(unwrap(a),unwrap(b)));
jStat.xtranspx = a=>jStat(R.crossprod(unwrap(a)));
jStat.xtranspxinv = a=>R.solve(R.crossprod(unwrap(a)));
jStat.jMatYBar = function(x,beta) {
  if (arguments.length > 1) return jStat(R.matMul(unwrap(x),unwrap(beta)));
  return R.mean(flat(unwrap(x)));
};
const fitDesign = (x,y) => {
  const matrix=unwrap(x);
  const response=unwrap(y);
  const hasIntercept=Array.isArray(matrix[0]) && matrix.every(row=>row[0]===1);
  const predictors=hasIntercept?matrix.map(row=>row.slice(1)):matrix;
  return R.lm(predictors,response,{intercept:hasIntercept});
};
jStat.regress = (x,y)=>jStat(fitDesign(x,y).coefficients);
const olsCompatibility = (x,y,sides=2)=>{
  const fit=fitDesign(x,y);
  const values=flat(unwrap(y));
  const fitted=fit.fittedValues;
  const residuals=fit.residuals;
  const ybar=fit.intercept?R.mean(values):0;
  const explained=R.sum(fitted.map(value=>(value-ybar)**2));
  const residualSum=R.sum(residuals.map(value=>value*value));
  const total=explained+residualSum;
  const dfModel=fit.fStatistic?.numdf??Math.max(0,fit.rank-(fit.intercept?1:0));
  const dfResidual=fit.dfResidual;
  const sigmaHat=Math.sqrt(residualSum/dfResidual);
  const se=fit.coefTable.stdError;
  const tValues=fit.coefTable.tValue;
  const pValues=fit.coefTable.pValue.map(value=>sides===1?value/2:value);
  const critical=R.qt(0.975,dfResidual);
  const interval95=fit.coefficients.map((coefficient,index)=>{
    const standardError=se[index]??NaN;
    return [coefficient-critical*standardError,coefficient+critical*standardError];
  });
  const R2=total===0?NaN:explained/total;
  return {
    ...fit,
    exog:unwrap(x),
    endog:values,
    nobs:values.length,
    df_model:dfModel,
    df_resid:dfResidual,
    coef:fit.coefficients,
    predict:fitted,
    resid:residuals,
    ybar,
    SST:total,
    SSE:explained,
    SSR:residualSum,
    R2,
    t:{se,t:tValues,p:pValues,sigmaHat,interval95},
    f:{F_statistic:fit.fStatistic?.value??NaN,pvalue:fit.fPValue??NaN},
    adjust_R2:fit.adjRSquared,
  };
};
jStat.regresst = (x,y,sides)=>{
  const result=olsCompatibility(x,y,sides);
  const stats=result.coef.map((coefficient,index)=>[
    coefficient,
    result.t.se[index]??NaN,
    Math.abs(result.t.t[index]??NaN),
    result.t.p[index]??NaN,
  ]);
  const anova={
    residuals:jStat(result.resid),
    ssr:result.SSE,
    msr:result.df_model>0?result.SSE/result.df_model:NaN,
    sse:result.SSR,
    mse:result.df_resid>0?result.SSR/result.df_resid:NaN,
    sst:result.SST,
    mst:result.SST/(result.nobs-1),
    r2:result.R2,
    fratio:result.f.F_statistic,
    pvalue:result.f.pvalue,
    rmse:result.t.sigmaHat,
    r2adj:result.adjust_R2,
  };
  return {...result,yBar:jStat(result.predict),regress:jStat(result.coef),stats,anova};
};
jStat.residuals = (x,y)=>{
  const values = unwrap(x), fitted = unwrap(y);
  if (!Array.isArray(values[0])) return jStat(values.map((value,index)=>value-fitted[index]));
  return jStat(fitDesign(values,fitted).residuals);
};
jStat.sst = (y,yAverage)=>{
  const values=flat(unwrap(y));
  const mean=yAverage===undefined?R.mean(values):yAverage;
  return R.sum(values.map(value=>(value-mean)**2));
};
jStat.ssr = (x,y)=>{
  if (typeof y === "number") return R.sum(flat(unwrap(x)).map(value=>(value-y)**2));
  const fit=fitDesign(x,y);
  const mean=fit.intercept?R.mean(flat(unwrap(y))):0;
  return R.sum(fit.fittedValues.map(value=>(value-mean)**2));
};
jStat.sse = (x,y)=>{
  const values=unwrap(x), second=unwrap(y);
  if (!Array.isArray(values[0])) return R.sum(values.map((value,index)=>(value-second[index])**2));
  const residuals=fitDesign(values,second).residuals;
  return R.sum(residuals.map(value=>value*value));
};
jStat.matrixsubtract = (a,b)=>jStat(jStat.subtract(unwrap(a),unwrap(b)));

// jStat's random source is shared by its core random matrix generator.
jStat._random_fn = Math.random;

export { jStat };
export default jStat;
