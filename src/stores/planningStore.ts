// 规划生成/保存/完成状态管理

import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";

interface GeneratedPlan {
  microSteps: string[];
  environmentAdvice: string[];
}

interface PlanData {
  id: string | null;
  targetDate: string;
  bigGoal: string;
  microSteps: string[];
  environmentAdvice: string[];
  completed: boolean;
  createdAt: string | null;
}

interface PlanningState {
  // 状态
  currentPlan: PlanData | null;
  isLoading: boolean;
  isGenerating: boolean;
  error: string | null;

  // 操作
  fetchPlan: (date: Date) => Promise<void>;
  generatePlan: (goal: string) => Promise<GeneratedPlan>;
  savePlan: (plan: PlanData) => Promise<void>;
  markCompleted: (planId: string) => Promise<void>;
  clearError: () => void;
}

export const usePlanningStore = create<PlanningState>((set, get) => ({
  currentPlan: null,
  isLoading: false,
  isGenerating: false,
  error: null,

  fetchPlan: async (date: Date) => {
    set({ isLoading: true, error: null });
    try {
      const dateStr = date.toISOString().split("T")[0];
      const plan = await invoke<PlanData | null>("get_plan", { date: dateStr });
      set({ currentPlan: plan, isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },

  generatePlan: async (goal: string) => {
    set({ isGenerating: true, error: null });
    try {
      const result = await invoke<GeneratedPlan>("generate_plan", { goal });
      set({ isGenerating: false });
      return result;
    } catch (error) {
      set({ error: String(error), isGenerating: false });
      throw error;
    }
  },

  savePlan: async (plan: PlanData) => {
    try {
      await invoke("save_plan_data", { plan });
      set({ currentPlan: plan });
    } catch (error) {
      set({ error: String(error) });
      throw error;
    }
  },

  markCompleted: async (planId: string) => {
    try {
      await invoke("mark_plan_completed", { planId });
      const { currentPlan } = get();
      if (currentPlan && currentPlan.id === planId) {
        set({ currentPlan: { ...currentPlan, completed: true } });
      }
    } catch (error) {
      set({ error: String(error) });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
