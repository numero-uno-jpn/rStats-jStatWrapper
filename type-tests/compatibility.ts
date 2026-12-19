import jStat, { type JStatInstance, type NumericMatrix } from "../src/index.js";

const data: NumericMatrix = [[1, 2], [3, 4]];
const instance: JStatInstance = jStat(data);
const average: number = instance.mean();
const transposed: JStatInstance = instance.transpose();
const dimensions: { rows: number; cols: number } = jStat.dimensions(data);
const density: number = jStat.normal.pdf(0, 0, 1);

void [average, transposed, dimensions, density];
