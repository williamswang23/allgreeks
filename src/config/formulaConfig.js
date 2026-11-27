// Copyright (c) 2026, Williams.Wang. All rights reserved. Use restricted under LICENSE terms.

const callN1 = String.raw`e^{-qT}N(d_1)`;
const callN2 = String.raw`e^{-rT}N(d_2)`;
const putN1 = String.raw`e^{-qT}N(-d_1)`;
const putN2 = String.raw`e^{-rT}N(-d_2)`;
const discountedDensity = String.raw`e^{-qT}\varphi(d_1)`;
const vega = String.raw`S ${discountedDensity}\sqrt{T}`;
const thetaDiffusion = String.raw`-\frac{S ${discountedDensity}\sigma}{2\sqrt{T}}`;
const charmDecay = String.raw`${discountedDensity}\frac{2(r-q)T-d_2\sigma\sqrt{T}}{2T\sigma\sqrt{T}}`;
const vetaFactor = String.raw`q+\frac{(r-q)d_1}{\sigma\sqrt{T}}-\frac{1+d_1d_2}{2T}`;

const call = {
  symbol: "C", price: `S ${callN1} - K ${callN2}`, delta: callN1,
  theta: `${thetaDiffusion} + qS ${callN1} - rK ${callN2}`,
  charm: `q ${callN1} - ${charmDecay}`,
  rateRho: `KT ${callN2}`, dividendRho: `-ST ${callN1}`,
};
const put = {
  symbol: "P", price: `K ${putN2} - S ${putN1}`, delta: `-${putN1}`,
  theta: `${thetaDiffusion} - qS ${putN1} + rK ${putN2}`,
  charm: `-q ${putN1} - ${charmDecay}`,
  rateRho: `-KT ${putN2}`, dividendRho: `ST ${putN1}`,
};

function bothSides(formula) {
  return { call: formula(call), put: formula(put) };
}

function priceChangeInGreeks({ symbol }) {
  return String.raw`\Delta ${symbol} = \Delta_${symbol}\,\Delta S + \tfrac12\Gamma(\Delta S)^2 + \tfrac16\mathrm{Speed}(\Delta S)^3 \\[5pt]
    {}+ \nu\,\Delta\sigma + \tfrac12\mathrm{Vomma}(\Delta\sigma)^2 \\[5pt]
    {}+ \Theta_${symbol}\,\Delta t + \rho_{r,${symbol}}\,\Delta r + \rho_{q,${symbol}}\,\Delta q \\[5pt]
    {}+ \mathrm{Vanna}\,\Delta S\,\Delta\sigma + \tfrac12\mathrm{Zomma}(\Delta S)^2\,\Delta\sigma \\[5pt]
    {}+ \mathrm{Charm}_${symbol}\,\Delta S\,\Delta t + \mathrm{Veta}\,\Delta\sigma\,\Delta t + R_${symbol}`;
}

function signedTerm(coefficient) {
  return coefficient.startsWith("-") ? coefficient : `+${coefficient}`;
}

function priceChangeInInputs({ symbol, delta, theta, rateRho, dividendRho, charm }) {
  return String.raw`\Delta ${symbol} = ${delta}\,\Delta S + \frac{${discountedDensity}}{2S\sigma\sqrt{T}}(\Delta S)^2 \\[5pt]
    {}- \frac{${discountedDensity}}{6S^2\sigma\sqrt{T}}\left(1+\frac{d_1}{\sigma\sqrt{T}}\right)(\Delta S)^3 \\[5pt]
    {}+ ${vega}\,\Delta\sigma + \frac{${vega}\,d_1d_2}{2\sigma}(\Delta\sigma)^2 \\[5pt]
    {}+ \Bigl[${theta}\Bigr]\Delta t \\[5pt]
    {}${signedTerm(rateRho)}\,\Delta r ${signedTerm(dividendRho)}\,\Delta q \\[5pt]
    {}- \frac{${discountedDensity}\,d_2}{\sigma}\,\Delta S\,\Delta\sigma
        + \frac{${discountedDensity}(d_1d_2-1)}{2S\sigma^2\sqrt{T}}(\Delta S)^2\,\Delta\sigma \\[5pt]
    {}+ \Bigl[${charm}\Bigr]\Delta S\,\Delta t \\[5pt]
    {}+ ${vega}\Bigl[${vetaFactor}\Bigr]\Delta\sigma\,\Delta t + R_${symbol}`;
}

