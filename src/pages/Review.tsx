// 复盘页：日期切换、统计、时间轴与 AI 总结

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
  const [selectedDate, setSelectedDate] = useState(new Date());
  const {
    currentReview,
    isLoading,
    isGeneratingSummary,
    fetchDailyReview,
    generateAISummary,
  } = useReviewStore();
  const { isConfigured } = useAIStore();

  // 加载复盘数据
  useEffect(() => {
    fetchDailyReview(selectedDate);
  }, [selectedDate, fetchDailyReview]);

  const handlePrevDay = useCallback(() => {
    setSelectedDate((d) => subDays(d, 1));
  }, []);

  const handleNextDay = useCallback(() => {
    const tomorrow = addDays(new Date(), 1);
    setSelectedDate((d) => {
      const next = addDays(d, 1);
      return next <= tomorrow ? next : d;
    });
  }, []);

  const handleToday = useCallback(() => {
    setSelectedDate(new Date());
  }, []);

  const handleGenerateSummary = useCallback(async () => {
    try {
      await generateAISummary(selectedDate);
      toast.success("AI 总结已生成");
    } catch (error) {
      toast.error("生成失败: " + String(error));
    }
  }, [selectedDate, generateAISummary]);

  const isToday =
    format(selectedDate, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
  const dateStr = format(selectedDate, "yyyy年M月d日 EEEE", { locale: zhCN });

  return (
    <div className="h-full flex flex-col">
      <Header title="每日复盘" subtitle="回顾今天的时间分配" />

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-4xl mx-auto">
          {/* 日期选择器 */}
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
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : currentReview ? (
            <div className="space-y-6">
              {/* 统计卡片 */}
              <StatisticsCard statistics={currentReview.statistics} />

              {/* 时间轴和高光 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 时间轴 */}
                <div className="card">
                  <h3 className="font-medium text-gray-900 mb-4">时间轴</h3>
                  <div className="overflow-y-auto" style={{ maxHeight: 400 }}>
                    <TimelineView entries={currentReview.timeline} />
                  </div>
                </div>

                {/* 高光和低谷 */}
                <div className="space-y-4">
                  <HighlightsCard
                    highlights={currentReview.highlights}
                    lowPoints={currentReview.lowPoints}
                  />
                </div>
              </div>

              {/* AI 总结 */}
              <AISummaryCard
                summary={currentReview.aiSummary}
                isGenerating={isGeneratingSummary}
                isConfigured={isConfigured}
                hasEntries={currentReview.timeline.length > 0}
                onGenerate={handleGenerateSummary}
              />
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-400">无法加载复盘数据</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
