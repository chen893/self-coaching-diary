// 规划页：生成/保存明日目标与微步骤

import { useEffect, useState, useCallback } from "react";
import { format, addDays } from "date-fns";
import { zhCN } from "date-fns/locale";
import { Calendar, Target, Loader2, Save, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

import { Header } from "@/components/layout";
import {
  GoalInput,
  MicroStepsList,
  EnvironmentAdviceCard,
} from "@/components/planning";
import { usePlanningStore, useAIStore } from "@/stores";

export function PlanningPage() {
  const tomorrow = addDays(new Date(), 1);
  const [targetDate] = useState(tomorrow);
  const [goal, setGoal] = useState("");
  const [microSteps, setMicroSteps] = useState<string[]>([]);
  const [environmentAdvice, setEnvironmentAdvice] = useState<string[]>([]);
  const [hasGenerated, setHasGenerated] = useState(false);

  const {
    currentPlan,
    isLoading,
    isGenerating,
    fetchPlan,
    generatePlan,
    savePlan,
    markCompleted,
  } = usePlanningStore();
  const { isConfigured } = useAIStore();

  // 加载现有规划
  useEffect(() => {
    fetchPlan(targetDate);
  }, [targetDate, fetchPlan]);

  // 当加载到现有规划时，填充数据
  useEffect(() => {
    if (currentPlan) {
      setGoal(currentPlan.bigGoal);
      setMicroSteps(currentPlan.microSteps);
      setEnvironmentAdvice(currentPlan.environmentAdvice);
      setHasGenerated(true);
    }
  }, [currentPlan]);

  const handleGenerate = useCallback(
    async (inputGoal: string) => {
      try {
        setGoal(inputGoal);
        const result = await generatePlan(inputGoal);
        setMicroSteps(result.microSteps);
        setEnvironmentAdvice(result.environmentAdvice);
        setHasGenerated(true);
        toast.success("规划已生成");
      } catch (error) {
        toast.error("生成失败: " + String(error));
      }
    },
    [generatePlan]
  );

  const handleSave = useCallback(async () => {
    try {
      await savePlan({
        id: currentPlan?.id || null,
        targetDate: format(targetDate, "yyyy-MM-dd"),
        bigGoal: goal,
        microSteps,
        environmentAdvice,
        completed: false,
        createdAt: currentPlan?.createdAt || null,
      });
      toast.success("规划已保存");
    } catch (error) {
      toast.error("保存失败: " + String(error));
    }
  }, [savePlan, currentPlan, targetDate, goal, microSteps, environmentAdvice]);

  const handleMarkCompleted = useCallback(async () => {
    if (!currentPlan?.id) return;
    try {
      await markCompleted(currentPlan.id);
      toast.success("规划已完成");
    } catch (error) {
      toast.error("操作失败: " + String(error));
    }
  }, [markCompleted, currentPlan]);

  const dateStr = format(targetDate, "yyyy年M月d日 EEEE", { locale: zhCN });

  return (
    <div className="h-full flex flex-col">
      <Header title="智能规划" subtitle="规划明天的目标" />

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl mx-auto">
          {/* 目标日期 */}
          <div className="flex items-center gap-2 mb-6 px-3 py-2 bg-gray-50 rounded-lg w-fit">
            <Calendar className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">{dateStr}</span>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* 目标输入 */}
              <div className="mb-6">
                <GoalInput
                  onGenerate={handleGenerate}
                  isGenerating={isGenerating}
                  isConfigured={isConfigured}
                />
              </div>

              {/* 生成结果 */}
              {hasGenerated ? (
                <div className="space-y-6">
                  {/* 目标显示 */}
                  <div className="card bg-primary-50 border-primary-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="w-5 h-5 text-primary" />
                      <span className="text-sm font-medium text-primary-700">
                        明日目标
                      </span>
                    </div>
                    <p className="text-gray-900">{goal}</p>
                  </div>

                  {/* 微步骤 */}
                  <MicroStepsList steps={microSteps} onChange={setMicroSteps} />

                  {/* 环境建议 */}
                  <EnvironmentAdviceCard advice={environmentAdvice} />

                  {/* 操作按钮 */}
                  <div className="flex gap-3">
                    <button
                      className="btn-primary flex-1 flex items-center justify-center gap-2"
                      onClick={handleSave}
                    >
                      <Save className="w-4 h-4" />
                      保存规划
                    </button>
                    {currentPlan?.id && !currentPlan.completed && (
                      <button
                        className="btn-secondary flex items-center gap-2"
                        onClick={handleMarkCompleted}
                      >
                        <CheckCircle className="w-4 h-4" />
                        标记完成
                      </button>
                    )}
                  </div>

                  {currentPlan?.completed && (
                    <div className="text-center py-4">
                      <span className="inline-flex items-center gap-2 text-green-600 text-sm">
                        <CheckCircle className="w-4 h-4" />
                        此规划已完成
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Target className="w-8 h-8 text-gray-300" />
                  </div>
                  <h3 className="text-gray-500 font-medium mb-1">
                    设定你的目标
                  </h3>
                  <p className="text-sm text-gray-400">
                    AI 会帮你拆解成可执行的微小步骤
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
