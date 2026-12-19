export type NumericVector = number[];
export type NumericMatrix = number[][];
export type NumericData = NumericVector | NumericMatrix;

export interface SliceRange {
  start?: number;
  end?: number;
  step?: number;
}

export interface SliceSpec {
  row?: number | SliceRange;
  col?: number | SliceRange;
}

export interface JStatInstance {
  readonly data: NumericData;
  readonly length: number;
  readonly [index: number]: number[] | number | undefined;
  cols(): number;
  toArray(): NumericData;
  mean(): number | number[];
  median(): number | number[];
  sum(): number | number[];
  sumrow(): number | number[];
  variance(sample?: boolean): number | number[];
  stdev(sample?: boolean): number | number[];
  zscore(value: number, sample?: boolean): number;
  ztest(value: number, sides: 1 | 2, sample?: boolean): number;
  tscore(value: number): number;
  ttest(value: number, sides: 1 | 2): number;
  normalci(value: number, alpha: number): [number, number];
  tci(value: number, alpha: number): [number, number];
  anovafscore(): number;
  anovaftes(): number;
  percentileOfScore(score: number, kind?: "strict" | "weak"): number | number[];
  oneSidedDifferenceOfProportions(p1: number, n1: number, p2: number, n2: number): number;
  twoSidedDifferenceOfProportions(p1: number, n1: number, p2: number, n2: number): number;
  transpose(): JStatInstance;
  map(callback: (value: number, row: number, column: number) => number): JStatInstance;
}

export interface DistributionFacade {
  pdf(x: number, ...parameters: number[]): number;
  cdf(x: number, ...parameters: number[]): number;
  inv?(p: number, ...parameters: number[]): number;
  sample?(n: number, ...parameters: number[]): number[];
  mean?(...parameters: number[]): number;
  median?(...parameters: number[]): number;
  mode?(...parameters: number[]): number;
  variance?(...parameters: number[]): number;
}

export interface OLSResult {
  coef: number[];
  coefficients: number[];
  R2: number;
  t: { t: number[] };
  residuals: number[];
  fittedValues: number[];
}

