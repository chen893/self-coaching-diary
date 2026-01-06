// 时间轴视图：按时间段定位记录

import { useMemo } from "react";
import type { TimelineEntry } from "@/types/review";
import { CATEGORY_INFO, type Category } from "@/types/entry";

interface TimelineViewProps {
  entries: TimelineEntry[];
  onEntryClick?: (entry: TimelineEntry) => void;
}

// 每小时的高度（像素）
const HOUR_HEIGHT = 60;

// 时间轴范围：6:00 - 24:00
const START_HOUR = 6;
const END_HOUR = 24;
const TOTAL_HOURS = END_HOUR - START_HOUR;

export function TimelineView({ entries, onEntryClick }: TimelineViewProps) {
  // 过滤和定位条目
  const positionedEntries = useMemo(() => {
    return entries
      .filter((entry) => {
        // 过滤掉时间范围之外的条目
        const startHour = Math.floor(entry.startMinutes / 60);
        return startHour >= START_HOUR || entry.endMinutes / 60 > START_HOUR;
      })
      .map((entry) => {
        // 计算位置（相对于起始时间）
        const adjustedStartMinutes = Math.max(
          entry.startMinutes - START_HOUR * 60,
          0
        );
        const adjustedEndMinutes = Math.min(
          entry.endMinutes - START_HOUR * 60,
          TOTAL_HOURS * 60
        );

        const top = (adjustedStartMinutes / 60) * HOUR_HEIGHT;
        const height = Math.max(
          ((adjustedEndMinutes - adjustedStartMinutes) / 60) * HOUR_HEIGHT,
          20 // 最小高度
        );

        return { entry, top, height };
      });
  }, [entries]);

  return (
    <div className="relative flex">
      {/* 时间刻度 */}
      <div className="w-12 flex-shrink-0">
        {Array.from({ length: TOTAL_HOURS + 1 }).map((_, i) => (
          <div
            key={i}
            className="absolute text-xs text-gray-400 -translate-y-1/2"
            style={{ top: i * HOUR_HEIGHT }}
          >
            {String(START_HOUR + i).padStart(2, "0")}:00
          </div>
        ))}
      </div>

      {/* 时间轴主体 */}
      <div
        className="flex-1 relative border-l border-gray-200"
        style={{ height: TOTAL_HOURS * HOUR_HEIGHT }}
      >
        {/* 小时分割线 */}
        {Array.from({ length: TOTAL_HOURS }).map((_, i) => (
          <div
            key={i}
            className="absolute w-full border-t border-gray-100"
            style={{ top: (i + 1) * HOUR_HEIGHT }}
          />
        ))}

        {/* 条目块 */}
        {positionedEntries.map(({ entry, top, height }) => {
          const categoryInfo =
            CATEGORY_INFO[entry.category as Category] || CATEGORY_INFO.UNCATEGORIZED;
          return (
            <div
              key={entry.id}
              className={`absolute left-2 right-2 rounded-lg px-2 py-1 cursor-pointer transition-all hover:shadow-md overflow-hidden ${categoryInfo.bgColor}`}
              style={{ top, height }}
              onClick={() => onEntryClick?.(entry)}
            >
              <div className={`text-xs font-medium truncate ${categoryInfo.color}`}>
                {entry.startTime}
                {entry.endTime && ` - ${entry.endTime}`}
              </div>
              <div className="text-xs text-gray-700 truncate mt-0.5">
                {entry.content}
              </div>
              {height > 40 && entry.focusLevel && (
                <div className="text-xs text-gray-500 mt-1">
                  专注度: {entry.focusLevel}/10
                </div>
              )}
            </div>
          );
        })}

        {/* 空状态 */}
        {positionedEntries.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
            今天还没有记录
          </div>
        )}
      </div>
    </div>
  );
}
