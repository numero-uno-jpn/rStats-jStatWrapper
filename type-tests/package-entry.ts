import jStat, { type JStatFacade } from "@numero-uno-jpn/jstat-compat";

const facade: JStatFacade = jStat;
const average: number = facade.mean([1, 2, 3]);

void average;
