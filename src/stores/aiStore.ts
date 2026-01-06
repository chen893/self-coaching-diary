// AI 配置与解析状态管理

import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import type { ParsedEntry } from "@/types";

interface AIConfig {
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
  provider: string;
}

interface AIState {
  isConfigured: boolean;
  config: AIConfig | null;
  isParsing: boolean;
  parseError: string | null;

  // Actions
  checkConfiguration: () => Promise<void>;
  loadConfig: () => Promise<void>;
  saveConfig: (baseUrl: string, model: string, apiKey?: string) => Promise<void>;
  parseEntry: (content: string) => Promise<ParsedEntry>;
  testConnection: () => Promise<string>;
}

export const useAIStore = create<AIState>((set, get) => ({
  isConfigured: false,
  config: null,
  isParsing: false,
  parseError: null,

  checkConfiguration: async () => {
    try {
      const isConfigured = await invoke<boolean>("is_ai_configured");
      set({ isConfigured });
    } catch (error) {
      console.error("检查 AI 配置失败:", error);
      set({ isConfigured: false });
    }
  },

  loadConfig: async () => {
    try {
      const config = await invoke<AIConfig>("get_ai_config");
      set({ config, isConfigured: config.hasApiKey });
    } catch (error) {
      console.error("加载 AI 配置失败:", error);
    }
  },

  saveConfig: async (baseUrl: string, model: string, apiKey?: string) => {
    await invoke("save_ai_config", {
      request: { baseUrl, model, apiKey },
    });
    await get().loadConfig();
  },

  parseEntry: async (content: string) => {
    set({ isParsing: true, parseError: null });
    try {
      const result = await invoke<ParsedEntry>("parse_entry_with_ai", {
        request: { content },
      });
      set({ isParsing: false });
      return result;
    } catch (error) {
      const errorMsg = String(error);
      set({ isParsing: false, parseError: errorMsg });
      throw error;
    }
  },

  testConnection: async () => {
    return invoke<string>("test_ai_connection");
  },
}));
