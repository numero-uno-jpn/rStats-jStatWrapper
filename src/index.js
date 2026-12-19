import * as R from "@numero-uno-jpn/rstats";

const flat = (x) => Array.isArray(x?.[0]) ? x.flat() : x;
const matrix = (x) => Array.isArray(x?.[0]) ? x : [x];
const map2 = (a, b, fn) => {
  if (!Array.isArray(a)) return Array.isArray(b) ? b.map(v => map2(a, v, fn)) : fn(a, b);
  if (!Array.isArray(b)) return a.map(v => map2(v, b, fn));
  return a.map((v, i) => map2(v, b[i % b.length], fn));
};
const range = x => R.range(flat(x));
const summary = (name, p, field) => R.distSummary(name, p)[field];
const makeDist = (name, decode, hasSample = true) => {
  const [d, p, q, r] = decode;
  const obj = {
    pdf: (x, ...a) => d(x, ...a),
    cdf: (x, ...a) => p(x, ...a),
    inv: (x, ...a) => q ? q(x, ...a) : NaN,
  };
  for (const field of ["mean", "median", "mode", "variance"]) {
    obj[field] = (...a) => summary(name, d.params ? d.params(...a) : {}, field);
  }
  if (hasSample && r) obj.sample = (...a) => r(...a);
  return obj;
};

function jStat(value) {
  const data = value;
  const instance = Object.create(jStat);
  instance.data = data;
  instance.length = Array.isArray(data) ? data.length : undefined;
  return instance;
}

