// 前端调用 Tauri 命令的轻量封装

import { invoke } from "@tauri-apps/api/core";

// Tauri API 封装

export async function initUser() {
  return invoke("init_user");
}

export async function getCurrentUser() {
  return invoke("get_current_user");
}

export async function createEntry(request: Record<string, unknown>) {
  return invoke("create_entry", { request });
}

export async function getEntriesByDate(date: string) {
  return invoke("get_entries_by_date", { date });
}

export async function updateEntry(id: string, request: Record<string, unknown>) {
  return invoke("update_entry", { id, request });
}

export async function deleteEntry(id: string) {
  return invoke("delete_entry", { id });
}

export async function getRecentEntries(limit?: number) {
  return invoke("get_recent_entries", { limit });
}
