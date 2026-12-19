/// <reference types="node" />
export interface JStatFacade {
  (data: number[] | number[][]): JStatFacade & { data: number[] | number[][]; length?: number };
  [key: string]: any;
}
declare const jStat: JStatFacade;
export default jStat;
export { jStat };
