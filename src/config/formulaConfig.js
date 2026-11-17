// Copyright (c) 2026, Williams.Wang. All rights reserved. Use restricted under LICENSE terms.

// T is remaining maturity; calendar-time derivatives use ∂/∂t = −∂/∂T.
export const FORMULA_GROUPS = [
  {
    id: "bsm", label: "BSM foundations",
    description: "European call options with continuous dividends. All derivatives hold the other model inputs fixed.",
    entries: [
      {
        id: "call", name: "Call value", badge: "European",
        formula: String.raw`C = S e^{-qT}N(d_1) - K e^{-rT}N(d_2)`,
        note: "The discounted asset component less the discounted strike component.",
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
        note: "The asset-weighting term in the call price; call Delta is its dividend-discounted value.",
      },
      {
        id: "nd2", name: "N(d₂)", badge: "CDF",
        formula: String.raw`N(d_2) = \frac{1}{\sqrt{2\pi}}\int_{-\infty}^{d_2} e^{-u^2/2}\,\mathrm{d}u`,
        note: "The probability of expiring above K under the BSM risk-neutral measure, not a real-world forecast.",
      },
    ],
  },
  {
    id: "level1", label: "Level 1 Greeks",
    description: "The four core surfaces on this board. Level 1 is a navigation group: Gamma is a second derivative.",
    entries: [
      {
        id: "delta", name: "Delta", badge: "1st order",
        definition: String.raw`\Delta = \frac{\partial C}{\partial S}`,
        formula: String.raw`\Delta = e^{-qT}N(d_1)`,
        note: "Call value sensitivity to one unit of the BSM spot input.",
      },
      {
        id: "gamma", name: "Gamma", badge: "2nd order",
        definition: String.raw`\Gamma = \frac{\partial^2 C}{\partial S^2}`,
        formula: String.raw`\Gamma = \frac{e^{-qT}\varphi(d_1)}{S\sigma\sqrt{T}}`,
        note: "Delta sensitivity to spot; the curvature of the call price.",
      },
      {
        id: "vega", name: "Vega", badge: "1st order",
        definition: String.raw`\nu = \frac{\partial C}{\partial\sigma}`,
        formula: String.raw`\nu = S e^{-qT}\varphi(d_1)\sqrt{T}`,
        note: "Per 1.00 change in volatility. Divide by 100 for one volatility percentage point.",
      },
      {
        id: "theta", name: "Theta", badge: "1st order",
        definition: String.raw`\Theta = \frac{\partial C}{\partial t} = -\frac{\partial C}{\partial T}`,
        formula: String.raw`\begin{aligned}\Theta ={}&-\frac{S e^{-qT}\varphi(d_1)\sigma}{2\sqrt{T}}\\[5pt]&+qS e^{-qT}N(d_1)-rK e^{-rT}N(d_2)\end{aligned}`,
        note: "Change as calendar time passes, per year, with expiry fixed.",
      },
    ],
  },
  {
    id: "level2", label: "Level 2 Greeks",
    description: "Cross-sensitivities and higher derivatives. Speed and Zomma are third order; the other four are second order.",
    entries: [
      {
        id: "vanna", name: "Vanna", badge: "2nd order",
        definition: String.raw`\mathrm{Vanna} = \frac{\partial^2 C}{\partial S\,\partial\sigma}`,
        formula: String.raw`\mathrm{Vanna} = -e^{-qT}\varphi(d_1)\frac{d_2}{\sigma}`,
        note: "Delta sensitivity to volatility, equivalently Vega sensitivity to spot.",
      },
      {
        id: "charm", name: "Charm", badge: "2nd order",
        definition: String.raw`\mathrm{Charm} = \frac{\partial\Delta}{\partial t} = -\frac{\partial\Delta}{\partial T}`,
        formula: String.raw`\begin{aligned}\mathrm{Charm} ={}&q e^{-qT}N(d_1)\\[5pt]&-e^{-qT}\varphi(d_1)\frac{2(r-q)T-d_2\sigma\sqrt{T}}{2T\sigma\sqrt{T}}\end{aligned}`,
        note: "Call Delta drift as calendar time passes, per year.",
      },
      {
        id: "vomma", name: "Vomma / Volga", badge: "2nd order",
        definition: String.raw`\mathrm{Vomma} = \frac{\partial^2 C}{\partial\sigma^2} = \frac{\partial\nu}{\partial\sigma}`,
        formula: String.raw`\mathrm{Vomma} = \nu\,\frac{d_1d_2}{\sigma}`,
        note: "Vega sensitivity to volatility; both volatility derivatives use decimal units.",
      },
      {
        id: "speed", name: "Speed", badge: "3rd order",
        definition: String.raw`\mathrm{Speed} = \frac{\partial^3 C}{\partial S^3} = \frac{\partial\Gamma}{\partial S}`,
        formula: String.raw`\mathrm{Speed} = -\frac{\Gamma}{S}\left(1+\frac{d_1}{\sigma\sqrt{T}}\right)`,
        note: "The rate at which Gamma changes with spot.",
      },
      {
        id: "zomma", name: "Zomma", badge: "3rd order",
        definition: String.raw`\mathrm{Zomma} = \frac{\partial^3 C}{\partial S^2\,\partial\sigma} = \frac{\partial\Gamma}{\partial\sigma}`,
        formula: String.raw`\mathrm{Zomma} = \Gamma\,\frac{d_1d_2-1}{\sigma}`,
        note: "Gamma sensitivity to a decimal-unit change in volatility.",
      },
      {
        id: "veta", name: "Veta", badge: "2nd order",
        definition: String.raw`\mathrm{Veta} = \frac{\partial\nu}{\partial t} = -\frac{\partial\nu}{\partial T}`,
        formula: String.raw`\mathrm{Veta} = \nu\left[q+\frac{(r-q)d_1}{\sigma\sqrt{T}}-\frac{1+d_1d_2}{2T}\right]`,
        note: "Vega drift as calendar time passes, per year and per decimal volatility unit.",
      },
    ],
  },
];