// T is remaining maturity; calendar-time derivatives use ∂/∂t = −∂/∂T.
export const FORMULA_GROUPS = [
  {
    id: "bsm", label: "BSM foundations",
    description: "Compare a European call (C) and put (P) on the same underlying with the same strike, expiry, volatility, interest rate and continuous dividend yield. V denotes either option’s value.",
    entries: [
      {
        id: "call", name: "Call and put values", badge: "European",
        definition: String.raw`C-P = S e^{-qT} - K e^{-rT}`,
        bySide: bothSides(({ symbol, price }) => `${symbol} = ${price}`),
        note: "Put–call parity makes the price difference linear in spot and independent of volatility. This is why Gamma, Vega and their higher derivatives shown here agree.",
      },
      {
        id: "density", name: "Normal density", badge: "PDF",
        formula: String.raw`\varphi(x) = \frac{1}{\sqrt{2\pi}}\,e^{-x^2/2}`,
        note: "The standard normal probability density used throughout the Greeks.",
      },
      {
        id: "d1", name: "d₁", badge: "Standardized input",
        formula: String.raw`d_1 = \frac{\ln(S/K) + (r-q+\tfrac12\sigma^2)T}{\sigma\sqrt{T}}`,
        note: "Log-moneyness adjusted for carry and half the variance.",
      },
      {
        id: "d2", name: "d₂", badge: "Standardized input",
        formula: String.raw`\begin{aligned}d_2 &= d_1 - \sigma\sqrt{T}\\[4pt]&= \frac{\ln(S/K)+(r-q-\tfrac12\sigma^2)T}{\sigma\sqrt{T}}\end{aligned}`,
        note: "The same input shifted by total volatility over the remaining life.",
      },
      {
        id: "nd1", name: "N(d₁)", badge: "CDF",
        formula: String.raw`N(d_1) = \frac{1}{\sqrt{2\pi}}\int_{-\infty}^{d_1} e^{-u^2/2}\,\mathrm{d}u`,
        note: "The call’s asset term uses N(d₁). The put uses the complementary probability N(−d₁) = 1 − N(d₁).",
      },
      {
        id: "nd2", name: "N(d₂)", badge: "CDF",
        formula: String.raw`N(d_2) = \frac{1}{\sqrt{2\pi}}\int_{-\infty}^{d_2} e^{-u^2/2}\,\mathrm{d}u`,
        note: "Under the BSM risk-neutral measure, N(d₂) is the probability of expiring above K. The put uses N(−d₂) = 1 − N(d₂) for expiring below K.",
      },
      {
        id: "price-change", name: "Price change in Greeks", badge: "Taylor expansion", wrap: true,
        definition: String.raw`\Delta V=V_{\mathrm{end}}-V_{\mathrm{start}},\quad V\in\{C,P\}`,
        bySide: bothSides(priceChangeInGreeks),
        note: "Keep strike and expiry fixed and evaluate each Greek at the starting inputs. Subscripts C and P mark the coefficients that can differ. Each residual reconciles that option’s selected Taylor terms to its exact BSM price change. Dropping the residual gives a local approximation.",
      },
      {
        id: "price-change-expanded", name: "Price change in BSM inputs", badge: "Closed-form coefficients", wrap: true,
        bySide: bothSides(priceChangeInInputs),
        note: "The terms follow the same order in both forms. One calendar day gives Δt = 1/365 and reduces T by that amount. A move from 20% to 21% volatility gives Δσ = 0.01. A 25 basis point rise in r or q gives Δr or Δq = 0.0025.",
      },
    ],
  },
  {
    id: "level1", label: "Level 1 Greeks",
    description: "The board plots Delta, Gamma, Vega and Theta. The price-change expansion also uses rate and dividend Rho. Gamma is a second derivative.",
    entries: [
      {
        id: "delta", name: "Delta", badge: "1st order",
        definition: String.raw`\Delta = \frac{\partial V}{\partial S}`,
        bySide: bothSides(({ symbol, delta }) => String.raw`\Delta_${symbol} = ${delta}`),
        note: "Call Delta is positive and put Delta is negative. Their difference equals the dividend discount factor.",
      },
      {
        id: "gamma", name: "Gamma", badge: "2nd order", shared: true,
        definition: String.raw`\Gamma = \frac{\partial^2 V}{\partial S^2}`,
        formula: String.raw`\Gamma = \frac{${discountedDensity}}{S\sigma\sqrt{T}}`,
        note: "Gamma measures how Delta changes with spot, or the curvature of the option price.",
      },
      {
        id: "vega", name: "Vega", badge: "1st order", shared: true,
        definition: String.raw`\nu = \frac{\partial V}{\partial\sigma}`,
        formula: String.raw`\nu = ${vega}`,
        note: "Per 1.00 change in volatility. Divide by 100 for one volatility percentage point.",
      },
      {
        id: "theta", name: "Theta", badge: "1st order",
        definition: String.raw`\Theta = \frac{\partial V}{\partial t} = -\frac{\partial V}{\partial T}`,
        bySide: bothSides(({ symbol, theta }) => String.raw`\Theta_${symbol} = ${theta}`),
        note: "Theta measures the effect of calendar time passing, per year. The two Thetas coincide when the dividend yield and interest rate are both zero.",
      },
      {
        id: "rate-rho", name: "Interest-rate Rho", badge: "1st order",
        definition: String.raw`\rho_r = \frac{\partial V}{\partial r}`,
        bySide: bothSides(({ symbol, rateRho }) => String.raw`\rho_{r,${symbol}} = ${rateRho}`),
        note: "At fixed spot and dividend yield, a higher rate raises the call value and lowers the put value.",
      },
      {
        id: "dividend-rho", name: "Dividend-yield Rho", badge: "1st order",
        definition: String.raw`\rho_q = \frac{\partial V}{\partial q}`,
        bySide: bothSides(({ symbol, dividendRho }) => String.raw`\rho_{q,${symbol}} = ${dividendRho}`),
        note: "At fixed spot and interest rate, a higher dividend yield lowers the call value and raises the put value.",
      },
    ],
  },
  {
    id: "level2", label: "Level 2 Greeks",
    description: "Cross-sensitivities and higher derivatives. Speed and Zomma are third order; the other four are second order.",
    entries: [
      {
        id: "vanna", name: "Vanna", badge: "2nd order", shared: true,
        definition: String.raw`\mathrm{Vanna} = \frac{\partial^2 V}{\partial S\,\partial\sigma}`,
        formula: String.raw`\mathrm{Vanna} = -${discountedDensity}\frac{d_2}{\sigma}`,
        note: "Delta sensitivity to volatility, equivalently Vega sensitivity to spot.",
      },
      {
        id: "charm", name: "Charm", badge: "2nd order",
        definition: String.raw`\mathrm{Charm} = \frac{\partial\Delta}{\partial t} = -\frac{\partial\Delta}{\partial T}`,
        bySide: bothSides(({ symbol, charm }) => String.raw`\mathrm{Charm}_${symbol} = ${charm}`),
        note: "Charm measures how Delta changes as calendar time passes. Call Charm minus put Charm is q exp(−qT), so they coincide at zero dividend yield.",
      },
      {
        id: "vomma", name: "Vomma / Volga", badge: "2nd order", shared: true,
        definition: String.raw`\mathrm{Vomma} = \frac{\partial^2 V}{\partial\sigma^2} = \frac{\partial\nu}{\partial\sigma}`,
        formula: String.raw`\mathrm{Vomma} = \nu\,\frac{d_1d_2}{\sigma}`,
        note: "Vega sensitivity to volatility; both volatility derivatives use decimal units.",
      },
      {
        id: "speed", name: "Speed", badge: "3rd order", shared: true,
        definition: String.raw`\mathrm{Speed} = \frac{\partial^3 V}{\partial S^3} = \frac{\partial\Gamma}{\partial S}`,
        formula: String.raw`\mathrm{Speed} = -\frac{\Gamma}{S}\left(1+\frac{d_1}{\sigma\sqrt{T}}\right)`,
        note: "The rate at which Gamma changes with spot.",
      },
      {
        id: "zomma", name: "Zomma", badge: "3rd order", shared: true,
        definition: String.raw`\mathrm{Zomma} = \frac{\partial^3 V}{\partial S^2\,\partial\sigma} = \frac{\partial\Gamma}{\partial\sigma}`,
        formula: String.raw`\mathrm{Zomma} = \Gamma\,\frac{d_1d_2-1}{\sigma}`,
        note: "Gamma sensitivity to a decimal-unit change in volatility.",
      },
      {
        id: "veta", name: "Veta", badge: "2nd order", shared: true,
        definition: String.raw`\mathrm{Veta} = \frac{\partial\nu}{\partial t} = -\frac{\partial\nu}{\partial T}`,
        formula: String.raw`\mathrm{Veta} = \nu\left[${vetaFactor}\right]`,
        note: "Vega drift as calendar time passes, per year and per decimal volatility unit.",
      },
    ],
  },
];

