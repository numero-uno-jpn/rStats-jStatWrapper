import jStat, { type JStatFacade } from "@numero-uno-jpn/rstats-jstat-wrapper";

const facade: JStatFacade = jStat;
const average: number = facade.mean([1, 2, 3]);

void average;
