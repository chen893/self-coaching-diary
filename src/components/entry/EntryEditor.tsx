/**
 * 记录编辑弹窗（EntryEditor）
 *
 * 用途：对一条已保存的记录进行“结构化字段修正”，包括：
 * - 内容（content）
 * - 类别（category）
 * - 情绪（mood）
 * - 专注度（focusLevel）
 *
 * 数据流：
 * - 用户在弹窗内修改 → `useEntryStore.updateEntry` → `invoke("update_entry")` → 后端更新数据库
 */

import { useState } from "react";
import { X } from "lucide-react";
import type { Entry, Category, Mood } from "@/types";
import { CATEGORY_INFO, MOOD_INFO } from "@/types";
import { useEntryStore } from "@/stores";
import toast from "react-hot-toast";

interface EntryEditorProps {
  entry: Entry;
  onClose: () => void;
  onSave?: () => void;
}

/** 可选类别：与后端 Category 枚举保持一致 */
const categories: Category[] = [
  "STUDY",
  "REST",
  "CHORE",
  "FUN",
  "DISTRACTION",
  "UNCATEGORIZED",
];

/** 可选情绪：与后端 Mood 枚举保持一致 */
const moods: Mood[] = [
  "ENERGETIC",
  "NEUTRAL",
  "TIRED",
  "ANXIOUS",
  "FRUSTRATED",
];

export function EntryEditor({ entry, onClose, onSave }: EntryEditorProps) {
  // 编辑态：以传入 entry 为初始值，用户修改后再提交
  const [content, setContent] = useState(entry.content);
  const [category, setCategory] = useState<Category>(entry.category);
  const [mood, setMood] = useState<Mood | null>(entry.mood);
  const [focusLevel, setFocusLevel] = useState<number | null>(entry.focusLevel);
  // 提交态：防止重复提交
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 更新命令：调用后端 `update_entry`
  const updateEntry = useEntryStore((s) => s.updateEntry);

  // 提交更新：把本地编辑态同步到数据库
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
      try {
        await updateEntry(entry.id, {
          // 与 `src/types/entry.ts` 的 UpdateEntryRequest 对齐（camelCase）
          content,
          category,
          mood: mood ?? undefined,
          focusLevel: focusLevel ?? undefined,
          manuallyEdited: true,
        });
        toast.success("已更新");
        // 通知父组件刷新列表/数据
        onSave?.();
        // 关闭弹窗
        onClose();
      } catch (error) {
        toast.error("更新失败: " + String(error));
      } finally {
        setIsSubmitting(false);
      }
    };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full animate-slide-up">
        {/* 弹窗头部：标题 + 关闭按钮 */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="font-medium text-gray-900">编辑记录</h3>
          <button
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* 内容 */}
          <div>
            <label className="block text-sm text-gray-600 mb-1">内容</label>
            <textarea
              className="input"
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          {/* 类别 */}
          <div>
            <label className="block text-sm text-gray-600 mb-2">类别</label>
            {/* 类别选择：用 tag 样式展示，点击切换 */}
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const info = CATEGORY_INFO[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`category-tag transition-all ${
                      category === cat
                        ? `${info.bgColor} ${info.color} ring-2 ring-offset-1 ring-primary-200`
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                    onClick={() => setCategory(cat)}
                  >
                    {info.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 情绪 */}
          <div>
            <label className="block text-sm text-gray-600 mb-2">情绪</label>
            {/* 情绪选择：点击同一个选项可取消（置为 null） */}
            <div className="flex flex-wrap gap-2">
              {moods.map((m) => {
                const info = MOOD_INFO[m];
                return (
                  <button
                    key={m}
                    type="button"
                    className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                      mood === m
                        ? "bg-primary-100 text-primary-700 ring-2 ring-offset-1 ring-primary-200"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                    onClick={() => setMood(mood === m ? null : m)}
                  >
                    {info.emoji} {info.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 专注度 */}
          <div>
            <label className="block text-sm text-gray-600 mb-2">
              专注度: {focusLevel ?? "未设置"}
            </label>
            {/* range 滑块：简单直观的 1~10 */}
            <input
              type="range"
              min={1}
              max={10}
              value={focusLevel ?? 5}
              onChange={(e) => setFocusLevel(Number(e.target.value))}
              className="w-full accent-primary"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>低</span>
              <span>高</span>
            </div>
          </div>

          {/* 按钮 */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              取消
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? "保存中..." : "保存"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
