export function installRegression(jStat, { R, unwrap, flat }) {
  jStat.buildxmatrix = (...predictors) => jStat(predictors.map(x => [1, ...x]));
  jStat.builddxmatrix = predictors => jStat(predictors.map(x => [1, ...x]));
  jStat.buildjxmatrix = matrix => jStat(jStat.builddxmatrix(unwrap(matrix)));
  jStat.buildymatrix = values => jStat(values).transpose();
  jStat.buildjymatrix = matrix => jStat(unwrap(matrix)).transpose();
  jStat.matrixmult = (a,b)=>jStat(R.matMul(unwrap(a),unwrap(b)));
  jStat.xtranspx = a=>jStat(R.crossprod(unwrap(a)));
  jStat.xtranspxinv = a=>R.solve(R.crossprod(unwrap(a)));
  jStat.jMatYBar = function(x,beta) {
    if (arguments.length > 1) return jStat(R.matMul(unwrap(x),unwrap(beta)));
    return R.mean(flat(unwrap(x)));
  };
  const fitDesign = (x,y) => {
    const matrix=unwrap(x);
    const response=unwrap(y);
    const hasIntercept=Array.isArray(matrix[0]) && matrix.every(row=>row[0]===1);
    const predictors=hasIntercept?matrix.map(row=>row.slice(1)):matrix;
    return R.lm(predictors,response,{intercept:hasIntercept});
  };
  jStat.regress = (x,y)=>jStat(fitDesign(x,y).coefficients);
  const olsCompatibility = (x,y,sides=2)=>{
    const fit=fitDesign(x,y);
    const values=flat(unwrap(y));
    const fitted=fit.fittedValues;
    const residuals=fit.residuals;
    const ybar=fit.intercept?R.mean(values):0;
    const explained=R.sum(fitted.map(value=>(value-ybar)**2));
    const residualSum=R.sum(residuals.map(value=>value*value));
    const total=explained+residualSum;
    const dfModel=fit.fStatistic?.numdf??Math.max(0,fit.rank-(fit.intercept?1:0));
    const dfResidual=fit.dfResidual;
    const sigmaHat=Math.sqrt(residualSum/dfResidual);
    const se=fit.coefTable.stdError;
    const tValues=fit.coefTable.tValue;
    const pValues=fit.coefTable.pValue.map(value=>sides===1?value/2:value);
    const critical=R.qt(0.975,dfResidual);
    const interval95=fit.coefficients.map((coefficient,index)=>{
      const standardError=se[index]??NaN;
      return [coefficient-critical*standardError,coefficient+critical*standardError];
    });
    const R2=total===0?NaN:explained/total;
    return {
      ...fit,
      exog:unwrap(x),
      endog:values,
      nobs:values.length,
      df_model:dfModel,
      df_resid:dfResidual,
      coef:fit.coefficients,
      predict:fitted,
      resid:residuals,
      ybar,
      SST:total,
      SSE:explained,
      SSR:residualSum,
      R2,
      t:{se,t:tValues,p:pValues,sigmaHat,interval95},
      f:{F_statistic:fit.fStatistic?.value??NaN,pvalue:fit.fPValue??NaN},
      adjust_R2:fit.adjRSquared,
    };
  };
  jStat.regresst = (x,y,sides)=>{
    const result=olsCompatibility(x,y,sides);
    const stats=result.coef.map((coefficient,index)=>[
      coefficient,
      result.t.se[index]??NaN,
      Math.abs(result.t.t[index]??NaN),
      result.t.p[index]??NaN,
    ]);
    const anova={
      residuals:jStat(result.resid),
      ssr:result.SSE,
      msr:result.df_model>0?result.SSE/result.df_model:NaN,
      sse:result.SSR,
      mse:result.df_resid>0?result.SSR/result.df_resid:NaN,
      sst:result.SST,
      mst:result.SST/(result.nobs-1),
      r2:result.R2,
      fratio:result.f.F_statistic,
      pvalue:result.f.pvalue,
      rmse:result.t.sigmaHat,
      r2adj:result.adjust_R2,
    };
    return {...result,yBar:jStat(result.predict),regress:jStat(result.coef),stats,anova};
  };
  jStat.residuals = (x,y)=>{
    const values = unwrap(x), fitted = unwrap(y);
    if (!Array.isArray(values[0])) return jStat(values.map((value,index)=>value-fitted[index]));
    return jStat(fitDesign(values,fitted).residuals);
  };
  jStat.sst = (y,yAverage)=>{
    const values=flat(unwrap(y));
    const mean=yAverage===undefined?R.mean(values):yAverage;
    return R.sum(values.map(value=>(value-mean)**2));
  };
  jStat.ssr = (x,y)=>{
    if (typeof y === "number") return R.sum(flat(unwrap(x)).map(value=>(value-y)**2));
    const fit=fitDesign(x,y);
    const mean=fit.intercept?R.mean(flat(unwrap(y))):0;
    return R.sum(fit.fittedValues.map(value=>(value-mean)**2));
  };
  jStat.sse = (x,y)=>{
    const values=unwrap(x), second=unwrap(y);
    if (!Array.isArray(values[0])) return R.sum(values.map((value,index)=>(value-second[index])**2));
    const residuals=fitDesign(values,second).residuals;
    return R.sum(residuals.map(value=>value*value));
  };
  jStat.matrixsubtract = (a,b)=>jStat(jStat.subtract(unwrap(a),unwrap(b)));

    jStat.models = { ols: (y, x) => olsCompatibility(x, y) };
  }
