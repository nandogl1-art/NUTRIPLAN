export type UserRole = 'nutritionist' | 'patient';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  crn?: string;
  nutritionistId?: string;
  createdAt: string;
  height?: number;
  currentWeight?: number;
  targetWeight?: number;
  birthDate?: string;
  photoURL?: string;
}

export interface Diet {
  id: string;
  name: string;
  description?: string;
  patientId: string;
  nutritionistId: string;
  createdAt: string;
  active: boolean;
}

export interface Meal {
  id: string;
  dietId: string;
  name: string;
  time: string;
  observations?: string;
  foods: FoodItem[];
}

export interface FoodItem {
  name: string;
  quantity: string;
  unit: string;
}

export interface ProgressEntry {
  id: string;
  patientId: string;
  nutritionistId: string;
  date: string;
  weight: number;
  bodyFat?: number;
  height?: number;
  notes?: string;
}

export interface MealLog {
  id: string;
  patientId: string;
  mealId: string;
  date: string;
  completed: boolean;
  completedAt?: string;
}
