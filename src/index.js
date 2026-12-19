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
  return new Proxy({ data, length: Array.isArray(data) ? data.length : undefined }, {
    get(target, key) {
      if (key in target) return target[key];
      const member = jStat[key];
      if (typeof member === "function") return (...args) => member(data, ...args);
      return member;
    },
  });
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
  rand: (m, n = m) => { const values=R.runif(m*n); return Array.from({length:m},(_,i)=>values.slice(i*n,(i+1)*n)); },
  identity: n => R.diag(n),
  symmetric: a => a.every((r, i) => r.every((v, j) => v === a[j]?.[i])),
  clear: a => { a.forEach(r => r.fill(0)); return a; },
  seq: (a, b, n) => R.seq(a, b, { lengthOut: n }),
  arange: (a, b, step = 1) => { const out=[]; for(let x=a; step>0?x<b:x>b; x+=step) out.push(x); return out; },
  slice: (a, r0, r1, c0, c1) => a.slice(r0, r1).map(r => r.slice(c0, c1)),
  sliceAssign: (a, r0, r1, c0, c1, value) => { for(let i=r0;i<r1;i++) for(let j=c0;j<c1;j++) a[i][j]=value[i-r0][j-c0]; return a; },
  copy: a => a.map(r => [...r]),
  setRandom: fn => { if (typeof fn !== "function") throw new TypeError("setRandom expects a function"); throw new Error("Custom random generators are not supported; use the rStats.js setSeed() API."); },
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

const dist = (pdf, cdf, inv, sample, fields) => ({ pdf, cdf, inv, ...(sample ? { sample } : {}), ...fields });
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
  mean:(a,b)=>a/(a+b),median:(a,b)=>R.qbeta(.5,a,b),mode:(a,b)=>(a-1)/(a+b-2),variance:(a,b)=>a*b/((a+b)**2*(a+b+1))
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
jStat.poisson = {pdf:(x,l)=>R.dpois(x,l),cdf:(x,l)=>R.ppois(x,l),mean:l=>l,variance:l=>l,sample:(n,l)=>R.rpois(n,l),sampleSmall:(n,l)=>R.rpois(n,l),sampleLarge:(n,l)=>R.rpois(n,l)};
jStat.tukey = {cdf:(q,k,df)=>R.ptukey(q,k,df),inv:(p,k,df)=>R.qtukey(p,k,df)};
jStat.noncentralt = {pdf:(x,df,ncp)=>R.dt(x,df,{ncp}),cdf:(x,df,ncp)=>R.pt(x,df,{ncp})};
jStat.triangular = {pdf:(x,a,b,c)=>R.dtriang(x,{a,b,c}),cdf:(x,a,b,c)=>R.ptriang(x,{a,b,c}),inv:(p,a,b,c)=>R.qtriang(p,{a,b,c}),sample:(n,a,b,c)=>R.rtriang(n,{a,b,c}),mean:(a,b,c)=>(a+b+c)/3,mode:(_a,_b,c)=>c,variance:(a,b,c)=>(a*a+b*b+c*c-a*b-a*c-b*c)/18};
jStat.arcsine = {pdf:(x,a,b)=>R.darcsine(x,{a,b}),cdf:(x,a,b)=>R.parcsine(x,{a,b}),inv:(p,a,b)=>R.qarcsine(p,{a,b}),sample:(n,a,b)=>R.rarcsine(n,{a,b}),mean:(a,b)=>(a+b)/2,median:(a,b)=>(a+b)/2,mode:()=>NaN,variance:(a,b)=>(b-a)**2/8};
jStat.laplace = {pdf:(x,mu=0,sigma=1)=>R.dlaplace(x,{mu,sigma}),cdf:(x,mu=0,sigma=1)=>R.plaplace(x,{mu,sigma}),mean:(mu=0)=>mu,median:(mu=0)=>mu,mode:(mu=0)=>mu,variance:(_mu=0,sigma=1)=>2*sigma*sigma,sample:(n,mu=0,sigma=1)=>R.rlaplace(n,{mu,sigma})};
jStat.pareto = {pdf:(x,scale,shape)=>R.dpareto(x,{a:shape,b:scale}),cdf:(x,scale,shape)=>R.ppareto(x,{a:shape,b:scale}),inv:(p,scale,shape)=>R.qpareto(p,{a:shape,b:scale}),mean:(scale,shape)=>shape>1?shape*scale/(shape-1):Infinity,median:(scale,shape)=>scale*Math.pow(2,1/shape),mode:scale=>scale,variance:(scale,shape)=>shape>2?scale*scale*shape/((shape-1)**2*(shape-2)):Infinity};
jStat.invgamma = {pdf:(x,a,b)=>R.dinvgamma(x,a,{beta:b}),cdf:(x,a,b)=>R.pinvgamma(x,a,{beta:b}),inv:(p,a,b)=>R.qinvgamma(p,a,{beta:b}),sample:(n,a,b)=>R.rinvgamma(n,a,{beta:b})};
jStat.kumaraswamy = {pdf:(x,a,b)=>R.dkumar(x,a,b),cdf:(x,a,b)=>R.pkumar(x,a,b),inv:(p,a,b)=>R.qkumar(p,a,b),mean:(a,b)=>summary("kumar",{a,b},"mean"),median:(a,b)=>summary("kumar",{a,b},"median"),mode:(a,b)=>summary("kumar",{a,b},"mode"),variance:(a,b)=>summary("kumar",{a,b},"variance")};

