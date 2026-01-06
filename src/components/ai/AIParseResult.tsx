/**
 * AI 解析结果确认与修正（AIParseResult）
 *
 * 这个组件对应“AI 解析 → 用户确认/修正 → 保存”的中间步骤：
 * - 默认展示 AI 给出的结构化结果 + 置信度
 * - 用户可以展开编辑：修改类别/情绪/专注度
 * - 点击“确认保存”后，把编辑后的结果交回父组件（由父组件落库）
 *
 * 注意：这里不会直接调用后端保存；保存动作在 `EntryInput` 里完成。
 */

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

/** 类别候选：用于渲染按钮列表 */
const categories: Category[] = [
  "STUDY",
  "REST",
  "CHORE",
  "FUN",
  "DISTRACTION",
  "UNCATEGORIZED",
];

/** 情绪候选：用于渲染按钮列表 */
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
  // 可编辑副本：用户在 UI 上修改的就是这份数据
  const [editedResult, setEditedResult] = useState<ParsedEntry>(result);
  // 是否展开编辑区
  const [isEditing, setIsEditing] = useState(false);

  // 置信度分档：用于决定图标/颜色（高/中/低）
  const confidenceLevel =
    result.confidence >= 0.7
      ? "high"
      : result.confidence >= 0.4
      ? "medium"
      : "low";

  const handleConfirm = () => {
    onConfirm(editedResult);
  };

  // 根据类别/情绪映射成可展示的标签样式
  const categoryInfo = CATEGORY_INFO[editedResult.category as Category];
  const moodInfo = editedResult.mood ? MOOD_INFO[editedResult.mood as Mood] : null;

  return (
    <div className="card mt-4 animate-slide-up border-2 border-primary-100">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {/* 置信度高：绿色勾；否则黄色提示 */}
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
        {/* 切换编辑区：允许用户修改 AI 结果 */}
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
            {/* 类别标签 */}
            <span className={`category-tag ${categoryInfo.bgColor} ${categoryInfo.color}`}>
              {categoryInfo.label}
            </span>
            {/* 情绪标签（可选） */}
            {moodInfo && (
              <span className="text-gray-500">
                {moodInfo.emoji} {moodInfo.label}
              </span>
            )}
            {/* 专注度（可选） */}
            {editedResult.focusLevel && (
              <span className="text-gray-500">
                专注度: {editedResult.focusLevel}/10
              </span>
            )}
          </div>
          {/* 时间范围：由 AI 推断/生成 */}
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
            {/* 类别选择：点击切换 */}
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
            {/* 情绪选择：点击同一项可取消（置为 null） */}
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
            {/* range 滑块：1~10 */}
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
        {/* 取消：不保存，回到输入状态 */}
        <button
          className="btn-secondary text-sm"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          取消
        </button>
        {/* 确认保存：把 editedResult 交给父组件落库 */}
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
