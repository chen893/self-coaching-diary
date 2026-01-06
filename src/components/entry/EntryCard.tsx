/**
 * 记录卡片（EntryCard）
 *
 * 用于展示单条记录的“可读摘要”，包含：
 * - 内容（content）
 * - 类别标签（category）
 * - 情绪/专注度（可选）
 * - 时间与时长（根据 startTime/endTime 计算）
 * - AI 置信度提示（低于阈值时提示“建议确认”）
 * - 操作按钮：编辑 / 删除（由父组件提供回调）
 *
 * 依赖：
 * - `CATEGORY_INFO` / `MOOD_INFO`：把枚举值映射成可展示的中文/颜色/emoji
 * - `formatRelativeTime` / `formatDuration`：格式化展示用字符串
 */

import { Trash2, Edit2 } from "lucide-react";
import type { Entry } from "@/types";
import { CATEGORY_INFO, MOOD_INFO } from "@/types";
import { formatRelativeTime, calculateDuration, formatDuration } from "@/lib/utils";

interface EntryCardProps {
  entry: Entry;
  onEdit?: (entry: Entry) => void;
  onDelete?: (id: string) => void;
}

export function EntryCard({ entry, onEdit, onDelete }: EntryCardProps) {
  // 将枚举值映射成 UI 展示信息（颜色/标签/emoji）
  const categoryInfo = CATEGORY_INFO[entry.category];
  const moodInfo = entry.mood ? MOOD_INFO[entry.mood] : null;

  // 只有填写了 endTime 才能计算真实时长；否则视为未知/未填
  const duration = entry.endTime
    ? calculateDuration(entry.startTime, entry.endTime)
    : null;

  return (
    <div className="card group animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* 内容 */}
          <p className="text-gray-900 leading-relaxed mb-2">{entry.content}</p>

          {/* 元信息 */}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {/* 类别标签 */}
            <span
              className={`category-tag ${categoryInfo.bgColor} ${categoryInfo.color}`}
            >
              {categoryInfo.label}
            </span>

            {/* 情绪 */}
            {moodInfo && (
              <span className="text-gray-500">
                {moodInfo.emoji} {moodInfo.label}
              </span>
            )}

            {/* 专注度 */}
            {entry.focusLevel && (
              <span className="text-gray-500">
                专注度: {entry.focusLevel}/10
              </span>
            )}

            {/* 时长 */}
            {duration !== null && duration > 0 && (
              <span className="text-gray-400">{formatDuration(duration)}</span>
            )}

            {/* 时间 */}
            <span className="text-gray-400">
              {formatRelativeTime(entry.createdAt)}
            </span>

            {/* AI 置信度 */}
            {entry.aiConfidence !== null && entry.aiConfidence < 0.7 && (
              <span className="text-yellow-600 text-xs">
                ⚠ 建议确认
              </span>
            )}
          </div>
        </div>

        {/* 操作按钮：悬浮时显示；是否渲染由回调是否存在决定 */}
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onEdit && (
            <button
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
              onClick={() => onEdit(entry)}
              title="编辑"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
          {onDelete && (
            <button
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
              onClick={() => onDelete(entry.id)}
              title="删除"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
