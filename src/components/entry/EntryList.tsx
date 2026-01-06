// 记录列表：加载态、空态与条目渲染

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