Object.assign(jStat, {
  utils: {
    isArray: Array.isArray,
    isFunction: x => typeof x === "function",
    isNumber: Number.isFinite,
    toVector: x => flat(x),
    calcRdx: x => Math.pow(10, Math.floor(Math.log10(Math.abs(x || 1)))),
  },
  rows: a => a.length,
  cols: a => a[0]?.length ?? 0,
  dimensions: a => ({ rows: a.length, cols: a[0]?.length ?? 0 }),
  row: (a, i) => a[i],
  rowa: (a, i) => a[i],
  col: (a, j) => a.map(r => [r[j]]),
  cola: (a, j) => a.map(r => r[j]),
  diag: a => Array.isArray(a[0]) ? R.diag(a) : R.diag(a),
  antidiag: a => a.map((r, i) => r[r.length - 1 - i]),
  diagonal: a => R.diag(a),
  transpose: a => R.t(matrix(a)),
  map: (a, f) => matrix(a).map((r, i) => r.map((v, j) => f(v, i, j))),
  cumreduce: a => matrix(a).map(r => R.cumsum(r)),
  alter: (a, f) => { a.forEach((r, i) => r.forEach((v, j) => { r[j] = f(v, i, j); })); return a; },
  create: (m, n, f) => Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => f(i, j))),
  zeros: (m, n = m) => Array.from({ length: m }, () => Array(n).fill(0)),
  ones: (m, n = m) => Array.from({ length: m }, () => Array(n).fill(1)),
  rand: (m, n = m) => Array.from({ length: m }, () => Array.from({ length: n }, () => Math.random())),
  identity: n => R.diag(n),
  symmetric: a => a.every((r, i) => r.every((v, j) => v === a[j]?.[i])),
  clear: a => { a.forEach(r => r.fill(0)); return a; },
  seq: (a, b, n) => R.seq(a, b, { lengthOut: n }),
  arange: (a, b, step = 1) => { const out=[]; for(let x=a; step>0?x<b:x>b; x+=step) out.push(x); return out; },
  slice: (a, r0, r1, c0, c1) => a.slice(r0, r1).map(r => r.slice(c0, c1)),
  sliceAssign: (a, r0, r1, c0, c1, value) => { for(let i=r0;i<r1;i++) for(let j=c0;j<c1;j++) a[i][j]=value[i-r0][j-c0]; return a; },
  copy: a => a.map(r => [...r]),
  setRandom: fn => { if (typeof fn !== "function") throw new TypeError("setRandom expects a function"); jStat._random = fn; },
  extend: (target, source) => Object.assign(target, source),
  sum: x => R.sum(flat(x)),
  sumsqrd: x => R.sum(flat(x).map(v => v*v)),
  sumsqerr: x => R.variance(flat(x)) * (flat(x).length - 1),
  sumrow: x => R.sum(flat(x)),
  product: x => R.prod(flat(x)),
  min: x => range(x)[0],
  max: x => range(x)[1],
  unique: x => R.unique(flat(x)),
  mean: x => R.mean(flat(x)),
  meansqerr: x => R.variance(flat(x)) * (flat(x).length - 1) / flat(x).length,
  geomean: x => R.geometricMean(flat(x)),
  median: x => R.median(flat(x)),
  cumsum: x => R.cumsum(flat(x)),
  cumprod: x => R.cumprod(flat(x)),
  diff: x => R.diff(flat(x)),
  rank: x => R.rank(flat(x)),
  mode: x => R.modes(flat(x)).value,
  range: x => { const r=range(x); return r[1]-r[0]; },
  variance: (x, sample = false) => { const v=R.variance(flat(x)); return sample ? v : v*(flat(x).length-1)/flat(x).length; },
  stdev: (x, sample = false) => Math.sqrt(jStat.variance(x, sample)),
  pooledvariance: groups => R.aovSummary(R.aov(groups)).table[1][2],
  pooledstdev: groups => Math.sqrt(jStat.pooledvariance(groups)),
  deviation: (x, m = R.mean(flat(x))) => flat(x).map(v => v-m),
  meandev: x => R.meanAD(flat(x)),
  meddev: x => R.mad(flat(x), { constant: 1 }),
  coeffvar: x => Math.sqrt(jStat.variance(x)) / R.mean(flat(x)),
  quartiles: x => R.quantile(flat(x), [0.25,0.5,0.75], { type: 1 }),
  quantiles: (x, p) => R.quantile(flat(x), p, { type: 9 }),
  percentile: (x, p, exclusive = false) => R.quantile(flat(x), p, { type: exclusive ? 6 : 7 }),
  percentileOfScore: (x, score) => R.ecdf(flat(x))(score),
  histogram: (x, bins = 10) => R.hist(flat(x), { breaks: bins }).counts,
  covariance: (x, y) => R.cov(flat(x), flat(y)),
  corrcoeff: (x, y) => R.cor(flat(x), flat(y)),
  spearmancoeff: (x, y) => R.cor(flat(x), flat(y), { method: "spearman" }),
  stanMoment: (x, n) => { const a=flat(x), m=R.mean(a), s=Math.sqrt(jStat.variance(a)); return R.mean(a.map(v => ((v-m)/s)**n)); },
  skewness: x => R.skewness(flat(x), { type: 1 }),
  kurtosis: x => R.kurtosis(flat(x), { type: 1 }),
  add: (a,b) => map2(a,b,(x,y)=>x+y),
  subtract: (a,b) => map2(a,b,(x,y)=>x-y),
  divide: (a,b) => map2(a,b,(x,y)=>x/y),
  multiply: (a,b) => Array.isArray(a) && Array.isArray(b) && Array.isArray(a[0]) && Array.isArray(b[0]) ? R.matMul(a,b) : map2(a,b,(x,y)=>x*y),
  outer: (a,b) => R.outer(flat(a),flat(b)),
  dot: (a,b) => R.sum(map2(flat(a),flat(b),(x,y)=>x*y)),
  pow: (a,p) => map2(a,p,(x,y)=>x**y),
  exp: a => matrix(a).map(r=>r.map(Math.exp)),
  log: a => matrix(a).map(r=>r.map(Math.log)),
  abs: a => matrix(a).map(r=>r.map(Math.abs)),
  norm: a => Math.sqrt(R.sum(flat(a).map(v=>v*v))),
  angle: (a,b) => Math.acos(jStat.dot(a,b)/(jStat.norm(a)*jStat.norm(b))),
  aug: (a,b) => a.map((r,i)=>[...r,...b[i]]),
  inv: a => R.solve(a),
  det: a => R.det(a),
  gauss_elimination: (a,b) => R.solve(a,b),
  gauss_jordan: (a,b) => R.solve(a,b),
  triaUpSolve: (a,b) => R.backsolve(a,b),
  triaLowSolve: (a,b) => R.forwardsolve(a,b),
  lu: a => { const z=R.lu(a); return [z.L,z.U]; },
  cholesky: a => R.t(R.chol(a)),
  lstsq: (a,b) => R.qrSolve(a,flat(b)),
  jacobi: a => { const z=R.eigen(a,{symmetric:true}); return [z.vectors,z.values]; },
  romberg: (f,a,b) => R.integrate(f,a,b).value,
  simpson: (f,a,b) => R.integrate(f,a,b).value,
  hermite: (x,y,dy,z) => R.hermiteInterp(x,y,dy,Array.isArray(z)?z:[z]),
  lagrange: (x,y,z) => R.barylag(x,y,Array.isArray(z)?z:[z]),
  zscore: (v,m,s) => (v-m)/s,
  significant: (p,alpha=0.05) => p<alpha,
});
