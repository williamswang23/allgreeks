// Copyright (c) 2026, Williams.Wang. All rights reserved. Use restricted under LICENSE terms.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import katex from "katex";
import { FORMULA_GROUPS, FORMULA_SYMBOLS } from "../src/config/formulaConfig.js";
import { ALL_SURFACE_SPECS } from "../src/config/dashboardConfig.js";
import { BlackScholesModel, GreeksEngine } from "../src/model/BlackScholesModel.js";

const model = new BlackScholesModel({ tMin: 0.02, sigmaMin: 0.05, maxAbsD: 8 });
const engine = new GreeksEngine(model);
const points = [90, 100, 120].flatMap((S) =>
  [0.03, 0.5, 1.5].flatMap((T) =>
    [0, 0.03].map((q) => ({ S, K: 100, T, sigma: 0.3, r: 0.04, q })),
  ),
);

function derivative(fn, args, parameter) {
  const step = parameter === "S" ? 0.001 : 0.00001;
  return (fn({ ...args, [parameter]: args[parameter] + step }) -
    fn({ ...args, [parameter]: args[parameter] - step })) / (2 * step);
}

// 独立积分基准，避免对生产 CDF 的近似误差求导后放大误差。
function referenceCdf(x) {
  const steps = 2048;
  const h = x / steps;
  const density = (u) => Math.exp(-u * u / 2) / Math.sqrt(2 * Math.PI);
  let sum = density(0) + density(x);
  for (let i = 1; i < steps; i += 1) {
    sum += (i % 2 === 0 ? 2 : 4) * density(i * h);
  }
  return 0.5 + sum * h / 3;
}

function referenceCallPrice({ S, K, T, sigma, r, q }) {
  const d1 = (Math.log(S / K) + (r - q + sigma * sigma / 2) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);
  return S * Math.exp(-q * T) * referenceCdf(d1) - K * Math.exp(-r * T) * referenceCdf(d2);
}

function assertClose(actual, expected, context, relative = 3e-5, absolute = 3e-6) {
  assert.ok(Number.isFinite(actual) && Number.isFinite(expected), context);
  assert.ok(Math.abs(actual - expected) <= absolute + relative * Math.abs(expected),
    `${context}: analytical ${actual}, reference ${expected}`);
}

const methods = {
  delta: "deltaCall", gamma: "gamma", vega: "vega", theta: "thetaCallPerYear",
  vanna: "vanna", charm: "charmCall", vomma: "vomma", speed: "speed", zomma: "zomma", veta: "veta",
};
const finiteDifferences = {
  delta: (p) => derivative(referenceCallPrice, p, "S"),
  gamma: (p) => derivative((a) => engine.deltaCall(a), p, "S"),
  vega: (p) => derivative(referenceCallPrice, p, "sigma"),
  theta: (p) => -derivative(referenceCallPrice, p, "T"),
  vanna: (p) => derivative((a) => engine.deltaCall(a), p, "sigma"),
  charm: (p) => -derivative((a) => engine.deltaCall(a), p, "T"),
  vomma: (p) => derivative((a) => engine.vega(a), p, "sigma"),
  speed: (p) => derivative((a) => engine.gamma(a), p, "S"),
  zomma: (p) => derivative((a) => engine.gamma(a), p, "sigma"),
  veta: (p) => -derivative((a) => engine.vega(a), p, "T"),
};

for (const [name, method] of Object.entries(methods)) {
  test(`${name} agrees with finite differences across moneyness, tenor and dividend yields`, () => {
    for (const args of points) {
      assertClose(engine[method](args), finiteDifferences[name](args), `${name} ${JSON.stringify(args)}`);
    }
  });
}

test("formula reference covers every surface in the correct board group", () => {
  for (const group of FORMULA_GROUPS.filter((item) => item.id !== "bsm")) {
    const expected = ALL_SURFACE_SPECS.filter((spec) => spec.group === group.id).map((spec) => spec.id);
    if (group.id === "level1") expected.push("rate-rho", "dividend-rho");
    assert.deepEqual(group.entries.map((entry) => entry.id), expected);
  }
  const entries = FORMULA_GROUPS.flatMap((group) => group.entries);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
});

const entriesById = new Map(FORMULA_GROUPS.flatMap((group) => group.entries.map((entry) => [entry.id, entry])));

test("only side-dependent Greeks show separate call and put expressions", () => {
  const greeks = FORMULA_GROUPS.filter((group) => group.id !== "bsm").flatMap((group) => group.entries);
  assert.deepEqual(greeks.filter((entry) => entry.shared).map((entry) => entry.id),
    ["gamma", "vega", "vanna", "vomma", "speed", "zomma", "veta"]);
  assert.deepEqual(greeks.filter((entry) => entry.bySide).map((entry) => entry.id),
    ["delta", "theta", "rate-rho", "dividend-rho", "charm"]);
  for (const entry of greeks) {
    if (entry.shared) {
      assert.ok(entry.formula && !entry.bySide, entry.id);
    } else {
      assert.deepEqual(Object.keys(entry.bySide), ["call", "put"]);
      assert.notEqual(entry.bySide.call, entry.bySide.put);
      assert.equal(entry.formula, undefined);
    }
  }
});

