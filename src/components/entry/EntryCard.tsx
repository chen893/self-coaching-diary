// 记录卡片：内容、标签与操作按钮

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
  const categoryInfo = CATEGORY_INFO[entry.category];
  const moodInfo = entry.mood ? MOOD_INFO[entry.mood] : null;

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

        {/* 操作按钮 */}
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
