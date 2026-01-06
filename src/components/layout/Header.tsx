// 页面头部：标题、可选副标题与日期

import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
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
