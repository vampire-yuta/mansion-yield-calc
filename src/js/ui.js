/**
 * ui.js
 * 中古マンション利回り計算ツール - UI制御・描画
 */

import { calcSummary, calcDownpaymentSimulation, calcYearlySimulation } from './simulation.js';

// ---- フォームからパラメータ取得 ----------------------------------------

function getParams() {
  const v = (id) => parseFloat(document.getElementById(id).value) || 0;
  return {
    // 基本情報
    cashPurchase: document.getElementById('cashPurchase').checked,
    propertyPrice: v('propertyPrice'),
    downpayment: v('downpayment'),
    miscCost: v('miscCost'),
    monthlyRent: v('monthlyRent'),
    managementFee: v('managementFee'),
    repairFund: v('repairFund'),
    collectionFee: v('collectionFee'),
    propertyTax: v('propertyTax'),
    interestRate: v('interestRate'),
    loanYears: v('loanYears'),
    simYears: v('simYears'),
    // 詳細設定
    interiorCost: v('interiorCost'),
    interiorInterval: v('interiorInterval') || 4,
    equipmentCost: v('equipmentCost'),
    equipmentInterval: v('equipmentInterval') || 16,
    insuranceCost: v('insuranceCost'),
    insuranceInterval: v('insuranceInterval') || 5,
    renewalMonths: v('renewalMonths') || 1,
    renewalInterval: v('renewalInterval') || 2,
    rentDeclineRate: v('rentDeclineRate'),
    vacancyRate: v('vacancyRate'),
  };
}

// ---- フォーマット -------------------------------------------------------

function fmt(n) {
  return Math.round(n).toLocaleString('ja-JP');
}

function fmtSign(n) {
  const rounded = Math.round(n);
  return rounded >= 0
    ? `<span class="text-emerald-400">+${fmt(rounded)}</span>`
    : `<span class="text-rose-400">△${fmt(Math.abs(rounded))}</span>`;
}

function fmtYield(n) {
  return n.toFixed(2) + '%';
}

// ---- サマリー描画 -------------------------------------------------------

function renderSummary(s, cashPurchase) {
  document.getElementById('summarySection').classList.remove('hidden');

  document.getElementById('monthlyCFDuringLabel').textContent = cashPurchase ? '月間CF' : '月間CF（返済中）';
  document.getElementById('annualCFDuringLabel').textContent = cashPurchase ? '年間CF' : '年間CF（返済中）';
  ['monthlyCFAfterCard', 'annualCFAfterCard', 'monthlyPaymentCard', 'loanAmountCard'].forEach((id) => {
    document.getElementById(id).classList.toggle('hidden', cashPurchase);
  });

  // 利回り
  document.getElementById('grossYield').textContent = fmtYield(s.grossYield);
  document.getElementById('netYield').textContent = fmtYield(s.netYield);

  // 月間CF
  document.getElementById('monthlyCFDuring').innerHTML = fmtSign(s.monthlyCFDuring);
  document.getElementById('monthlyCFAfter').innerHTML = fmtSign(s.monthlyCFAfter);

  // 年間CF
  document.getElementById('annualCFDuring').innerHTML = fmtSign(s.annualCFDuring);
  document.getElementById('annualCFAfter').innerHTML = fmtSign(s.annualCFAfter);

  // ローン情報
  document.getElementById('monthlyPayment').textContent = fmt(s.monthlyPayment) + ' 円';
  document.getElementById('loanAmount').textContent = fmt(s.loanAmount) + ' 円';
  document.getElementById('totalInitialCost').textContent = fmt(s.totalInitialCost) + ' 円';
}

// ---- 頭金別シミュレーション描画 ----------------------------------------

