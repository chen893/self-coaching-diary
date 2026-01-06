// 微步骤清单：完成标记与编辑

import { useState } from "react";
import { Check, Circle, Trash2, Plus, GripVertical } from "lucide-react";

interface MicroStepsListProps {
  steps: string[];
  onChange: (steps: string[]) => void;
  editable?: boolean;
}

export function MicroStepsList({
  steps,
  onChange,
  editable = true,
}: MicroStepsListProps) {
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [newStep, setNewStep] = useState("");

  const toggleStep = (index: number) => {
    const newCompleted = new Set(completedSteps);
    if (newCompleted.has(index)) {
      newCompleted.delete(index);
    } else {
      newCompleted.add(index);
    }
    setCompletedSteps(newCompleted);
  };

  const removeStep = (index: number) => {
    const newSteps = steps.filter((_, i) => i !== index);
    onChange(newSteps);
    // 更新已完成状态
    const newCompleted = new Set<number>();
    completedSteps.forEach((i) => {
      if (i < index) newCompleted.add(i);
      else if (i > index) newCompleted.add(i - 1);
    });
    setCompletedSteps(newCompleted);
  };

  const addStep = () => {
    if (newStep.trim()) {
      onChange([...steps, newStep.trim()]);
      setNewStep("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addStep();
    }
  };

  const completedCount = completedSteps.size;
  const progress = steps.length > 0 ? (completedCount / steps.length) * 100 : 0;

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-medium text-gray-900">微步骤清单</h3>
        <span className="text-sm text-gray-500">
          {completedCount}/{steps.length} 完成
        </span>
      </div>

      {/* 进度条 */}
      <div className="h-2 bg-gray-100 rounded-full mb-4 overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* 步骤列表 */}
      <div className="space-y-2">
        {steps.map((step, index) => (
          <div
            key={index}
            className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
              completedSteps.has(index)
                ? "bg-green-50"
                : "bg-gray-50 hover:bg-gray-100"
            }`}
          >
            {editable && (
              <GripVertical className="w-4 h-4 text-gray-300 cursor-grab flex-shrink-0" />
            )}
            <button
              type="button"
              className="flex-shrink-0"
              onClick={() => toggleStep(index)}
            >
              {completedSteps.has(index) ? (
                <Check className="w-5 h-5 text-green-500" />
              ) : (
                <Circle className="w-5 h-5 text-gray-300" />
              )}
            </button>
            <span
              className={`flex-1 text-sm ${
                completedSteps.has(index)
                  ? "text-gray-400 line-through"
                  : "text-gray-700"
              }`}
            >
              {step}
            </span>
            {editable && (
              <button
                type="button"
                className="text-gray-300 hover:text-red-500 transition-colors"
                onClick={() => removeStep(index)}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}

        {steps.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-4">
            还没有步骤，使用 AI 拆解或手动添加
          </p>
        )}
      </div>

      {/* 添加新步骤 */}
      {editable && (
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
          <input
            type="text"
            className="flex-1 text-sm border rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-200 focus:border-primary"
            placeholder="添加新步骤..."
            value={newStep}
            onChange={(e) => setNewStep(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            className="btn-secondary text-sm flex items-center gap-1"
            onClick={addStep}
            disabled={!newStep.trim()}
          >
            <Plus className="w-4 h-4" />
            添加
          </button>
        </div>
      )}
    </div>
  );
}
