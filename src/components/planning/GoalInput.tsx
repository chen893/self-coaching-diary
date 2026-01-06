// 目标输入：触发 AI 拆解

import { useState } from "react";
import { Target, Sparkles, Loader2 } from "lucide-react";

interface GoalInputProps {
  onGenerate: (goal: string) => void;
  isGenerating: boolean;
  isConfigured: boolean;
}

export function GoalInput({ onGenerate, isGenerating, isConfigured }: GoalInputProps) {
  const [goal, setGoal] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (goal.trim() && !isGenerating) {
      onGenerate(goal.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 bg-primary-50 rounded-full flex items-center justify-center flex-shrink-0">
          <Target className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            明天想完成什么？
          </label>
          <textarea
            className="w-full resize-none border rounded-lg p-3 focus:ring-2 focus:ring-primary-200 focus:border-primary text-gray-900 placeholder-gray-400"
            placeholder="例如：完成项目报告的第一章、学习 React Hooks..."
            rows={3}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            disabled={isGenerating}
          />
          <div className="flex items-center justify-between mt-3">
            <p className="text-xs text-gray-400">
              AI 会将目标拆解为可执行的小步骤
            </p>
            <button
              type="submit"
              className="btn-primary text-sm flex items-center gap-1"
              disabled={!goal.trim() || isGenerating || !isConfigured}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  生成中...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  AI 拆解
                </>
              )}
            </button>
          </div>
          {!isConfigured && (
            <p className="text-xs text-orange-500 mt-2">
              请先配置 AI 服务后使用此功能
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
