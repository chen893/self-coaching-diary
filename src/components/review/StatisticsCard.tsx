/**
 * 复盘统计卡片（StatisticsCard）
 *
 * 展示“当天统计汇总”，数据来自后端统计服务计算结果（前端只负责展示）。
 * 当前卡片包含 4 项：
 * - 总记录时间（totalMinutes）+ 条目数（entryCount）
 * - 学习时间（studyMinutes）+ 生产力占比（productiveRatio）
 * - 平均专注度（averageFocus）+ 高专注次数（highFocusEntries）
 * - 分心时间（distractionMinutes）+ 分心占比（distractionRatio）
 */

import type { DailyStatistics } from "@/types/review";
import { Clock, Target, Brain, Zap } from "lucide-react";

interface StatisticsCardProps {
  statistics: DailyStatistics;
}

export function StatisticsCard({ statistics }: StatisticsCardProps) {
  const { timeStats, focusStats, productiveRatio, distractionRatio } = statistics;

  // 展示用：把分钟数格式化为 “X小时Y分钟”
  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}分钟`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}小时${mins}分钟` : `${hours}小时`;
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {/* 总记录时间 */}
      <div className="card">
        <div className="flex items-center gap-2 text-gray-500 mb-2">
          <Clock className="w-4 h-4" />
          <span className="text-xs">总记录时间</span>
        </div>
        <div className="text-xl font-semibold text-gray-900">
          {formatDuration(timeStats.totalMinutes)}
        </div>
        <div className="text-xs text-gray-400 mt-1">
          {statistics.entryCount} 条记录
        </div>
      </div>

      {/* 学习时间 */}
      <div className="card">
        <div className="flex items-center gap-2 text-gray-500 mb-2">
          <Target className="w-4 h-4" />
          <span className="text-xs">学习时间</span>
        </div>
        <div className="text-xl font-semibold text-study">
          {formatDuration(timeStats.studyMinutes)}
        </div>
        <div className="text-xs text-gray-400 mt-1">
          {/* productiveRatio 为 0~1，展示为百分比 */}
          占比 {Math.round(productiveRatio * 100)}%
        </div>
      </div>

      {/* 平均专注度 */}
      <div className="card">
        <div className="flex items-center gap-2 text-gray-500 mb-2">
          <Brain className="w-4 h-4" />
          <span className="text-xs">平均专注度</span>
        </div>
        <div className="text-xl font-semibold text-primary">
          {/* averageFocus 可能为空：当天没有填写专注度 */}
          {focusStats.averageFocus
            ? `${focusStats.averageFocus.toFixed(1)}/10`
            : "--"}
        </div>
        <div className="text-xs text-gray-400 mt-1">
          {focusStats.highFocusEntries} 次高专注
        </div>
      </div>

      {/* 分心时间 */}
      <div className="card">
        <div className="flex items-center gap-2 text-gray-500 mb-2">
          <Zap className="w-4 h-4" />
          <span className="text-xs">分心时间</span>
        </div>
        <div className="text-xl font-semibold text-distraction">
          {formatDuration(timeStats.distractionMinutes)}
        </div>
        <div className="text-xs text-gray-400 mt-1">
          {/* distractionRatio 为 0~1，展示为百分比 */}
          占比 {Math.round(distractionRatio * 100)}%
        </div>
      </div>
    </div>
  );
}
