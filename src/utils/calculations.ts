import {
  ChecklistItem,
  InitialCostItem,
  MonthlyCostItem,
  PayerType,
  PropertyInfo,
  ShareLifeState,
} from '../types';

export function formatYen(amount: number): string {
  return `¥${Math.round(amount).toLocaleString('ja-JP')}`;
}

export function getPartnerARatio(state: ShareLifeState): number {
  const { splitSettings, partners } = state;
  if (splitSettings.mode === 'equal') {
    return 50;
  }
  if (splitSettings.mode === 'income') {
    const totalIncome = partners.partnerA.income + partners.partnerB.income;
    if (totalIncome <= 0) return 50;
    return Math.round((partners.partnerA.income / totalIncome) * 100);
  }
  return Math.min(100, Math.max(0, splitSettings.partnerARatio));
}

export function splitAmount(
  amount: number,
  payer: PayerType,
  partnerARatio: number
): { partnerA: number; partnerB: number } {
  if (payer === 'partnerA') {
    return { partnerA: amount, partnerB: 0 };
  }
  if (payer === 'partnerB') {
    return { partnerA: 0, partnerB: amount };
  }
  const a = Math.round((amount * partnerARatio) / 100);
  return { partnerA: a, partnerB: amount - a };
}

export function getInitialCostItemAmount(
  item: InitialCostItem,
  property: PropertyInfo
): number {
  if (!item.enabled) return 0;
  if (item.calcType === 'fixed') {
    return item.amount;
  }
  const base = item.includeManagementFee
    ? property.rent + property.managementFee
    : property.rent;
  return Math.round(base * item.multiplier);
}

export function getMonthlyCostItemAmount(
  item: MonthlyCostItem,
  property: PropertyInfo
): number {
  if (!item.enabled) return 0;
  if (item.linkedToRent) {
    return property.rent + property.managementFee;
  }
  return item.amount;
}

export function getChecklistItemAmount(item: ChecklistItem): number {
  return item.actualPrice !== null ? item.actualPrice : item.budget;
}

export interface CostSummary {
  total: number;
  partnerA: number;
  partnerB: number;
}

export function calculateInitialSummary(state: ShareLifeState): {
  baseInitial: CostSummary;
  checklist: CostSummary;
  grandTotal: CostSummary;
} {
  const ratioA = getPartnerARatio(state);

  const baseInitial: CostSummary = { total: 0, partnerA: 0, partnerB: 0 };
  for (const item of state.initialCosts) {
    const amount = getInitialCostItemAmount(item, state.property);
    if (amount <= 0) continue;
    const split = splitAmount(amount, item.payer, ratioA);
    baseInitial.total += amount;
    baseInitial.partnerA += split.partnerA;
    baseInitial.partnerB += split.partnerB;
  }

  const checklist: CostSummary = { total: 0, partnerA: 0, partnerB: 0 };
  for (const item of state.checklist) {
    const amount = getChecklistItemAmount(item);
    const split = splitAmount(amount, item.payer, ratioA);
    checklist.total += amount;
    checklist.partnerA += split.partnerA;
    checklist.partnerB += split.partnerB;
  }

  const grandTotal: CostSummary = state.includeChecklistInInitial
    ? {
        total: baseInitial.total + checklist.total,
        partnerA: baseInitial.partnerA + checklist.partnerA,
        partnerB: baseInitial.partnerB + checklist.partnerB,
      }
    : { ...baseInitial };

  return { baseInitial, checklist, grandTotal };
}

export function calculateMonthlySummary(state: ShareLifeState): CostSummary {
  const ratioA = getPartnerARatio(state);
  const summary: CostSummary = { total: 0, partnerA: 0, partnerB: 0 };

  for (const item of state.monthlyCosts) {
    const amount = getMonthlyCostItemAmount(item, state.property);
    if (amount <= 0) continue;
    const split = splitAmount(amount, item.payer, ratioA);
    summary.total += amount;
    summary.partnerA += split.partnerA;
    summary.partnerB += split.partnerB;
  }

  return summary;
}
