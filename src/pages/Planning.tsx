/**
 * 规划页（智能规划）
 *
 * 核心职责：
 * - 以“明天”为目标日期，让用户输入一个大目标（big goal）
 * - 调用后端 AI 生成：可执行微步骤（micro steps）+ 环境建议（environment advice）
 * - 将规划保存到本地数据库，并支持“标记完成”
 *
 * 关键数据流：
 * - 生成：`generatePlan(goal)` → `invoke("generate_plan")`（Rust 调 AI）
 * - 保存：`savePlan(plan)` → `invoke("save_plan_data")`（Rust 写入 plans 表）
 */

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
  // 目标日期：MVP 设计为“明天”，减少用户选择成本
  const tomorrow = addDays(new Date(), 1);
  const [targetDate] = useState(tomorrow);

  // 页面编辑态：用户输入 + AI 生成结果（保存前都在内存里）
  const [goal, setGoal] = useState("");
  const [microSteps, setMicroSteps] = useState<string[]>([]);
  const [environmentAdvice, setEnvironmentAdvice] = useState<string[]>([]);
  const [hasGenerated, setHasGenerated] = useState(false);

  // 规划 store：负责调用后端命令、缓存 currentPlan、管理加载/生成状态
  const {
    currentPlan,
    isLoading,
    isGenerating,
    fetchPlan,
    generatePlan,
    savePlan,
    markCompleted,
  } = usePlanningStore();
  // AI 是否配置：未配置时禁止“生成”（但仍可手动编辑并保存）
  const { isConfigured } = useAIStore();

  // 首次进入页面：加载目标日期的现有规划（如果之前保存过）
  useEffect(() => {
    fetchPlan(targetDate);
  }, [targetDate, fetchPlan]);

  // 如果后端存在规划：回填到 UI（允许继续编辑并再次保存）
  useEffect(() => {
    if (currentPlan) {
      setGoal(currentPlan.bigGoal);
      setMicroSteps(currentPlan.microSteps);
      setEnvironmentAdvice(currentPlan.environmentAdvice);
      setHasGenerated(true);
    }
  }, [currentPlan]);

  // 生成：把用户输入的目标交给 AI，拿到结果后写入本地 state（仍需用户点“保存”落库）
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

  // 保存：将当前 UI state 组合成 PlanData，交由后端写入本地数据库（新增/更新）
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

  // 标记完成：让后端把该 plan 的 completed 置为 true（并记录完成时间）
  const handleMarkCompleted = useCallback(async () => {
    if (!currentPlan?.id) return;
    try {
      await markCompleted(currentPlan.id);
      toast.success("规划已完成");
    } catch (error) {
      toast.error("操作失败: " + String(error));
    }
  }, [markCompleted, currentPlan]);

  // UI 展示用：目标日期文本（明天）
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
            // 加载态：等待后端返回现有规划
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
                    {/* 保存：无论是否由 AI 生成，都可以保存到本地 */}
                    <button
                      className="btn-primary flex-1 flex items-center justify-center gap-2"
                      onClick={handleSave}
                    >
                      <Save className="w-4 h-4" />
                      保存规划
                    </button>
                    {/* 标记完成：仅对“已保存且未完成”的规划显示 */}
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

                  {/* 完成态提示：只读展示 */}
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
                // 空状态：还未生成/回填规划时的引导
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
