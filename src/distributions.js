export function installDistributions(jStat, { R, summary, sampleProbability, unwrap, INSTANCE }) {
  const dist = (pdf, cdf, inv, sample, fields) => ({
    pdf, cdf, inv,
    ...(sample ? { sample: (...args) => inv(sampleProbability(), ...args) } : {}),
    ...fields,
  });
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
    mean:(a,b)=>a/(a+b),median:(a,b)=>R.qbeta(.5,a,b),mode:(a,b)=>summary("beta",{shape1:a,shape2:b},"mode"),variance:(a,b)=>a*b/((a+b)**2*(a+b+1))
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
  jStat.poisson = {
    pdf:(x,l)=>R.dpois(x,l),cdf:(x,l)=>R.ppois(x,l),mean:l=>l,variance:l=>l,
    sample:(l)=>R.qpois(sampleProbability(),l),
    sampleSmall:(l)=>R.qpois(sampleProbability(),l),
    sampleLarge:(l)=>R.qpois(sampleProbability(),l)
  };
  jStat.tukey = {cdf:(q,k,df)=>R.ptukey(q,k,df),inv:(p,k,df)=>R.qtukey(p,k,df)};
  jStat.noncentralt = {pdf:(x,df,ncp)=>R.dt(x,df,{ncp}),cdf:(x,df,ncp)=>R.pt(x,df,{ncp})};
  jStat.triangular = {pdf:(x,a,b,c)=>R.dtriang(x,{a,b,c}),cdf:(x,a,b,c)=>R.ptriang(x,{a,b,c}),inv:(p,a,b,c)=>R.qtriang(p,{a,b,c}),sample:(a,b,c)=>R.qtriang(sampleProbability(),{a,b,c}),mean:(a,b,c)=>(a+b+c)/3,median:(a,b,c)=>summary("triang",{a,b,c},"median"),mode:(_a,_b,c)=>c,variance:(a,b,c)=>(a*a+b*b+c*c-a*b-a*c-b*c)/18};
  jStat.arcsine = {pdf:(x,a,b)=>R.darcsine(x,{a,b}),cdf:(x,a,b)=>R.parcsine(x,{a,b}),inv:(p,a,b)=>R.qarcsine(p,{a,b}),sample:(a,b)=>R.qarcsine(sampleProbability(),{a,b}),mean:(a,b)=>(a+b)/2,median:(a,b)=>(a+b)/2,mode:()=>NaN,variance:(a,b)=>(b-a)**2/8};
  jStat.laplace = {pdf:(x,mu=0,sigma=1)=>R.dlaplace(x,{mu,sigma}),cdf:(x,mu=0,sigma=1)=>R.plaplace(x,{mu,sigma}),mean:(mu=0)=>mu,median:(mu=0)=>mu,mode:(mu=0)=>mu,variance:(_mu=0,sigma=1)=>2*sigma*sigma,sample:(mu=0,sigma=1)=>R.qlaplace(sampleProbability(),{mu,sigma})};
  jStat.pareto = {pdf:(x,scale,shape)=>R.dpareto(x,{a:shape,b:scale}),cdf:(x,scale,shape)=>R.ppareto(x,{a:shape,b:scale}),inv:(p,scale,shape)=>R.qpareto(p,{a:shape,b:scale}),mean:(scale,shape)=>shape>1?shape*scale/(shape-1):Infinity,median:(scale,shape)=>scale*Math.pow(2,1/shape),mode:scale=>scale,variance:(scale,shape)=>shape>2?scale*scale*shape/((shape-1)**2*(shape-2)):Infinity};
  jStat.invgamma = {
    pdf:(x,a,b)=>R.dinvgamma(x,a,{beta:b}),
    cdf:(x,a,b)=>R.pinvgamma(x,a,{beta:b}),
    inv:(p,a,b)=>R.qinvgamma(p,a,{beta:b}),
    sample:(a,b)=>R.qinvgamma(sampleProbability(),a,{beta:b}),
    mean:(a,b)=>summary("invgamma",{alpha:a,beta:b},"mean"),
    mode:(a,b)=>summary("invgamma",{alpha:a,beta:b},"mode"),
    variance:(a,b)=>summary("invgamma",{alpha:a,beta:b},"variance")
  };
  jStat.kumaraswamy = {pdf:(x,a,b)=>R.dkumar(x,a,b),cdf:(x,a,b)=>R.pkumar(x,a,b),inv:(p,a,b)=>R.qkumar(p,a,b),mean:(a,b)=>summary("kumar",{a,b},"mean"),median:(a,b)=>summary("kumar",{a,b},"median"),mode:(a,b)=>summary("kumar",{a,b},"mode"),variance:(a,b)=>summary("kumar",{a,b},"variance")};

  const distributionNames = [
    "beta", "centralF", "cauchy", "chisquare", "exponential", "gamma", "invgamma",
    "kumaraswamy", "laplace", "lognormal", "noncentralt", "normal", "pareto",
    "studentt", "weibull", "uniform", "binomial", "negbin", "hypgeom", "poisson",
    "triangular", "tukey", "arcsine",
  ];
  for (const name of distributionNames) {
    const api = jStat[name];
    for (const method of ["pdf", "cdf", "inv"]) {
      if (typeof api[method] === "function") {
        const scalarMethod = api[method];
        api[method] = (x, ...args) => Array.isArray(x) ? NaN : scalarMethod(x, ...args);
      }
    }
    const Distribution = function(a, b, c) {
      if (!(this instanceof Distribution)) return new Distribution(a, b, c);
      this._a = a;
      this._b = b;
      this._c = c;
      return this;
    };
    Object.assign(Distribution, api);
    const parameters = instance => [instance._a, instance._b, instance._c];
    for (const method of ["pdf", "cdf", "inv"]) {
      Distribution.prototype[method] = function(x) {
        const args = parameters(this);
        if (!x && x !== 0) x = unwrap(this.data);
        if (x?.[INSTANCE]) x = unwrap(x);
        const evaluate = value => Array.isArray(value)
          ? value.map(evaluate)
          : Distribution[method](value, ...args);
        const result = evaluate(x);
        return Array.isArray(x) ? jStat(result) : result;
      };
    }
    for (const method of ["mean", "median", "mode", "variance"]) {
      Distribution.prototype[method] = function() {
        return Distribution[method](...parameters(this));
      };
    }
    Distribution.prototype.sample = function(target) {
      if (target === undefined) {
        if (typeof Distribution.sample !== "function") throw new TypeError(name + ".sample is not available");
        return Distribution.sample(...parameters(this));
      }
      const output = target?.[INSTANCE] ? target.toArray() : target;
      if (!Array.isArray(output)) throw new TypeError("sample target must be an array or jStat instance");
      if (typeof Distribution.sample !== "function") throw new TypeError(name + ".sample is not available");
      const count = output.reduce((total, row) => total + (Array.isArray(row) ? row.length : 1), 0);
      const samples = Array.from({ length: count }, () => Distribution.sample(...parameters(this)));
      let index = 0;
      const fill = value => Array.isArray(value) ? value.map(fill) : samples[index++];
      const generated = fill(output);
      const assign = (destination, source) => {
        for (let i = 0; i < destination.length; i++) {
          if (Array.isArray(destination[i])) assign(destination[i], source[i]);
          else destination[i] = source[i];
        }
      };
      assign(output, generated);
      return target;
    };
    jStat[name] = Distribution;
  }

    return distributionNames;
  }
