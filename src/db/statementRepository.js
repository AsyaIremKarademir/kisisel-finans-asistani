// Taksitler ekranındaki aylık ekstre: seçili ayın özeti, geçen ayın toplamı ve gelecek taksitler.

import { getMonthSummary } from './budgetRepository';
import { listInstallmentPlans } from './installmentRepository';
import { futureInstallments } from '../utils/installments';
import { roundMoney, shiftMonth } from '../utils/money';

const PROJECTION_MONTHS = 6;

// Bütçesi girilmemiş aylarda en son girilen gelir kullanılır; hiç gelir yoksa kalan null olur.
function withEstimate(summary) {
  const income = summary.hasBudget ? summary.income : summary.suggestedIncome;
  return {
    ...summary,
    income,
    isEstimate: !summary.hasBudget && income !== null,
    remaining: income === null ? null : roundMoney(income - summary.spentTotal - summary.savedTotal),
  };
}

export async function getStatement(db, userId, month) {
  const plans = await listInstallmentPlans(db, userId);
  const future = futureInstallments(plans, month);

  // Son taksidin ayını geçmeden, en fazla önümüzdeki 6 ay
  const nextMonths = Array.from({ length: PROJECTION_MONTHS }, (_, i) => shiftMonth(month, i + 1)).filter(
    (m) => future.lastMonth && m <= future.lastMonth
  );
  const [current, previous, ...next] = await Promise.all(
    [month, shiftMonth(month, -1), ...nextMonths].map((m) => getMonthSummary(db, userId, m))
  );

  const hasPrevious = previous.hasBudget || previous.expenses.length > 0;
  return {
    ...withEstimate(current),
    plans,
    future,
    previousSpent: hasPrevious ? previous.spentTotal : null,
    projection: next.map(withEstimate),
  };
}