Object.assign(jStat, {
  gammaln: x=>R.lgamma(x), loggam:x=>R.lgamma(x), gammafn:x=>R.gamma(x),
  gammap:(a,x)=>R.gamma(a)*R.gammainc(x,a).lower,
  lowRegGamma:(a,x)=>R.pgamma(x,a), gammapinv:(p,a)=>R.qgamma(p,a),
  factorialln:n=>R.lfactorial(n), factorial:n=>R.factorial(n),
  combination:(n,k)=>R.choose(n,k), combinationln:(n,k)=>R.lchoose(n,k), permutation:(n,k)=>R.perm(n,k),
  betafn:(a,b)=>R.beta(a,b), betaln:(a,b)=>R.lbeta(a,b),
  ibeta:(x,a,b)=>R.pbeta(x,a,b), ibetainv:(p,a,b)=>R.qbeta(p,a,b),
  erf:x=>R.erf(x), erfc:x=>R.erfc(x), erfcinv:p=>R.erfcinv(p),
  randn:(m=1,n)=>{const z=R.rnorm(n===undefined?m:m*n);return n===undefined?z:Array.from({length:m},(_,i)=>z.slice(i*n,(i+1)*n));},
  randg:(m,shape,scale=1)=>R.rgamma(m,shape,{scale}),
  ztest:(x,mu=0,sigma=1)=>R.pnorm((R.mean(flat(x))-mu)/(sigma/Math.sqrt(flat(x).length)),{lowerTail:false})*2,
  tscore:(mu,x)=>{const a=flat(x);return (mu-R.mean(a))/(R.sd(a)/Math.sqrt(a.length));},
  ttest:(t,n,sides=2)=>{const p=R.pt(Math.abs(t),n-1,{lowerTail:false});return sides===1?p:2*p;},
  ftest:(f,df1,df2)=>R.pf(f,df1,df2,{lowerTail:false}),
  anovafscore:(...groups)=>R.aovSummary(R.aov(groups)).table[0][3],
  anovaftest:(...groups)=>R.aovSummary(R.aov(groups)).table[0][4],
  tukeyhsd:groups=>R.TukeyHSD(groups),
  normalci:(mean,alpha,sigma,n)=>{const z=R.qnorm(1-alpha/2);return [mean-z*sigma/Math.sqrt(n),mean+z*sigma/Math.sqrt(n)];},
  tci:(mean,alpha,x)=>{const a=flat(x),se=R.sd(a)/Math.sqrt(a.length),q=R.qt(1-alpha/2,a.length-1);return [mean-q*se,mean+q*se];},
  models:{ols:(y,x)=>R.lm(x,y)},
});
jStat.fn = {
  anovaftes: (...groups)=>jStat.anovaftest(...groups),
  oneSidedDifferenceOfProportions:(p1,n1,p2,n2)=>R.propTest([p1*n1,p2*n2],[n1,n2],{alternative:"greater",correct:false}).pValue,
  twoSidedDifferenceOfProportions:(p1,n1,p2,n2)=>R.propTest([p1*n1,p2*n2],[n1,n2],{correct:false}).pValue,
};
jStat.models = jStat.models;
jStat.matrixmult = (a,b)=>R.matMul(a,b);
jStat.xtranspx = a=>R.crossprod(a);
jStat.xtranspxinv = a=>R.solve(R.crossprod(a));
jStat.jMatYBar = y=>R.mean(flat(y));
jStat.residuals = (x,y)=>R.lm(x,y).residuals;
jStat.regress = (x,y)=>R.lm(x,y).coefficients;
jStat.regresst = (x,y)=>R.lm(x,y);
jStat.sst = y=>R.variance(flat(y))*(flat(y).length-1);
jStat.ssr = (x,y)=>{const m=R.lm(x,y);return R.sum(m.fitted.map(v=>(v-R.mean(flat(y)))**2));};
jStat.sse = (x,y)=>{const m=R.lm(x,y);return R.sum(m.residuals.map(v=>v*v));};
jStat.matrixsubtract = (a,b)=>jStat.subtract(a,b);
