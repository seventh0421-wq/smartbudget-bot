
export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  date: string;
}

export interface BudgetData {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  fixedExpense: number;
  variableExpense: number;
  topCategories: string;
  goals?: Record<string, number>;
}

export interface CategoryItem {
  name: string;
  value: number;
  goal?: number;
}
