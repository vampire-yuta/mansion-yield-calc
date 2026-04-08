/**
 * calculator.js
 * 中古マンション利回り計算ツール - コア計算ロジック
 */

/**
 * 元利均等返済の月返済額を計算
 * @param {number} principal - ローン元本（円）
 * @param {number} annualRate - 年利（%）
 * @param {number} months - 返済期間（ヶ月）
 * @returns {number} 月返済額（円）
 */
export function calcMonthlyPayment(principal, annualRate, months) {
  if (annualRate === 0) return principal / months;
  const r = annualRate / 100 / 12;
  return principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1);
}

/**
 * 残ローン残高を計算
 * @param {number} principal - ローン元本（円）
 * @param {number} annualRate - 年利（%）
 * @param {number} totalMonths - 総返済期間（ヶ月）
 * @param {number} paidMonths - 返済済み月数
 * @returns {number} ローン残高（円）
 */
export function calcLoanBalance(principal, annualRate, totalMonths, paidMonths) {
  if (paidMonths >= totalMonths) return 0;
  if (annualRate === 0) return principal * (1 - paidMonths / totalMonths);
  const r = annualRate / 100 / 12;
  const payment = calcMonthlyPayment(principal, annualRate, totalMonths);
  return principal * Math.pow(1 + r, paidMonths) - payment * (Math.pow(1 + r, paidMonths) - 1) / r;
}

/**
 * 表面利回りを計算
 * @param {number} annualRent - 年間賃料（円）
 * @param {number} propertyPrice - 物件価格（円）
 * @returns {number} 表面利回り（%）
 */
export function calcGrossYield(annualRent, propertyPrice) {
  return (annualRent / propertyPrice) * 100;
}

/**
 * 実質利回りを計算
 * @param {number} annualRent - 年間賃料（円）
 * @param {number} annualExpenses - 年間経費（管理費+修繕積立金+集金代行料）×12 + 固都税（円）
 * @param {number} totalInvestment - 投資総額（物件価格 + 諸費用）（円）
 * @returns {number} 実質利回り（%）
 */
export function calcNetYield(annualRent, annualExpenses, totalInvestment) {
  return ((annualRent - annualExpenses) / totalInvestment) * 100;
}

/**
 * 月間キャッシュフローを計算
 * @param {number} rent - 月間賃料（円）
 * @param {number} managementFee - 管理費（円/月）
 * @param {number} repairFund - 修繕積立金（円/月）
 * @param {number} collectionFee - 集金代行料（円/月）
 * @param {number} loanPayment - 月返済額（円/月）
 * @param {number} vacancyRate - 空室率（%）
 * @returns {{ duringRepayment: number, afterRepayment: number }}
 */
export function calcMonthlyCF(rent, managementFee, repairFund, collectionFee, loanPayment, vacancyRate) {
  const effectiveRent = rent * (1 - vacancyRate / 100);
  const fixedExpenses = managementFee + repairFund + collectionFee;
  return {
    duringRepayment: effectiveRent - fixedExpenses - loanPayment,
    afterRepayment: effectiveRent - fixedExpenses,
  };
}

/**
 * 年間キャッシュフローを計算（月間CF×12 - 固都税）
 * @param {number} monthlyCF - 月間CF（円）
 * @param {number} propertyTax - 固都税年額（円）
 * @returns {number} 年間CF（円）
 */
export function calcAnnualCF(monthlyCF, propertyTax) {
  return monthlyCF * 12 - propertyTax;
}

/**
 * 売却キャッシュフローを計算
 * 売却CF = 累計賃貸CF + 売却価格 - 借入残高 - 初期投資額
 * @param {number} cumulativeCF - 累計賃貸CF（円）
 * @param {number} propertyPrice - 物件価格（円）
 * @param {number} saleRatio - 売却価格係数（例: 1.1 = 110%）
 * @param {number} loanBalance - ローン残高（円）
 * @param {number} totalInitialCost - 初期投資額（頭金 + 諸費用）（円）
 * @returns {number} 売却CF（円）
 */
export function calcSaleCF(cumulativeCF, propertyPrice, saleRatio, loanBalance, totalInitialCost) {
  return cumulativeCF + propertyPrice * saleRatio - loanBalance - totalInitialCost;
}
