// 教练会话与干扰源状态管理

import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";

interface CoachingSession {
  id: string;
  trigger: string;
  entryId: string | null;
  aiQuestion: string;
  userResponse: string | null;
  aiFollowup: string | null;
  distractionCaptured: string | null;
  createdAt: string;
}

interface DistractionItem {
  id: string;
  name: string;
  source: string | null;
  frequency: number;
  isBlocked: boolean;
  lastOccurred: string;
}

interface CoachingState {
  // 状态
  currentSession: CoachingSession | null;
  distractions: DistractionItem[];
  isLoading: boolean;
  showModal: boolean;

  // 操作
  startCoaching: (
    entryId: string | null,
    entryContent: string,
    trigger: string
  ) => Promise<void>;
  respondToCoaching: (
    response: string,
    distraction?: string
  ) => Promise<void>;
  closeModal: () => void;
  fetchDistractions: () => Promise<void>;
  addDistraction: (name: string, source?: string) => Promise<void>;
  toggleBlock: (itemId: string) => Promise<void>;
}

export const useCoachingStore = create<CoachingState>((set, get) => ({
  currentSession: null,
  distractions: [],
  isLoading: false,
  showModal: false,

  startCoaching: async (entryId, entryContent, trigger) => {
    set({ isLoading: true });
    try {
      const session = await invoke<CoachingSession>("start_coaching", {
        entryId,
        entryContent,
        trigger,
      });
      set({ currentSession: session, showModal: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  respondToCoaching: async (response, distraction) => {
    const { currentSession } = get();
    if (!currentSession) return;

    try {
      await invoke("respond_to_coaching", {
        sessionId: currentSession.id,
        response,
        distraction,
      });
      set({
        currentSession: {
          ...currentSession,
          userResponse: response,
          distractionCaptured: distraction || null,
        },
      });
    } catch (error) {
      throw error;
    }
  },

  closeModal: () => set({ showModal: false, currentSession: null }),

  fetchDistractions: async () => {
    try {
      const items = await invoke<DistractionItem[]>("get_distractions");
      set({ distractions: items });
    } catch (error) {
      console.error("获取干扰源失败:", error);
    }
  },

  addDistraction: async (name, source) => {
    try {
      const item = await invoke<DistractionItem>("add_distraction", {
        name,
        source,
      });
      set((state) => ({
        distractions: [...state.distractions.filter((d) => d.id !== item.id), item],
      }));
    } catch (error) {
      throw error;
    }
  },

  toggleBlock: async (itemId) => {
    try {
      const item = await invoke<DistractionItem>("toggle_distraction_block", {
        itemId,
      });
      set((state) => ({
        distractions: state.distractions.map((d) =>
          d.id === itemId ? item : d
        ),
      }));
    } catch (error) {
      throw error;
    }
  },
}));
