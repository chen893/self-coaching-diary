// AI 解析结果确认与修正

import { useState } from "react";
import { CheckCircle, AlertTriangle, Edit2 } from "lucide-react";
import type { ParsedEntry, Category, Mood } from "@/types";
import { CATEGORY_INFO, MOOD_INFO } from "@/types";

interface AIParseResultProps {
  result: ParsedEntry;
  onConfirm: (result: ParsedEntry) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const categories: Category[] = [
  "STUDY",
  "REST",
  "CHORE",
  "FUN",
  "DISTRACTION",
  "UNCATEGORIZED",
];

const moods: Mood[] = [
  "ENERGETIC",
  "NEUTRAL",
  "TIRED",
  "ANXIOUS",
  "FRUSTRATED",
];

export function AIParseResult({
  result,
  onConfirm,
  onCancel,
  isSubmitting,
}: AIParseResultProps) {
  const [editedResult, setEditedResult] = useState<ParsedEntry>(result);
  const [isEditing, setIsEditing] = useState(false);

  const confidenceLevel =
    result.confidence >= 0.7
      ? "high"
      : result.confidence >= 0.4
      ? "medium"
      : "low";

  const handleConfirm = () => {
    onConfirm(editedResult);
  };

  const categoryInfo = CATEGORY_INFO[editedResult.category as Category];
  const moodInfo = editedResult.mood ? MOOD_INFO[editedResult.mood as Mood] : null;

  return (
    <div className="card mt-4 animate-slide-up border-2 border-primary-100">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {confidenceLevel === "high" ? (
            <CheckCircle className="w-5 h-5 text-green-500" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-yellow-500" />
          )}
          <span className="text-sm font-medium text-gray-700">
            AI 解析结果
          </span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              confidenceLevel === "high"
                ? "bg-green-100 text-green-700"
                : confidenceLevel === "medium"
                ? "bg-yellow-100 text-yellow-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            置信度: {Math.round(result.confidence * 100)}%
          </span>
        </div>
        <button
          className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
          onClick={() => setIsEditing(!isEditing)}
        >
          <Edit2 className="w-4 h-4" />
          {isEditing ? "收起" : "修改"}
        </button>
      </div>

      {/* 预览 */}
      {!isEditing && (
        <div className="space-y-2 mb-4">
          <div className="flex flex-wrap gap-2 text-sm">
            <span className={`category-tag ${categoryInfo.bgColor} ${categoryInfo.color}`}>
              {categoryInfo.label}
            </span>
            {moodInfo && (
              <span className="text-gray-500">
                {moodInfo.emoji} {moodInfo.label}
              </span>
            )}
            {editedResult.focusLevel && (
              <span className="text-gray-500">
                专注度: {editedResult.focusLevel}/10
              </span>
            )}
          </div>
          <div className="text-sm text-gray-500">
            时间: {editedResult.startTime} - {editedResult.endTime}
          </div>
        </div>
      )}

      {/* 编辑模式 */}
      {isEditing && (
        <div className="space-y-4 mb-4">
          {/* 类别 */}
          <div>
            <label className="block text-sm text-gray-600 mb-2">类别</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const info = CATEGORY_INFO[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`category-tag transition-all ${
                      editedResult.category === cat
                        ? `${info.bgColor} ${info.color} ring-2 ring-offset-1 ring-primary-200`
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                    onClick={() =>
                      setEditedResult({ ...editedResult, category: cat })
                    }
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
            <div className="flex flex-wrap gap-2">
              {moods.map((m) => {
                const info = MOOD_INFO[m];
                return (
                  <button
                    key={m}
                    type="button"
                    className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                      editedResult.mood === m
                        ? "bg-primary-100 text-primary-700 ring-2 ring-offset-1 ring-primary-200"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                    onClick={() =>
                      setEditedResult({
                        ...editedResult,
                        mood: editedResult.mood === m ? null : m,
                      })
                    }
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
              专注度: {editedResult.focusLevel ?? "未设置"}
            </label>
            <input
              type="range"
              min={1}
              max={10}
              value={editedResult.focusLevel ?? 5}
              onChange={(e) =>
                setEditedResult({
                  ...editedResult,
                  focusLevel: Number(e.target.value),
                })
              }
              className="w-full accent-primary"
            />
          </div>
        </div>
      )}

      {/* 按钮 */}
      <div className="flex justify-end gap-3">
        <button
          className="btn-secondary text-sm"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          取消
        </button>
        <button
          className="btn-primary text-sm"
          onClick={handleConfirm}
          disabled={isSubmitting}
        >
          {isSubmitting ? "保存中..." : "确认保存"}
        </button>
      </div>
    </div>
  );
}
