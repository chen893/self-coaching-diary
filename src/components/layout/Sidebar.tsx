// 侧边导航：模块入口与版本展示

import { NavLink } from "react-router-dom";
import {
  PenLine,
  Calendar,
  Target,
  Settings,
  BarChart3,
} from "lucide-react";

const navItems = [
  { to: "/", icon: PenLine, label: "记录" },
  { to: "/review", icon: BarChart3, label: "复盘" },
  { to: "/planning", icon: Target, label: "规划" },
  { to: "/settings", icon: Settings, label: "设置" },
];

export function Sidebar() {
  return (
    <aside className="w-16 h-screen bg-gray-50 border-r border-gray-100 flex flex-col items-center py-6">
      {/* Logo */}
      <div className="mb-8">
        <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
          <Calendar className="w-5 h-5 text-white" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col gap-2">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 group relative
               ${
                 isActive
                   ? "bg-primary text-white shadow-md"
                   : "text-gray-400 hover:bg-gray-100 hover:text-gray-600"
               }`
            }
            title={label}
          >
            <Icon className="w-5 h-5" />
            {/* Tooltip */}
            <span className="absolute left-14 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
              {label}
            </span>
          </NavLink>
        ))}
      </nav>

      {/* Version */}
      <div className="text-[10px] text-gray-300 mt-4">v0.1.0</div>
    </aside>
  );
}
