/**
 * 记录列表（EntryList）
 *
 * 职责非常单一：根据状态渲染 3 种 UI：
 * - 加载态：展示 skeleton
 * - 空态：引导用户新增第一条记录
 * - 有数据：逐条渲染 `EntryCard`
 *
 * 说明：数据来源由父组件决定（通常是 `src/pages/Home.tsx` + `useEntryStore`）。
 */

import { PenLine } from "lucide-react";
import type { Entry } from "@/types";
import { EntryCard } from "./EntryCard";

interface EntryListProps {
  entries: Entry[];
  isLoading?: boolean;
  onEdit?: (entry: Entry) => void;
  onDelete?: (id: string) => void;
}

export function EntryList({
  entries,
  isLoading,
  onEdit,
  onDelete,
}: EntryListProps) {
  if (isLoading) {
    // 加载态：用简单骨架屏占位，避免页面跳动
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-3 bg-gray-100 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    // 空态：当天没有记录
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <PenLine className="w-8 h-8 text-gray-300" />
        </div>
        <h3 className="text-gray-500 font-medium mb-1">今天还没有记录</h3>
        <p className="text-sm text-gray-400">开始记录你的第一条日志吧</p>
      </div>
    );
  }

  // 正常态：逐条渲染卡片，并把编辑/删除回调透传下去
  return (
    <div className="space-y-4">
      {entries.map((entry) => (
        <EntryCard
          key={entry.id}
          entry={entry}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