function renderDownpaymentTable(rows) {
  const tbody = document.getElementById('downpaymentTbody');
  tbody.innerHTML = '';

  rows.forEach((r) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-800/50 transition-colors';
    tr.innerHTML = `
      <td class="px-3 py-2 text-right">${fmt(r.loanAmount / 10000)} 万</td>
      <td class="px-3 py-2 text-right">${fmt(r.downpayment)} 万</td>
      <td class="px-3 py-2 text-right">△${fmt(r.monthlyPayment)}</td>
      <td class="px-3 py-2 text-right font-medium">${fmtSign(r.monthlyCF)}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ---- 年次CFシミュレーション描画 ----------------------------------------

function renderYearlyTable(rows) {
  const tbody = document.getElementById('yearlyTbody');
  tbody.innerHTML = '';

  rows.forEach((r) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-800/50 transition-colors text-xs';
    tr.innerHTML = `
      <td class="px-2 py-1.5 text-center font-medium">${r.year}</td>
      <td class="px-2 py-1.5 text-right">${fmt(r.annualRent)}</td>
      <td class="px-2 py-1.5 text-right">${r.updateFee ? fmt(r.updateFee) : '-'}</td>
      <td class="px-2 py-1.5 text-right">△${fmt(r.collectionFee)}</td>
      <td class="px-2 py-1.5 text-right">△${fmt(r.managementFee)}</td>
      <td class="px-2 py-1.5 text-right">△${fmt(r.repairFund)}</td>
      <td class="px-2 py-1.5 text-right">${r.interiorCost ? '△' + fmt(r.interiorCost) : '-'}</td>
      <td class="px-2 py-1.5 text-right">${r.equipmentCost ? '△' + fmt(r.equipmentCost) : '-'}</td>
      <td class="px-2 py-1.5 text-right">${r.insuranceCost ? '△' + fmt(r.insuranceCost) : '-'}</td>
      <td class="px-2 py-1.5 text-right">△${fmt(r.propertyTax)}</td>
      <td class="px-2 py-1.5 text-right">${r.loanPayment ? '△' + fmt(r.loanPayment) : '-'}</td>
      <td class="px-2 py-1.5 text-right font-medium">${fmtSign(r.annualCF)}</td>
      <td class="px-2 py-1.5 text-right font-medium">${fmtSign(r.cumulativeCF)}</td>
      <td class="px-2 py-1.5 text-right">${fmtSign(r.cumulativeMonthlyAvg)}</td>
      <td class="px-2 py-1.5 text-right">${r.loanBalance ? fmt(r.loanBalance) : '-'}</td>
      <td class="px-2 py-1.5 text-right">${fmtSign(r.saleCF110)}</td>
      <td class="px-2 py-1.5 text-right">${fmtSign(r.saleCF100)}</td>
      <td class="px-2 py-1.5 text-right">${fmtSign(r.saleCF90)}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ---- タブ切り替え -------------------------------------------------------

function initTabs() {
  const tabs = document.querySelectorAll('[data-tab]');
  const panels = document.querySelectorAll('[data-panel]');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('border-b-2', 'border-emerald-400', 'text-emerald-300', 'font-semibold'));
      panels.forEach((p) => p.classList.add('hidden'));

      tab.classList.add('border-b-2', 'border-emerald-400', 'text-emerald-300', 'font-semibold');
      document.querySelector(`[data-panel="${tab.dataset.tab}"]`).classList.remove('hidden');
    });
  });

  // 初期タブ選択
  tabs[0]?.click();
}

// ---- 詳細設定折りたたみ ------------------------------------------------

function initAdvancedToggle() {
  const toggle = document.getElementById('advancedToggle');
  const panel = document.getElementById('advancedPanel');
  const icon = document.getElementById('advancedIcon');

  toggle.addEventListener('click', () => {
    const isHidden = panel.classList.contains('hidden');
    panel.classList.toggle('hidden');
    icon.textContent = isHidden ? '▲' : '▼';
  });
}

// ---- 融資なしモード ----------------------------------------------------

function initCashPurchaseToggle() {
  const checkbox = document.getElementById('cashPurchase');
  const loanInputs = ['downpayment', 'interestRate', 'loanYears'];

  const apply = () => {
    loanInputs.forEach((id) => {
      const input = document.getElementById(id);
      input.disabled = checkbox.checked;
      input.parentElement.classList.toggle('opacity-40', checkbox.checked);
    });
  };

  checkbox.addEventListener('change', apply);
  apply();
}

// ---- 計算実行 -----------------------------------------------------------

function runCalculation() {
  const p = getParams();

  if (!p.propertyPrice || !p.monthlyRent) {
    alert('物件価格と賃料は必須です。');
    return;
  }

  const summary = calcSummary(p);
  renderSummary(summary, p.cashPurchase);

  const downpaymentTab = document.querySelector('[data-tab="downpayment"]');
  downpaymentTab.classList.toggle('hidden', p.cashPurchase);
  if (p.cashPurchase) {
    document.querySelector('[data-tab="yearly"]').click();
  }

  const downpaymentRows = calcDownpaymentSimulation(p);
  renderDownpaymentTable(downpaymentRows);

  const yearlyRows = calcYearlySimulation(p);
  renderYearlyTable(yearlyRows);

  // 結果セクションを表示してスクロール
  document.getElementById('resultsSection').classList.remove('hidden');
  document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---- 初期化 ------------------------------------------------------------

export function init() {
  initTabs();
  initAdvancedToggle();
  initCashPurchaseToggle();

  document.getElementById('calcBtn').addEventListener('click', runCalculation);

  // Enterキーでも計算実行
  document.querySelectorAll('input').forEach((input) => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runCalculation();
    });
  });
}
