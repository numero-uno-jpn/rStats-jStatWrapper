export type NumericVector = number[];
export type NumericMatrix = number[][];
export type NumericData = NumericVector | NumericMatrix;

export interface JStatInstance {
  readonly data: NumericData;
  readonly length: number;
  readonly [index: number]: number[] | number | undefined;
  toArray(): NumericData;
  mean(): number;
  median(): number;
  sum(): number;
  variance(sample?: boolean): number;
  stdev(sample?: boolean): number;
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

export interface JStatFacade {
  (data: NumericData): JStatInstance;
  (from: number, to: number, length: number): JStatInstance;
  readonly fn: Record<string, (...args: any[]) => any>;
  readonly normal: DistributionFacade;
  readonly studentt: DistributionFacade;
  readonly centralF: DistributionFacade;
  readonly chisquare: DistributionFacade;
  readonly beta: DistributionFacade;
  readonly gamma: DistributionFacade;
  mean(data: NumericData): number;
  median(data: NumericData): number;
  sum(data: NumericData): number;
  product(data: NumericData): number;
  variance(data: NumericData, sample?: boolean): number;
  stdev(data: NumericData, sample?: boolean): number;
  rows(data: NumericData): number;
  cols(data: NumericData): number;
  dimensions(data: NumericData): { rows: number; cols: number };
  row(data: NumericData, index: number | number[]): number[] | number[][];
  col(data: NumericMatrix, index: number | number[]): number[][];
  diag(data: NumericMatrix): number[][];
  antidiag(data: NumericMatrix): number[][];
  diagonal(data: NumericVector): NumericMatrix;
  transpose(data: NumericData): NumericData;
  map(data: NumericData, callback: (value: number, row: number, column: number) => number): NumericData;
  identity(rows: number, columns?: number): NumericMatrix;
  zeros(rows: number, columns?: number): NumericMatrix;
  ones(rows: number, columns?: number): NumericMatrix;
  rand(rows: number, columns?: number): NumericMatrix;
  setRandom(generator: () => number): void;
  [key: string]: any;
}

declare const jStat: JStatFacade;
export default jStat;
export { jStat };
