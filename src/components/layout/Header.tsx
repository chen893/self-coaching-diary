/**
 * 页面头部（Header）
 *
 * 作用：为每个页面提供一致的标题区，展示：
 * - 主标题（title）
 * - 副标题（subtitle，可选）
 * - 当前日期（右侧）
 *
 * 备注：这里的日期是“今天”，不跟随页面内部的日期选择（如复盘页）。
 */

import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  // 右上角展示：当前系统日期（本地化）
  const today = format(new Date(), "yyyy年M月d日 EEEE", { locale: zhCN });

  return (
    <header className="h-16 border-b border-gray-100 flex items-center justify-between px-6">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      </div>
      <div className="text-sm text-gray-500">{today}</div>
    </header>
  );
}
