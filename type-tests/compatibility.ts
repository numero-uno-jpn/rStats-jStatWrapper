import jStat, { type JStatInstance, type NumericMatrix } from "../src/index.js";

const data: NumericMatrix = [[1, 2], [3, 4]];
const instance: JStatInstance = jStat(data);
const average: number | number[] = instance.mean();
const transposed: JStatInstance = instance.transpose();
const dimensions: { rows: number; cols: number } = jStat.dimensions(data);
const density: number = jStat.normal.pdf(0, 0, 1);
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

void [average, transposed, dimensions, density, reduced, sliced, histogram, spline, mapped, cloned, mappedInPlace, zStatistic, tStatistic, confidenceInterval, eigenvectors, eigenvalues, lower, upper, inverse, determinant, integral, interpolation, design, crossproduct, regression];
