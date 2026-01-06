// 复盘数据与 AI 总结状态管理

import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import type { DailyReview } from "@/types/review";

interface ReviewState {
  // 状态
  currentReview: DailyReview | null;
  isLoading: boolean;
  isGeneratingSummary: boolean;
  error: string | null;

  // 操作
  fetchDailyReview: (date: Date) => Promise<void>;
  generateAISummary: (date: Date) => Promise<string>;
  saveReview: (review: DailyReview) => Promise<void>;
  clearError: () => void;
}

export const useReviewStore = create<ReviewState>((set, get) => ({
  currentReview: null,
  isLoading: false,
  isGeneratingSummary: false,
  error: null,

  fetchDailyReview: async (date: Date) => {
    set({ isLoading: true, error: null });
    try {
      const dateStr = date.toISOString().split("T")[0];
      const review = await invoke<DailyReview>("get_daily_review", { date: dateStr });
      set({ currentReview: review, isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },

  generateAISummary: async (date: Date) => {
    set({ isGeneratingSummary: true, error: null });
    try {
      const dateStr = date.toISOString().split("T")[0];
      const summary = await invoke<string>("generate_review_summary", { date: dateStr });

      // 更新当前复盘的 AI 总结
      const { currentReview } = get();
      if (currentReview) {
        set({
          currentReview: { ...currentReview, aiSummary: summary },
          isGeneratingSummary: false,
        });
      }
      return summary;
    } catch (error) {
      set({ error: String(error), isGeneratingSummary: false });
      throw error;
    }
  },

  saveReview: async (review: DailyReview) => {
    try {
      await invoke("save_review", { review });
    } catch (error) {
      set({ error: String(error) });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
