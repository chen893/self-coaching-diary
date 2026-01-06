// 记录状态管理：CRUD 与日期切换

import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import type { Entry, CreateEntryRequest, UpdateEntryRequest } from "@/types";
import { format } from "date-fns";

interface EntryState {
  entries: Entry[];
  isLoading: boolean;
  error: string | null;
  selectedDate: Date;

  // Actions
  setSelectedDate: (date: Date) => void;
  fetchEntriesByDate: (date: Date) => Promise<void>;
  createEntry: (request: CreateEntryRequest) => Promise<Entry>;
  updateEntry: (id: string, request: UpdateEntryRequest) => Promise<Entry>;
  deleteEntry: (id: string) => Promise<void>;
  fetchRecentEntries: (limit?: number) => Promise<void>;
}

export const useEntryStore = create<EntryState>((set, get) => ({
  entries: [],
  isLoading: false,
  error: null,
  selectedDate: new Date(),

  setSelectedDate: (date: Date) => {
    set({ selectedDate: date });
    get().fetchEntriesByDate(date);
  },

  fetchEntriesByDate: async (date: Date) => {
    set({ isLoading: true, error: null });
    try {
      const dateStr = format(date, "yyyy-MM-dd");
      const entries = await invoke<Entry[]>("get_entries_by_date", {
        date: dateStr,
      });
      set({ entries, isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },

  createEntry: async (request: CreateEntryRequest) => {
    set({ isLoading: true, error: null });
    try {
      const entry = await invoke<Entry>("create_entry", { request });
      set((state) => ({
        entries: [entry, ...state.entries],
        isLoading: false,
      }));
      return entry;
    } catch (error) {
      set({ error: String(error), isLoading: false });
      throw error;
    }
  },

  updateEntry: async (id: string, request: UpdateEntryRequest) => {
    set({ isLoading: true, error: null });
    try {
      const entry = await invoke<Entry>("update_entry", { id, request });
      set((state) => ({
        entries: state.entries.map((e) => (e.id === id ? entry : e)),
        isLoading: false,
      }));
      return entry;
    } catch (error) {
      set({ error: String(error), isLoading: false });
      throw error;
    }
  },

  deleteEntry: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await invoke("delete_entry", { id });
      set((state) => ({
        entries: state.entries.filter((e) => e.id !== id),
        isLoading: false,
      }));
    } catch (error) {
      set({ error: String(error), isLoading: false });
      throw error;
    }
  },

  fetchRecentEntries: async (limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const entries = await invoke<Entry[]>("get_recent_entries", { limit });
      set({ entries, isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },
}));
