/**
 * 复盘页（每日复盘）
 *
 * 核心职责：
 * - 选择日期（前一天/后一天/回到今天）
 * - 拉取该日复盘数据：统计 + 时间轴 + 高光/低谷
 * - 在用户触发时生成 AI 总结（需要已配置 AI）
 *
 * 数据来源：
 * - `useReviewStore.fetchDailyReview` → `invoke("get_daily_review")`（后端聚合统计/时间线等）
 * - `useReviewStore.generateAISummary` → `invoke("generate_review_summary")`（后端调用 AI）
 */

import { useEffect, useState, useCallback } from "react";
import { format, subDays, addDays } from "date-fns";
import { zhCN } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Calendar, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { Header } from "@/components/layout";
import {
  TimelineView,
  StatisticsCard,
  HighlightsCard,
  AISummaryCard,
} from "@/components/review";
import { useReviewStore, useAIStore } from "@/stores";

export function ReviewPage() {
  /** 当前查看的日期（默认今天） */
  const [selectedDate, setSelectedDate] = useState(new Date());

  /** Zustand：复盘数据与操作 */
  const {
    currentReview,
    isLoading,
    isGeneratingSummary,
    fetchDailyReview,
    generateAISummary,
  } = useReviewStore();

  /** AI 是否配置：决定是否允许生成 AI 总结 */
  const { isConfigured } = useAIStore();

  // 当日期变化时自动刷新该日复盘数据
  useEffect(() => {
    fetchDailyReview(selectedDate);
  }, [selectedDate, fetchDailyReview]);

  /** 切到前一天 */
  const handlePrevDay = useCallback(() => {
    setSelectedDate((d) => subDays(d, 1));
  }, []);

  /** 切到后一天（最多到明天，避免用户选到未来太多天） */
  const handleNextDay = useCallback(() => {
    const tomorrow = addDays(new Date(), 1);
    setSelectedDate((d) => {
      const next = addDays(d, 1);
      return next <= tomorrow ? next : d;
    });
  }, []);

  /** 回到今天 */
  const handleToday = useCallback(() => {
    setSelectedDate(new Date());
  }, []);

  /** 触发 AI 总结生成：结果会写入 store，并在 UI 中展示 */
  const handleGenerateSummary = useCallback(async () => {
    try {
      await generateAISummary(selectedDate);
      toast.success("AI 总结已生成");
    } catch (error) {
      toast.error("生成失败: " + String(error));
    }
  }, [selectedDate, generateAISummary]);

  /** 是否为今天：用于控制“下一天”按钮禁用与“回到今天”按钮显示 */
  const isToday =
    format(selectedDate, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
  /** UI 展示用：本地化日期字符串 */
  const dateStr = format(selectedDate, "yyyy年M月d日 EEEE", { locale: zhCN });

  return (
    <div className="h-full flex flex-col">
      <Header title="每日复盘" subtitle="回顾今天的时间分配" />

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-4xl mx-auto">
          {/* 日期选择器：前一天 / 后一天 / 回到今天 */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <button
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                onClick={handlePrevDay}
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
                <Calendar className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">
                  {dateStr}
                </span>
              </div>
              <button
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                onClick={handleNextDay}
                disabled={isToday}
              >
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            {!isToday && (
              <button
                className="btn-secondary text-sm"
                onClick={handleToday}
              >
                回到今天
              </button>
            )}
          </div>

          {isLoading ? (
            // 加载态：等待后端返回复盘数据
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : currentReview ? (
            <div className="space-y-6">
              {/* 统计卡片：时间分配、专注、情绪等 */}
              <StatisticsCard statistics={currentReview.statistics} />

              {/* 时间轴 + 高光/低谷：帮助快速回忆一天发生了什么 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 左侧：时间轴列表 */}
                <div className="card">
                  <h3 className="font-medium text-gray-900 mb-4">时间轴</h3>
                  <div className="overflow-y-auto" style={{ maxHeight: 400 }}>
                    <TimelineView entries={currentReview.timeline} />
                  </div>
                </div>

                {/* 右侧：高光/低谷卡片 */}
                <div className="space-y-4">
                  <HighlightsCard
                    highlights={currentReview.highlights}
                    lowPoints={currentReview.lowPoints}
                  />
                </div>
              </div>

              {/* AI 总结：只有在配置了 AI 且当天有记录时才能生成 */}
              <AISummaryCard
                summary={currentReview.aiSummary}
                isGenerating={isGeneratingSummary}
                isConfigured={isConfigured}
                hasEntries={currentReview.timeline.length > 0}
                onGenerate={handleGenerateSummary}
              />
            </div>
          ) : (
            // 异常态：后端返回空/错误时的兜底展示
            <div className="text-center py-12">
              <p className="text-gray-400">无法加载复盘数据</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
