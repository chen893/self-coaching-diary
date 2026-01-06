// 干扰源列表：屏蔽/取消

import { Shield, Ban, Check } from "lucide-react";

interface DistractionItem {
  id: string;
  name: string;
  source: string | null;
  frequency: number;
  isBlocked: boolean;
  lastOccurred: string;
}

interface DistractionListProps {
  items: DistractionItem[];
  onToggleBlock: (itemId: string) => void;
}

export function DistractionList({ items, onToggleBlock }: DistractionListProps) {
  if (items.length === 0) {
    return (
      <div className="text-center py-8">
        <Shield className="w-12 h-12 text-gray-200 mx-auto mb-3" />
        <p className="text-sm text-gray-400">还没有记录干扰源</p>
        <p className="text-xs text-gray-300 mt-1">
          使用教练对话时可以记录干扰源
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div
          key={item.id}
          className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
            item.isBlocked ? "bg-red-50" : "bg-gray-50"
          }`}
        >
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-medium ${
                  item.isBlocked ? "text-red-700 line-through" : "text-gray-700"
                }`}
              >
                {item.name}
              </span>
              <span className="text-xs text-gray-400">x{item.frequency}</span>
            </div>
            {item.source && (
              <p className="text-xs text-gray-400 mt-0.5">{item.source}</p>
            )}
          </div>
          <button
            className={`p-2 rounded-lg transition-colors ${
              item.isBlocked
                ? "bg-green-100 text-green-600 hover:bg-green-200"
                : "bg-red-100 text-red-600 hover:bg-red-200"
            }`}
            onClick={() => onToggleBlock(item.id)}
            title={item.isBlocked ? "取消屏蔽" : "加入黑名单"}
          >
            {item.isBlocked ? (
              <Check className="w-4 h-4" />
            ) : (
              <Ban className="w-4 h-4" />
            )}
          </button>
        </div>
      ))}
    </div>
  );
}
