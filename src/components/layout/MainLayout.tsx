/**
 * 主布局（MainLayout）
 *
 * 作用：为所有页面提供统一“骨架”。
 * - 左侧：`Sidebar`（模块导航）
 * - 右侧：`Outlet`（路由匹配到的页面内容）
 *
 * 入口位置：`src/App.tsx` 中的 `<Route path="/" element={<MainLayout />}>`
 */

import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";

export function MainLayout() {
  return (
    <div className="flex h-screen bg-white">
      {/* 左侧导航栏：固定宽度 */}
      <Sidebar />
      {/* 右侧内容区：路由页面渲染出口 */}
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
