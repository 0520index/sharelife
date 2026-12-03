export type PayerType = 'split' | 'partnerA' | 'partnerB';

export type SplitMode = 'equal' | 'ratio' | 'income';

export interface Partner {
  id: 'partnerA' | 'partnerB';
  name: string;
  income: number; // 月収（手取り目安）
}

export interface SplitSettings {
  mode: SplitMode;
  partnerARatio: number; // 0 - 100 (mode === 'ratio' のときに使用)
}

export interface PropertyInfo {
  rent: number; // 家賃
  managementFee: number; // 管理費・共益費
  moveInDate: string; // 入居予定日 (YYYY-MM-DD)
  propertyName: string; // 物件メモ
}

export type InitialCostCategory = 'housing' | 'moving' | 'other';

export interface InitialCostItem {
  id: string;
  name: string;
  category: InitialCostCategory;
  calcType: 'fixed' | 'rentMultiplier'; // 定額 or 家賃の◯ヶ月分
  amount: number; // 定額の場合の金額
  multiplier: number; // 家賃倍率の場合の倍率（例: 1.1 = 1ヶ月+税）
  includeManagementFee?: boolean; // 倍率計算に管理費を含めるか
  payer: PayerType;
  enabled: boolean;
  memo?: string;
}

export type MonthlyCostCategory = 'housing' | 'utilities' | 'living' | 'savings';

export interface MonthlyCostItem {
  id: string;
  name: string;
  category: MonthlyCostCategory;
  amount: number;
  linkedToRent?: boolean; // 物件の家賃+管理費と自動連動
  payer: PayerType;
  enabled: boolean;
}

export type ChecklistCategory = 'appliance' | 'furniture' | 'daily' | 'other';

export interface ChecklistItem {
  id: string;
  name: string;
  category: ChecklistCategory;
  budget: number; // 予算
  actualPrice: number | null; // 実費（購入後入力）
  purchased: boolean;
  payer: PayerType;
  memo?: string;
}

export type TodoTiming = 'before' | 'after';
export type TodoAssignee = 'both' | 'partnerA' | 'partnerB';

export interface TodoItem {
  id: string;
  title: string;
  timing: TodoTiming;
  assignee: TodoAssignee;
  done: boolean;
  memo?: string;
}

export interface ShareLifeState {
  partners: {
    partnerA: Partner;
    partnerB: Partner;
  };
  splitSettings: SplitSettings;
  property: PropertyInfo;
  initialCosts: InitialCostItem[];
  monthlyCosts: MonthlyCostItem[];
  checklist: ChecklistItem[];
  todos: TodoItem[];
  includeChecklistInInitial: boolean;
  updatedAt: string;
}

export type TabId = 'dashboard' | 'initial' | 'monthly' | 'checklist' | 'todo' | 'settings';