test("put formulas use the complementary tails with the carry signs from put–call parity", () => {
  const rhs = (id, side) => entriesById.get(id).bySide[side].split(" = ")[1].replaceAll(" ", "");
  const asset = "e^{-qT}N(-d_1)";
  const strike = "e^{-rT}N(-d_2)";
  assert.equal(rhs("call", "put"), `K${strike}-S${asset}`);
  assert.equal(rhs("delta", "put"), `-${asset}`);
  assert.equal(rhs("rate-rho", "put"), `-KT${strike}`);
  assert.equal(rhs("dividend-rho", "put"), `ST${asset}`);
  assert.equal(rhs("theta", "put"), rhs("theta", "call")
    .replace("+qSe^{-qT}N(d_1)", `-qS${asset}`).replace("-rKe^{-rT}N(d_2)", `+rK${strike}`));
  assert.equal(rhs("charm", "put"), rhs("charm", "call").replace("qe^{-qT}N(d_1)", `-q${asset}`));
});

test("call and put decompositions include the same Taylor terms with the correct side's coefficients", () => {
  const moves = (formula) => [...formula.matchAll(/\\Delta\s*(S|\\sigma|t|r|q)(?:\)\^(\d))?/g)]
    .map(([, input, power]) => power ? `${input}^${power}` : input);
  const expectedMoves = ["S", "S^2", "S^3", "\\sigma", "\\sigma^2", "t", "r", "q",
    "S", "\\sigma", "S^2", "\\sigma", "S", "t", "\\sigma", "t"];
  const shared = [String.raw`\tfrac12\Gamma`, String.raw`\tfrac16\mathrm{Speed}`, String.raw`\nu`,
    String.raw`\tfrac12\mathrm{Vomma}`, String.raw`\mathrm{Vanna}`, String.raw`\tfrac12\mathrm{Zomma}`, String.raw`\mathrm{Veta}`];
  for (const [side, symbol] of [["call", "C"], ["put", "P"]]) {
    const greek = entriesById.get("price-change").bySide[side];
    const expanded = entriesById.get("price-change-expanded").bySide[side];
    for (const formula of [greek, expanded]) {
      assert.deepEqual(moves(formula), expectedMoves);
      assert.ok(formula.startsWith(String.raw`\Delta ${symbol} =`));
      assert.ok(formula.endsWith(`+ R_${symbol}`));
    }
    for (const coefficient of shared) assert.ok(greek.includes(coefficient), coefficient);
    for (const id of ["delta", "theta", "rate-rho", "dividend-rho", "charm"]) {
      const [name, coefficient] = entriesById.get(id).bySide[side].split(" = ");
      assert.ok(greek.includes(name), name);
      assert.ok(expanded.includes(coefficient), `${side} ${id}`);
    }
    assert.doesNotMatch(expanded, /\\(?:Gamma|Theta|nu|mathrm)\b|\\rho_|\\Delta_/);
  }
});

test("all formulas, derivative definitions and legend symbols render with accessible math", () => {
  const expressions = [
    ...[...entriesById.values()].flatMap((entry) => [
      [entry.formula, true], [entry.definition, false],
      ...Object.values(entry.bySide ?? {}).map((formula) => [String.raw`\displaystyle ${formula}`, false]),
    ]).filter(([formula]) => formula),
    ...FORMULA_SYMBOLS.map(([symbol]) => [symbol, false]),
  ];
  for (const [expression, displayMode] of expressions) {
    const html = katex.renderToString(expression, { displayMode, throwOnError: true, strict: "error", trust: false });
    assert.match(html, /class="katex"/);
    assert.match(html, /<math/);
    assert.doesNotMatch(html, /katex-error/);
  }
});

test("worker and main thread agree on all Greeks with a varying volatility grid", () => {
  const messages = [];
  const self = { postMessage: (message) => messages.push(message) };
  runInNewContext(readFileSync(new URL("../src/workers/GreeksWorker.js", import.meta.url), "utf8"), { self });
  const tAxis = [0.03, 1.5];
  const Fgrid = [[90, 120], [90, 120]];
  const Kgrid = [[100, 100], [100, 100]];
  const sigmaGrid = [[0.15, 0.35], [0.4, 0.2]];
  for (const q of [0, 0.03]) {
    self.onmessage({ data: { type: "COMPUTE_GREEKS", requestId: q,
      data: { kAxis: [-0.1, 0.1], tAxis, Fgrid, Kgrid, sigmaGrid,
        params: { sigma: 0.25, r: 0.04, q }, greekNames: Object.keys(methods) } } });
    const response = messages.at(-1);
    assert.equal(response.type, "GREEKS_COMPUTED");
    assert.equal(response.requestId, q);
    for (const [name, method] of Object.entries(methods)) {
      for (let i = 0; i < tAxis.length; i += 1) {
        for (let j = 0; j < Fgrid[i].length; j += 1) {
          const args = { S: Fgrid[i][j], K: Kgrid[i][j], T: tAxis[i], sigma: sigmaGrid[i][j], r: 0.04, q };
          assertClose(response.data[name][i][j], engine[method](args), `${name} worker (${i}, ${j})`, 1e-12, 1e-12);
        }
      }
    }
  }
});
