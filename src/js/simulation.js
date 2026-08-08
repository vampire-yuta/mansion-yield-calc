/**
 * simulation.js
 * 中古マンション利回り計算ツール - シミュレーション計算
 */

import {
  calcMonthlyPayment,
  calcLoanBalance,
  calcGrossYield,
  calcNetYield,
  calcMonthlyCF,
  calcAnnualCF,
  calcSaleCF,
} from './calculator.js';

/**
 * サマリー計算（表面/実質利回り、月間CF、年間CF）
 * @param {Object} p - 入力パラメータ
 */
export function calcSummary(p) {
  const propertyPrice = p.propertyPrice * 10000;
  const downpayment = p.cashPurchase ? p.propertyPrice : p.downpayment;
  const loanAmount = p.cashPurchase ? 0 : (p.propertyPrice - p.downpayment) * 10000;
  const miscCost = p.miscCost * 10000;
  const totalInitialCost = (downpayment + p.miscCost) * 10000;
  const totalInvestment = propertyPrice + miscCost;
  const loanMonths = p.loanYears * 12;

  const monthlyPayment = p.cashPurchase
    ? 0
    : calcMonthlyPayment(loanAmount, p.interestRate, loanMonths);
  const annualRent = p.monthlyRent * 12;
  const annualExpenses =
    (p.managementFee + p.repairFund + p.collectionFee) * 12 + p.propertyTax;

  const grossYield = calcGrossYield(annualRent, propertyPrice);
  const netYield = calcNetYield(annualRent, annualExpenses, totalInvestment);

  const monthlyCF = calcMonthlyCF(
    p.monthlyRent,
    p.managementFee,
    p.repairFund,
    p.collectionFee,
    monthlyPayment,
    p.vacancyRate
  );

  const annualCFDuring = calcAnnualCF(monthlyCF.duringRepayment, p.propertyTax);
  const annualCFAfter = calcAnnualCF(monthlyCF.afterRepayment, p.propertyTax);

  return {
    propertyPrice,
    loanAmount,
    miscCost,
    totalInitialCost,
    monthlyPayment,
    grossYield,
    netYield,
    monthlyCFDuring: monthlyCF.duringRepayment,
    monthlyCFAfter: monthlyCF.afterRepayment,
    annualCFDuring,
    annualCFAfter,
  };
}

/**
 * 頭金別シミュレーション（10万円刻み）
 * @param {Object} p - 入力パラメータ
 * @returns {Array} 頭金別の月返済額・月収支一覧
 */
export function calcDownpaymentSimulation(p) {
  if (p.cashPurchase) return [];

  const propertyPrice = p.propertyPrice * 10000;
  const loanMonths = p.loanYears * 12;
  const rows = [];

  // 頭金: 0万 〜 物件価格の50%まで、10万円刻み
  const maxDownpayment = Math.floor(p.propertyPrice * 0.5 / 10) * 10;

  for (let dp = 0; dp <= maxDownpayment; dp += 10) {
    const loanAmount = (p.propertyPrice - dp) * 10000;
    if (loanAmount <= 0) break;

    const monthlyPayment = calcMonthlyPayment(loanAmount, p.interestRate, loanMonths);
    const monthlyCF = calcMonthlyCF(
      p.monthlyRent,
      p.managementFee,
      p.repairFund,
      p.collectionFee,
      monthlyPayment,
      p.vacancyRate
    );

    rows.push({
      loanAmount: dp === 0 ? propertyPrice : loanAmount,
      downpayment: dp,
      monthlyPayment: Math.round(monthlyPayment),
      monthlyCF: Math.round(monthlyCF.duringRepayment),
    });
  }

  return rows;
}

/**
 * 年次キャッシュフローシミュレーション
 * @param {Object} p - 入力パラメータ
 * @returns {Array} 年次CF一覧（N年分）
 */
export function calcYearlySimulation(p) {
  const propertyPrice = p.propertyPrice * 10000;
  const downpayment = p.cashPurchase ? p.propertyPrice : p.downpayment;
  const loanAmount = p.cashPurchase ? 0 : (p.propertyPrice - p.downpayment) * 10000;
  const totalInitialCost = (downpayment + p.miscCost) * 10000;
  const loanMonths = p.loanYears * 12;
  const simYears = p.simYears || 60;

  const monthlyPayment = p.cashPurchase
    ? 0
    : calcMonthlyPayment(loanAmount, p.interestRate, loanMonths);

  let cumulativeCF = 0;
  const rows = [];

  for (let year = 1; year <= simYears; year++) {
    const paidMonths = year * 12;

    // 賃料：下落率適用（空室率込み）
    const rentDecayFactor = Math.pow(1 - p.rentDeclineRate / 100, year - 1);
    const effectiveMonthlyRent = p.monthlyRent * rentDecayFactor * (1 - p.vacancyRate / 100);
    const annualRent = effectiveMonthlyRent * 12;

    // 更新料（N年ごとに賃料1ヶ月分）
    const updateFee = year % p.renewalInterval === 0
      ? p.monthlyRent * rentDecayFactor * p.renewalMonths
      : 0;

    // 固定支出（年額）
    const annualMgmtFee = p.managementFee * 12;
    const annualRepairFund = p.repairFund * 12;
    const annualCollectionFee = p.collectionFee * 12;

    // 定期費用
    const interiorCost = year % p.interiorInterval === 0 ? p.interiorCost : 0;
    const equipmentCost = year % p.equipmentInterval === 0 ? p.equipmentCost : 0;
    const insuranceCost = year % p.insuranceInterval === 0 ? p.insuranceCost : 0;

    // ローン返済額（完済後は0）
    const annualLoanPayment = !p.cashPurchase && paidMonths <= loanMonths ? monthlyPayment * 12 : 0;

    // 賃貸CF
    const income = annualRent + updateFee;
    const expense = annualMgmtFee + annualRepairFund + annualCollectionFee
      + interiorCost + equipmentCost + insuranceCost
      + p.propertyTax + annualLoanPayment;
    const annualCF = income - expense;

    cumulativeCF += annualCF;
    const loanBalance = p.cashPurchase
      ? 0
      : Math.max(0, calcLoanBalance(loanAmount, p.interestRate, loanMonths, paidMonths));

    rows.push({
      year,
      annualRent: Math.round(annualRent),
      updateFee: Math.round(updateFee),
      collectionFee: Math.round(annualCollectionFee),
      managementFee: Math.round(annualMgmtFee),
      repairFund: Math.round(annualRepairFund),
      interiorCost: Math.round(interiorCost),
      equipmentCost: Math.round(equipmentCost),
      insuranceCost: Math.round(insuranceCost),
      propertyTax: p.propertyTax,
      loanPayment: Math.round(annualLoanPayment),
      annualCF: Math.round(annualCF),
      cumulativeCF: Math.round(cumulativeCF),
      cumulativeMonthlyAvg: Math.round(cumulativeCF / (year * 12)),
      loanBalance: Math.round(loanBalance),
      saleCF110: Math.round(calcSaleCF(cumulativeCF, propertyPrice, 1.1, loanBalance, totalInitialCost)),
      saleCF100: Math.round(calcSaleCF(cumulativeCF, propertyPrice, 1.0, loanBalance, totalInitialCost)),
      saleCF90: Math.round(calcSaleCF(cumulativeCF, propertyPrice, 0.9, loanBalance, totalInitialCost)),
    });
  }

  return rows;
}
