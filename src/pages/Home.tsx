// 首页：记录输入、列表展示、编辑与初次配置引导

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
  const { entries, isLoading, fetchEntriesByDate, deleteEntry } = useEntryStore();
  const { isConfigured, checkConfiguration } = useAIStore();
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [showSetupWizard, setShowSetupWizard] = useState(false);

  // 初始化用户和加载今日记录
  useEffect(() => {
    const init = async () => {
      try {
        // 初始化用户
        await invoke("init_user");
        // 检查 AI 配置
        await checkConfiguration();
        // 加载今日记录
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

  // 首次使用提示配置 AI
  useEffect(() => {
    if (isInitialized && !isConfigured) {
      // 延迟显示，给用户一些时间
      const timer = setTimeout(() => {
        setShowSetupWizard(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isInitialized, isConfigured]);

  const handleEntrySuccess = useCallback(() => {
    fetchEntriesByDate(new Date());
  }, [fetchEntriesByDate]);

  const handleEdit = useCallback((entry: Entry) => {
    setEditingEntry(entry);
  }, []);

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

  const handleSetupComplete = useCallback(() => {
    checkConfiguration();
  }, [checkConfiguration]);

  const today = format(new Date(), "yyyy年M月d日");

  return (
    <div className="h-full flex flex-col">
      <Header title="记录" subtitle="随手记下你正在做的事" />

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl mx-auto">
          {/* AI 配置提示 */}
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

          {/* 输入框 */}
          <div className="mb-6">
            <EntryInput onSuccess={handleEntrySuccess} />
          </div>

          {/* 今日标题 */}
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

          {/* 记录列表 */}
          <EntryList
            entries={entries}
            isLoading={isLoading || !isInitialized}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </div>
      </div>

      {/* 编辑模态框 */}
      {editingEntry && (
        <EntryEditor
          entry={editingEntry}
          onClose={() => setEditingEntry(null)}
          onSave={handleEntrySuccess}
        />
      )}

      {/* 设置向导 */}
      {showSetupWizard && (
        <SetupWizard
          onClose={() => setShowSetupWizard(false)}
          onComplete={handleSetupComplete}
        />
      )}
    </div>
  );
}