export const FORMULA_SYMBOLS = [
  [String.raw`C,\;P,\;V`, "European option values", "C is the call price, P is the put price, and V stands for either. Values are per unit of the underlying. Subscripts C and P identify option-specific coefficients."],
  [String.raw`S,\;K`, "Spot & strike", "S is the BSM spot input; K is the fixed exercise price. Both use the same currency unit."],
  [String.raw`T,\;t`, "Remaining & calendar time", "T > 0 is time to expiry in years. As calendar time t advances, T decreases at the same rate."],
  [String.raw`\sigma`, "Annualized volatility", "Annual volatility in decimals: 20% is 0.20. Assumed positive and constant for each BSM evaluation."],
  [String.raw`r,\;q`, "Interest & dividend yield", "Continuously compounded annual risk-free rate r and continuous dividend yield q, in decimals."],
  [String.raw`d_1,\;d_2`, "Standardized inputs", "Dimensionless log-moneyness terms combining spot, strike, carry, volatility and time."],
  [String.raw`N(x),\;\varphi(x)`, "Normal CDF & PDF", "N is the standard normal cumulative distribution; φ is its density. The CDF integral has no elementary closed form."],
  [String.raw`\Delta,\;\Gamma,\;\nu,\;\Theta`, "Core Greek symbols", "Delta, Gamma, Vega (Greek nu) and Theta, respectively. Γ and ν are reused in the higher-order formulas."],
  [String.raw`\rho_r,\;\rho_q`, "Rate & dividend sensitivities", "The first is ∂V/∂r for the risk-free rate. The second is ∂V/∂q for the continuous dividend yield. Both use decimal changes."],
  [String.raw`\Delta S,\;\Delta\sigma,\;\Delta t,\;\Delta r,\;\Delta q`, "Input changes", "Use end minus start for spot, volatility, rates and yields. Δt is elapsed calendar time in years, so the new remaining maturity is T − Δt."],
  [String.raw`R_C,\;R_P`, "Repricing residuals", "For each option, subtract the displayed contributions from its exact BSM price change. The residual includes time curvature, interactions with rates or yields, and other omitted Taylor terms."],
  [String.raw`S_0,\;F(T)`, "Reference spot & forward", "S₀ is the Spot Reference control. F(T) = S₀ exp((r − q)T) is the forward used to construct the strike grid."],
  [String.raw`k = \ln(K/F(T))`, "Surface moneyness axis", "Log-forward moneyness. k = 0 is forward at-the-money; positive k means a higher strike."],
  [String.raw`e,\;\ln,\;\pi`, "Mathematical constants", "e is the natural exponential base, ln the natural logarithm, and π the circle constant."],
  [String.raw`x,\;u,\;\partial`, "Arguments & derivatives", "x is a normal-distribution argument; u is a dummy integration variable; ∂ denotes a partial derivative."],
];
