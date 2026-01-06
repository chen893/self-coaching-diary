// 界面状态管理：侧边栏/弹窗

import { create } from "zustand";

interface UIState {
  isSidebarCollapsed: boolean;
  isSetupWizardOpen: boolean;
  isCoachingModalOpen: boolean;

  // Actions
  toggleSidebar: () => void;
  openSetupWizard: () => void;
  closeSetupWizard: () => void;
  openCoachingModal: () => void;
  closeCoachingModal: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  isSidebarCollapsed: false,
  isSetupWizardOpen: false,
  isCoachingModalOpen: false,

  toggleSidebar: () =>
    set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),

  openSetupWizard: () => set({ isSetupWizardOpen: true }),
  closeSetupWizard: () => set({ isSetupWizardOpen: false }),

  openCoachingModal: () => set({ isCoachingModalOpen: true }),
  closeCoachingModal: () => set({ isCoachingModalOpen: false }),
}));
