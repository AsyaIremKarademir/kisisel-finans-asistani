// Taksit planı hesapları.
// Plan: { totalAmount, downPayment, downPaymentMonth, count, firstMonth: "YYYY-AA", ... }
// Peşinat totalAmount'un içindedir; taksitlere kalan tutar bölünür.
import { roundMoney, shiftMonth } from './money';

export const MIN_INSTALLMENTS = 2;
export const MAX_INSTALLMENTS = 120;

function monthIndex(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return y * 12 + m;
}

// Peşinat düşüldükten sonra taksitlere bölünen tutar.
export function financedAmount({ totalAmount, downPayment }) {
  return roundMoney(totalAmount - (downPayment || 0));
}

// no. taksidin tutarı. Kuruşlar tam bölünmezse fark son taksite eklenir;
// böylece taksitlerin toplamı her zaman taksitlendirilen tutara eşit olur.
export function installmentAmount(financed, count, no = 1) {
  const totalCents = Math.round(financed * 100);
  const base = Math.floor(totalCents / count);
  return (no === count ? totalCents - base * (count - 1) : base) / 100;
}

// Planın verilen aydaki durumu.
// no: o ay ödenen taksidin sırası; plan başlamadıysa ya da bittiyse null.
// downPaymentDue: o ay ödenen peşinat (yoksa 0).
// futureTotal: o aydan sonraki aylara kalan tutar (ödenmemiş peşinat dahil).
export function planStatus(plan, month) {
  const position = monthIndex(month) - monthIndex(plan.firstMonth) + 1;
  const paidCount = Math.max(0, Math.min(plan.count, position));
  const financed = financedAmount(plan);
  const totalCents = Math.round(financed * 100);
  const baseCents = Math.floor(totalCents / plan.count);
  const downPayment = plan.downPayment || 0;
  const futureDownCents = downPayment > 0 && plan.downPaymentMonth > month ? Math.round(downPayment * 100) : 0;
  const isFinished = position > plan.count;
  const no = position >= 1 && !isFinished ? position : null;
  return {
    no,
    amount: installmentAmount(financed, plan.count, no ?? 1),
    downPaymentDue: plan.downPaymentMonth === month ? downPayment : 0,
    isFinished,
    isStarted: position >= 1,
    lastMonth: shiftMonth(plan.firstMonth, plan.count - 1),
    futureTotal:
      ((paidCount === plan.count ? 0 : totalCents - baseCents * paidCount) + futureDownCents) / 100,
  };
}

// Verilen ayda ödenecek taksitler ve peşinatlar; harcama listesi satırlarıyla aynı alanları taşır.
export function installmentsDueIn(plans, month) {
  return plans.flatMap((plan) => {
    const { no, amount, downPaymentDue } = planStatus(plan, month);
    const base = { id: plan.id, title: plan.title, category: plan.category };
    const items = [];
    if (downPaymentDue > 0) items.push({ ...base, amount: downPaymentDue, isDownPayment: true });
    if (no !== null) items.push({ ...base, amount, no, count: plan.count });
    return items;
  });
}

// Bir aydan sonraki taksitlerin toplamı ve son taksidin ayı (taksit kalmadıysa null).
export function futureInstallments(plans, month) {
  let total = 0;
  let lastMonth = null;
  plans.forEach((plan) => {
    const status = planStatus(plan, month);
    if (status.futureTotal <= 0) return;
    total += status.futureTotal;
    if (!lastMonth || status.lastMonth > lastMonth) lastMonth = status.lastMonth;
  });
  return { total, lastMonth };
}