export const FORMULA_SYMBOLS = [
  [String.raw`C`, "European call value", "Value per unit of the underlying, without a contract multiplier."],
  [String.raw`S,\;K`, "Spot & strike", "S is the BSM spot input; K is the fixed exercise price. Both use the same currency unit."],
  [String.raw`T,\;t`, "Remaining & calendar time", "T > 0 is time to expiry in years. As calendar time t advances, T decreases at the same rate."],
  [String.raw`\sigma`, "Annualized volatility", "Annual volatility in decimals: 20% is 0.20. Assumed positive and constant for each BSM evaluation."],
  [String.raw`r,\;q`, "Interest & dividend yield", "Continuously compounded annual risk-free rate r and continuous dividend yield q, in decimals."],
  [String.raw`d_1,\;d_2`, "Standardized inputs", "Dimensionless log-moneyness terms combining spot, strike, carry, volatility and time."],
  [String.raw`N(x),\;\varphi(x)`, "Normal CDF & PDF", "N is the standard normal cumulative distribution; φ is its density. The CDF integral has no elementary closed form."],
  [String.raw`\Delta,\;\Gamma,\;\nu,\;\Theta`, "Core Greek symbols", "Delta, Gamma, Vega (Greek nu) and Theta, respectively. Γ and ν are reused in the higher-order formulas."],
  [String.raw`S_0,\;F(T)`, "Reference spot & forward", "S₀ is the Spot Reference control. F(T) = S₀ exp((r − q)T) is the forward used to construct the strike grid."],
  [String.raw`k = \ln(K/F(T))`, "Surface moneyness axis", "Log-forward moneyness. k = 0 is forward at-the-money; positive k means a higher strike."],
  [String.raw`e,\;\ln,\;\pi`, "Mathematical constants", "e is the natural exponential base, ln the natural logarithm, and π the circle constant."],
  [String.raw`x,\;u,\;\partial`, "Arguments & derivatives", "x is a normal-distribution argument; u is a dummy integration variable; ∂ denotes a partial derivative."],
];
