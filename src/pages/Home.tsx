/**
 * 首页（记录）
 *
 * 核心职责：
 * - 初始化：创建/加载本地用户、检查 AI 配置、拉取“今天”的记录
 * - 记录输入：直接记录或 AI 解析后确认保存
 * - 列表展示：展示今日条目，并支持编辑/删除
 * - 新手引导：未配置 AI 时弹出配置向导
 *
 * 主干数据流（从 UI 到本地 DB）：
 * `EntryInput` → `useEntryStore.createEntry` → `invoke("create_entry")` → Rust `entry_commands::create_entry`
 */

import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import { invoke } from "@tauri-apps/api/core";
import { Sparkles } from "lucide-react";
import toast from "react-hot-toast";

import { Header } from "@/components/layout";
import { EntryInput, EntryList, EntryEditor } from "@/components/entry";
import { SetupWizard } from "@/components/setup";
import { useEntryStore, useAIStore } from "@/stores";
import type { Entry } from "@/types";

export function HomePage() {
  /** Zustand：记录列表相关状态与操作（内部通过 Tauri invoke 调后端） */
  const { entries, isLoading, fetchEntriesByDate, deleteEntry } = useEntryStore();
  /** Zustand：AI 配置状态（是否配置 API Key） */
  const { isConfigured, checkConfiguration } = useAIStore();

  /** 当前正在编辑的条目（用于控制编辑模态框） */
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  /** 是否完成“初始化流程”（防止页面在初始化未完成时误显示向导/状态） */
  const [isInitialized, setIsInitialized] = useState(false);
  /** 是否展示首次配置向导（SetupWizard） */
  const [showSetupWizard, setShowSetupWizard] = useState(false);

  // 初始化：用户 + AI 配置 + 今日记录
  useEffect(() => {
    const init = async () => {
      try {
        // 1) 初始化本地用户（后端会在首次启动时插入 users 表）
        await invoke("init_user");
        // 2) 检查 AI 配置（是否已保存 API Key）
        await checkConfiguration();
        // 3) 拉取今日记录（entries 表）
        await fetchEntriesByDate(new Date());
        setIsInitialized(true);
      } catch (error) {
        console.error("初始化失败:", error);
        toast.error("初始化失败");
        setIsInitialized(true);
      }
    };

    init();
  }, [fetchEntriesByDate, checkConfiguration]);

  // 首次使用（或未配置）时，延迟弹出 AI 配置向导
  useEffect(() => {
    if (isInitialized && !isConfigured) {
      // 延迟显示：避免用户一进来就被弹窗打断
      const timer = setTimeout(() => {
        setShowSetupWizard(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isInitialized, isConfigured]);

  /** 子组件保存成功后的回调：刷新今日列表 */
  const handleEntrySuccess = useCallback(() => {
    fetchEntriesByDate(new Date());
  }, [fetchEntriesByDate]);

  /** 打开编辑模态框 */
  const handleEdit = useCallback((entry: Entry) => {
    setEditingEntry(entry);
  }, []);

  /** 删除条目：先确认，再调用 store 删除（后端 delete_entry） */
  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("确定要删除这条记录吗？")) return;
      try {
        await deleteEntry(id);
        toast.success("已删除");
      } catch (error) {
        toast.error("删除失败: " + String(error));
      }
    },
    [deleteEntry]
  );

  /** 向导完成后：重新检查配置，刷新 UI（例如隐藏提示卡片） */
  const handleSetupComplete = useCallback(() => {
    checkConfiguration();
  }, [checkConfiguration]);

  /** UI 展示用：今日日期标题 */
  const today = format(new Date(), "yyyy年M月d日");

  return (
    <div className="h-full flex flex-col">
      <Header title="记录" subtitle="随手记下你正在做的事" />

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl mx-auto">
          {/* 顶部提示卡：未配置 AI 时，引导用户去配置 */}
          {isInitialized && !isConfigured && (
            <div
              className="card mb-4 bg-primary-50 border-primary-200 cursor-pointer hover:bg-primary-100 transition-colors"
              onClick={() => setShowSetupWizard(true)}
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-primary" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-primary-700">
                    配置 AI 服务，解锁智能解析功能
                  </p>
                  <p className="text-xs text-primary-600 mt-0.5">
                    点击配置 OpenAI API，让 AI 自动识别你的活动类型、情绪和专注度
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 输入区域：支持直接记录 / AI 解析 */}
          <div className="mb-6">
            <EntryInput onSuccess={handleEntrySuccess} />
          </div>

          {/* 列表标题：今日日期 + 条目数量 */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-gray-500">
              {today} 的记录
            </h2>
            {entries.length > 0 && (
              <span className="text-xs text-gray-400">
                共 {entries.length} 条
              </span>
            )}
          </div>

          {/* 今日记录列表：包含编辑/删除入口 */}
          <EntryList
            entries={entries}
            isLoading={isLoading || !isInitialized}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </div>
      </div>

      {/* 编辑模态框：编辑完成后通过 onSave 刷新列表 */}
      {editingEntry && (
        <EntryEditor
          entry={editingEntry}
          onClose={() => setEditingEntry(null)}
          onSave={handleEntrySuccess}
        />
      )}

      {/* 首次配置向导：用于输入 OpenAI baseUrl/model/apiKey */}
      {showSetupWizard && (
        <SetupWizard
          onClose={() => setShowSetupWizard(false)}
          onComplete={handleSetupComplete}
        />
      )}
    </div>
  );
}
