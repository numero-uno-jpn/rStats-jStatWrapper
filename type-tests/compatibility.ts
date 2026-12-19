import jStat, { type JStatInstance, type NumericData, type NumericMatrix, type NumericVector, type OLSResult, type DistributionInstance } from "../src/index.js";

const data: NumericMatrix = [[1, 2], [3, 4]];
const instance: JStatInstance = jStat(data);
const average: number | number[] = instance.mean();
const customQuantiles: NumericData = jStat.quantiles([1, 2, 3, 4], [0.25, 0.75], 0, 0);
const instanceQuantiles: NumericData = instance.quantiles([0.25, 0.75], 0.5, 0.5);
const transposed: JStatInstance = instance.transpose();
const dimensions: { rows: number; cols: number } = jStat.dimensions(data);
const density: number = jStat.normal.pdf(0, 0, 1);
const normalInstance = jStat.normal(0, 1);
const instanceDensity: number | NumericData = normalInstance.pdf(0);
const boundDensity: number | NumericData = jStat([0, 1]).normal(0, 1).pdf();
const boundDistributionData: JStatInstance | undefined = jStat([0, 1]).normal(0, 1).data;
const scalarSample: number | NumericData | JStatInstance = normalInstance.sample!();
const filledSample: number | NumericData | JStatInstance = normalInstance.sample!([0, 0, 0]);
const reduced: NumericMatrix = jStat.householder(data);
const sliced = jStat.slice(data, { row: { start: 0 }, col: { end: 1 } });
const histogram: number[] = jStat.histogram([1, 2, 2, 3], 2);
const spline: number = jStat.cubic_spline([0, 1, 2], [0, 1, 0], 0.5);
const mapped = jStat([1, 2, 3], value => value * 2);
const cloned = jStat(mapped);
const mappedInPlace = jStat.map(data, value => value + 1, true);
const zStatistic: number = mapped.zscore(4);
const tStatistic: number = mapped.tscore(4);
const confidenceInterval: [number, number] = mapped.tci(4, 0.05);
const [eigenvectors, eigenvalues] = jStat.jacobi(data);
const [lower, upper] = jStat.lu(data);
const inverse: NumericMatrix = jStat.inv(data);
const determinant: number = jStat.det(data);
const integral: number[] = jStat.romberg(x => x * x, 0, 1, 6);
const interpolation: number = jStat.lagrange([0, 1], [0, 1], 0.5);
const design: NumericMatrix = jStat.buildxmatrix([1, 2], [3, 4]);
const crossproduct: NumericMatrix = jStat.xtranspx(data);
const regression: number[] = jStat.regress(data, [1, 2]);
const tukey: Array<[[number, number], number]> = jStat.tukeyhsd([[1, 2, 3], [2, 3, 4]]);
const weibullCdf: number = jStat.weibull.cdf(2, 3, 4);
const poissonSample: number = jStat.poisson.sample!(4);
const distributionInstances: DistributionInstance[] = [
  jStat.beta(), jStat.centralF(), jStat.cauchy(), jStat.chisquare(), jStat.exponential(),
  jStat.gamma(), jStat.invgamma(), jStat.kumaraswamy(), jStat.laplace(), jStat.lognormal(),
  jStat.noncentralt(), jStat.normal(), jStat.pareto(), jStat.studentt(), jStat.weibull(),
  jStat.uniform(), jStat.binomial(), jStat.negbin(), jStat.hypgeom(), jStat.poisson(),
  jStat.triangular(), jStat.tukey(), jStat.arcsine(),
];
const tukeyProbability: number = jStat.tukey.cdf(1, 3, 10);
// @ts-expect-error jStat 1.9.6 does not expose a Tukey PDF.
jStat.tukey.pdf(1, 3, 10);
const model: OLSResult = jStat.models.ols([1, 2], data);
const instanceModel: OLSResult = jStat.models.ols(jStat([1, 2]), jStat(data));
const instanceCoefficients: number[] = jStat.regress(jStat(data), jStat([1, 2]));
const incompleteGamma: number = jStat.gammap(2, 1.5);
const incompleteBeta: number = jStat.ibeta(0.4, 2, 3);
const errorFunction: number = jStat.erfcinv(0.5);
const randomMatrix: NumericMatrix = jStat.rand(2, 3);
const randomNormal: number = jStat.randn();
const flattened: number[] = jStat.utils.toVector(data);
const vectorInstance = jStat([1, 2, 3]);
const vectorRanks: NumericData = vectorInstance.rank();
const vectorQuartiles = vectorInstance.quartiles();
const matrixHistogram: NumericData = jStat(data).histogram(4);
const vectorProduct: number | number[] = vectorInstance.product();
const matrixInstance = jStat(data);
const transposedInstance: JStatInstance = matrixInstance.transpose();
const inverseInstance: JStatInstance = matrixInstance.inv();
const instanceDeterminant: number = matrixInstance.det();
const symmetric: boolean = matrixInstance.symmetric();
const sumOfSquares: number = jStat.sumsqerr([1, 2, 3]);
const cumulative: number[] = jStat.cumsum([1, 2, 3]);
const matrixProduct: NumericMatrix = jStat.matrixmult(data, data);
const constructed: NumericMatrix = jStat.create(2, 2, (row, column) => row + column);
const sequence: number[] = jStat.seq(1, 5, 5, (value, index) => value + index);
const range: number[] = jStat.arange(1, 5, 1);
const copied: NumericData = jStat.copy(data);
const firstRow: number[] = jStat.rowa(data, 0);
const firstColumn: number[] = jStat.cola(data, 0);
const pooledVariance: number = jStat.pooledvariance([[1, 2], [3, 4]]);
const pooledDeviation: number = jStat.pooledstdev([[1, 2], [3, 4]]);
const covariance: number = jStat.covariance([1, 2, 3], [3, 2, 1]);
const correlation: number = jStat.corrcoeff([1, 2, 3], [3, 2, 1]);
const rankCorrelation: number = jStat.spearmancoeff([1, 2, 3], [3, 2, 1]);
const standardizedMoment: number = jStat.stanMoment([1, 2, 3], 3);
const powered: NumericData = jStat.pow(data, 2);
const anovaF: number = jStat.anovafscore([[1, 2], [3, 4]]);
const anovaP: number = jStat.anovaftest([[1, 2], [3, 4]]);
const anovaVariadic: number = jStat.anovafscore([1, 2], [3, 4]);
const anovaTestVariadic: number = jStat.anovaftest([1, 2], [3, 4]);
const fProbability: number = jStat.ftest(3, 1, 10);
const tukeyPairs: Array<[[number, number], number]> = jStat.tukeyhsd([[1, 2], [3, 4]]);
const isSignificant: boolean = jStat.significant(0.01);
const extendedFacade = jStat.extend({ custom: () => 1 });
const extendedMean: number = extendedFacade.mean([1, 2, 3]);
const targetObject = jStat.extend({ count: 1 }, { label: "ok" });
const targetCount: number = targetObject.count;

void [distributionInstances, tukeyProbability, average, instanceDensity, boundDensity, scalarSample, filledSample, customQuantiles, instanceQuantiles, transposed, dimensions, density, reduced, sliced, histogram, spline, mapped, cloned, mappedInPlace, zStatistic, tStatistic, confidenceInterval, eigenvectors, eigenvalues, lower, upper, inverse, determinant, integral, interpolation, design, crossproduct, regression, tukey, weibullCdf, poissonSample, model, incompleteGamma, incompleteBeta, errorFunction, randomMatrix, randomNormal, flattened, vectorRanks, vectorQuartiles, matrixHistogram, vectorProduct, sumOfSquares, cumulative, matrixProduct, constructed, sequence, range, copied, instanceModel, instanceCoefficients, transposedInstance, inverseInstance, instanceDeterminant, symmetric];