export interface JStatFacade {
  (data: NumericData, map?: (value: number, row: number, column: number) => number): JStatInstance;
  (instance: JStatInstance): JStatInstance;
  (from: number, to: number, length: number, map?: (value: number, index: number) => number): JStatInstance;
  readonly fn: Record<string, (...args: any[]) => any>;
  readonly normal: DistributionFacade;
  readonly studentt: DistributionFacade;
  readonly centralF: DistributionFacade;
  readonly chisquare: DistributionFacade;
  readonly beta: DistributionFacade;
  readonly gamma: DistributionFacade;
  readonly cauchy: DistributionFacade;
  readonly exponential: DistributionFacade;
  readonly uniform: DistributionFacade;
  readonly weibull: DistributionFacade;
  readonly lognormal: DistributionFacade;
  readonly binomial: DistributionFacade;
  readonly negbin: DistributionFacade;
  readonly hypgeom: DistributionFacade;
  readonly poisson: DistributionFacade & {
    sampleSmall?(lambda: number): number;
    sampleLarge?(lambda: number): number;
  };
  readonly tukey: DistributionFacade;
  readonly noncentralt: DistributionFacade;
  readonly triangular: DistributionFacade;
  readonly arcsine: DistributionFacade;
  readonly laplace: DistributionFacade;
  readonly pareto: DistributionFacade;
  readonly invgamma: DistributionFacade;
  readonly kumaraswamy: DistributionFacade;
  readonly models: {
    ols(response: NumericVector, design: NumericMatrix): OLSResult;
  };
  readonly utils: {
    isNumber(value: unknown): boolean;
    isFunction(value: unknown): boolean;
    isArray(value: unknown): boolean;
    calcRdx(a: number, b: number): number;
    toVector(data: NumericData): NumericVector;
  };
  setRandom(source: () => number): void;
  rand(): number;
  rand(rows: number, columns?: number): NumericMatrix;
  randn(): number;
  randn(rows: number, columns?: number): NumericMatrix;
  randg(shape: number): number;
  randg(shape: number, rows: number, columns?: number): NumericMatrix;
  gammaln(x: number): number;
  loggam(x: number): number;
  gammafn(x: number): number;
  gammap(a: number, x: number): number;
  lowRegGamma(a: number, x: number): number;
  gammapinv(p: number, a: number): number;
  factorial(n: number): number;
  factorialln(n: number): number;
  combination(n: number, k: number): number;
  combinationln(n: number, k: number): number;
  permutation(n: number, k: number): number;
  betafn(a: number, b: number): number;
  betaln(a: number, b: number): number;
  betacf(x: number, a: number, b: number): number;
  ibeta(x: number, a: number, b: number): number;
  ibetainv(p: number, a: number, b: number): number;
  erf(x: number): number;
  erfc(x: number): number;
  erfcinv(x: number): number;
  mean(data: NumericData): number;
  median(data: NumericData): number;
  min(data: NumericData): number | undefined;
  max(data: NumericData): number | undefined;
  range(data: NumericData): number;
  mode(data: NumericData): number | number[] | undefined;
  sum(data: NumericData): number;
  product(data: NumericData): number;
  add(a: NumericData, b: NumericData | number): NumericData;
  subtract(a: NumericData, b: NumericData | number): NumericData;
  multiply(a: NumericData, b: NumericData | number): NumericData | number;
  divide(a: NumericData, b: NumericData | number): NumericData | number;
  dot(a: NumericData, b: NumericData): number | number[];
  norm(data: NumericData, p?: number): number;
  exp(data: NumericData): NumericData;
  log(data: NumericData): NumericData;
  abs(data: NumericData): NumericData;
  variance(data: NumericData, sample?: boolean): number;
  stdev(data: NumericData, sample?: boolean): number;
  histogram(data: NumericVector, bins?: number): NumericVector;
  percentile(data: NumericVector, probability: number, exclusive?: boolean): number | undefined;
  quartiles(data: NumericVector): Array<number | undefined>;
  quantiles(data: NumericVector, probabilities: NumericVector): NumericVector;
  percentileOfScore(data: NumericVector, score: number, kind?: "strict" | "weak"): number;
  normalci(mean: number, alpha: number, sd: number, n: number): [number, number];
  normalci(mean: number, alpha: number, data: NumericVector): [number, number];
  tci(mean: number, alpha: number, sd: number, n: number): [number, number];
  tci(mean: number, alpha: number, data: NumericVector): [number, number];
  rows(data: NumericData): number;
  cols(data: NumericData): number;
  dimensions(data: NumericData): { rows: number; cols: number };
  row(data: NumericData, index: number | number[]): number[] | number[][];
  col(data: NumericMatrix, index: number | number[]): number[][];
  diag(data: NumericMatrix): number[][];
  antidiag(data: NumericMatrix): number[][];
  diagonal(data: NumericVector): NumericMatrix;
  transpose(data: NumericData): NumericData;
  map(data: NumericData, callback: (value: number, row: number, column: number) => number, toAlter?: boolean): NumericData;
  identity(rows: number, columns?: number): NumericMatrix;
  zeros(rows: number, columns?: number): NumericMatrix;
  ones(rows: number, columns?: number): NumericMatrix;
  PCA(data: NumericMatrix): [NumericMatrix, number[], NumericMatrix, NumericMatrix];
  QR(data: NumericMatrix): [NumericMatrix, NumericMatrix];
  jacobi(data: NumericMatrix): [NumericMatrix, NumericVector];
  householder(data: NumericMatrix): NumericMatrix;
  cholesky(data: NumericMatrix): NumericMatrix;
  lu(data: NumericMatrix): [NumericMatrix, NumericMatrix];
  inv(data: NumericMatrix): NumericMatrix;
  det(data: NumericMatrix): number;
  gauss_elimination(a: NumericMatrix, b: NumericData): NumericData;
  gauss_jordan(a: NumericMatrix, b: NumericData): NumericMatrix;
  outer(a: NumericVector, b: NumericVector): NumericMatrix;
  angle(a: NumericData, b: NumericData): number;
  gauss_quadrature(...args: number[]): never;
  cubic_spline(x: NumericVector, y: NumericVector, value: number): number;
  romberg(f: (x: number) => number, a: number, b: number, order: number): NumericVector;
  simpson(f: (x: number) => number, a: number, b: number, intervals: number): number;
  hermite(x: NumericVector, y: NumericVector, derivatives: NumericVector, at: number): number;
  hermite(x: NumericVector, y: NumericVector, derivatives: NumericVector, at: NumericVector): NumericVector;
  lagrange(x: NumericVector, y: NumericVector, at: number): number;
  lagrange(x: NumericVector, y: NumericVector, at: NumericVector): NumericVector;
  slice(data: NumericMatrix, selection: SliceSpec): NumericData | number;
  sliceAssign(data: NumericMatrix, selection: SliceSpec, value: NumericData | number): NumericMatrix | number;
  richardson(xValues: NumericVector, fValues: NumericVector, x: number, step: number): NumericVector;
  rungekutta(f: (t: number, y: number) => number, step: number, end: number, start: number, initial: number, order: 2 | 4): number;
  gauss_jacobi(a: NumericMatrix, b: NumericData, initial: NumericData, tolerance?: number): NumericData;
  gauss_seidel(a: NumericMatrix, b: NumericData, initial: NumericData, tolerance?: number): NumericData;
  SOR(a: NumericMatrix, b: NumericData, initial: NumericData, tolerance?: number, omega?: number): NumericData;
  triaUpSolve(a: NumericMatrix, b: NumericData): NumericData;
  triaLowSolve(a: NumericMatrix, b: NumericData): NumericData;
  lstsq(a: NumericMatrix, b: NumericData): NumericVector;
  qscore(mean1: number, mean2: number, n1: number, n2: number, pooledSd: number): number;
  qtest(q: number, totalN: number, groups: number): number;
  zscore(value: number, mean: number, sd: number): number;
  ztest(z: number, sides: 1 | 2): number;
  tscore(value: number, mean: number, sd: number, n: number): number;
  ttest(t: number, n: number, sides: 1 | 2): number;
  buildxmatrix(...predictors: NumericVector[]): NumericMatrix;
  builddxmatrix(predictors: NumericMatrix): NumericMatrix;
  buildjxmatrix(predictors: NumericData | JStatInstance): NumericMatrix;
  buildymatrix(values: NumericVector): NumericMatrix;
  buildjymatrix(values: NumericData | JStatInstance): JStatInstance;
  matrixmult(a: NumericMatrix, b: NumericMatrix): NumericMatrix;
  xtranspx(data: NumericMatrix): NumericMatrix;
  xtranspxinv(data: NumericMatrix): NumericMatrix;
  jMatYBar(response: NumericVector): number;
  regress(design: NumericMatrix, response: NumericVector): NumericVector;
  regresst(design: NumericMatrix, response: NumericVector): OLSResult;
  residuals(design: NumericMatrix, response: NumericVector): NumericVector;
  sst(response: NumericVector): number;
  ssr(design: NumericMatrix, response: NumericVector): number;
  sse(design: NumericMatrix, response: NumericVector): number;
  matrixsubtract(a: NumericMatrix, b: NumericMatrix): NumericMatrix;
  [key: string]: any;
}

declare const jStat: JStatFacade;
export default jStat;
export { jStat };
