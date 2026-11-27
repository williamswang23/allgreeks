// Copyright (c) 2026, Williams.Wang. All rights reserved. Use restricted under LICENSE terms.

import katex from "katex";
import "katex/dist/katex.min.css";
import { FORMULA_GROUPS, FORMULA_SYMBOLS } from "../config/formulaConfig.js";

function math(expression, displayMode = false) {
  return katex.renderToString(expression, {
    displayMode,
    output: "htmlAndMathml",
    throwOnError: true,
    strict: "error",
    trust: false,
  });
}

function equationRegion(label, expression, displayMode) {
  return `<div class="formula-equation" tabindex="0" role="region" aria-label="${label} formula">${math(expression, displayMode)}</div>`;
}

function entryEquations(entry) {
  if (!entry.bySide) return equationRegion(entry.name, entry.formula, true);
  return `<div class="formula-pair">${Object.entries(entry.bySide).map(([side, expression]) => {
    const label = side === "call" ? "Call" : "Put";
    return `<div class="formula-side" data-side="${side}">
      <h4>${label}</h4>
      ${equationRegion(`${label} ${entry.name}`, String.raw`\displaystyle ${expression}`, false)}
    </div>`;
  }).join("")}</div>`;
}

/** Build an accessible reference for every plotted Greek. */
export function buildFormulaReferenceMarkup() {
  return `
    <section class="formula-card" id="formula-reference" aria-labelledby="formula-title">
      <div class="formula-card__header">
        <div>
          <span class="eyebrow">Analytical reference</span>
          <h2 id="formula-title">The mathematics behind the surfaces.</h2>
          <p>Black–Scholes–Merton · European calls and puts · Continuous dividends</p>
        </div>
        <span class="formula-card__seal" aria-hidden="true">${math(String.raw`\partial`)}</span>
      </div>
      <div class="formula-tabs" role="tablist" aria-label="Formula groups">
        ${FORMULA_GROUPS.map((group, index) => `
          <button type="button" class="formula-tab" role="tab" id="formula-tab-${group.id}"
            aria-controls="formula-panel-${group.id}" aria-selected="${index === 0}"
            tabindex="${index === 0 ? 0 : -1}" data-formula-tab="${group.id}">${group.label}</button>
        `).join("")}
      </div>
      ${FORMULA_GROUPS.map((group, index) => `
        <div class="formula-panel" role="tabpanel" id="formula-panel-${group.id}"
          aria-labelledby="formula-tab-${group.id}" tabindex="0" ${index === 0 ? "" : "hidden"}>
          <p class="formula-panel__intro">${group.description}</p>
          <div class="formula-grid">
            ${group.entries.map((entry) => `
              <article id="formula-${entry.id}" class="formula-entry${entry.wrap ? " formula-entry--wrap" : ""}" data-formula-id="${entry.id}">
                <div class="formula-entry__heading"><h3>${entry.name}</h3><span>${entry.badge}</span></div>
                ${entry.definition ? `<div class="formula-definition">${math(entry.definition)}</div>` : ""}
                ${entryEquations(entry)}
                <p>${entry.shared ? "<strong>Same formula for calls and puts.</strong> " : ""}${entry.note}</p>
              </article>
            `).join("")}
          </div>
        </div>
      `).join("")}
      <details class="formula-legend" open>
        <summary>Symbol legend <span>Every parameter, defined</span></summary>
        <dl class="formula-legend__grid">
          ${FORMULA_SYMBOLS.map(([symbol, name, explanation]) => `
            <div class="formula-legend__item">
              <dt><span class="formula-legend__symbol">${math(symbol)}</span><span>${name}</span></dt>
              <dd>${explanation}</dd>
            </div>
          `).join("")}
        </dl>
      </details>
      <div class="formula-conventions">
        <p><strong>Time & units.</strong> ${math(String.raw`\partial/\partial t = -\partial/\partial T`)}.
          Theta, Charm and Veta use calendar-time decay per year. Divide by 365 for a one-calendar-day approximation.
          A volatility percentage point is 0.01: multiply by 0.01 for each volatility derivative (0.0001 for Vomma).</p>
        <p><strong>Reading the surfaces.</strong> The Delta, Theta and Charm plots use the call formulas. The other seven plots apply to both options.
          These are BSM partial derivatives with fixed strike and other inputs.
          SVI supplies a volatility input at each grid point; the formulas do not include derivatives of the smile.
          The current board uses ${math(String.raw`S=F(T)`)} as its BSM input on each tenor slice, with
          ${math(String.raw`K=F(T)e^k`)}. A slope along the plotted grid is not itself one of these Greeks.</p>
        <p><strong>Numerical scope.</strong> The identities assume positive spot, strike, maturity and volatility.
          The explorer floors T at 0.02 years and σ at 0.05, and clips d₁ and d₂ to [−8, 8]; near those limits the displayed values are stabilized approximations.</p>
      </div>
      <p class="formula-source">Model reference: <a href="https://book.derivative-securities.org/Chapter_BlackScholes.html" target="_blank" rel="noreferrer">Pricing and Hedging Derivative Securities · The Black–Scholes Formula ↗</a></p>
    </section>
  `;
}

/** Wire tab selection and standard arrow-key navigation. */
export function bindFormulaReference(root) {
  const tabs = [...root.querySelectorAll("[data-formula-tab]")];
  root.querySelector("#open-formula-reference").addEventListener("click", () => {
    root.querySelector("#formula-reference").scrollIntoView({ block: "start" });
    tabs.find((tab) => tab.getAttribute("aria-selected") === "true").focus({ preventScroll: true });
  });
  function selectTab(selected) {
    tabs.forEach((tab) => {
      const active = tab === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      root.querySelector(`#${tab.getAttribute("aria-controls")}`).hidden = !active;
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
      const { key: pressedKey } = event;
      const destinations = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!(pressedKey in destinations)) return;
      event.preventDefault();
      const selected = tabs[destinations[pressedKey]];
      selectTab(selected);
      selected.focus();
    });
  });
}
