/**
 * 路由入口
 *
 * 这里定义了“页面级路由”，并用 `MainLayout` 作为统一外壳（侧边栏 + 内容区域）。
 *
 * 路由结构：
 * - `/`：记录页（HomePage）
 * - `/review`：每日复盘（ReviewPage）
 * - `/planning`：明日规划（PlanningPage）
 * - `/settings`：设置（SettingsPage）
 *
 * 提示：页面组件都在 `src/pages/*`，页面内部再组合 `src/components/*`。
 */

import { Routes, Route } from "react-router-dom";
import { MainLayout } from "@/components/layout";
import { HomePage, ReviewPage, PlanningPage, SettingsPage } from "@/pages";

function App() {
  return (
    <Routes>
      {/* 统一布局：侧边栏 + 内容出口（Outlet） */}
      <Route path="/" element={<MainLayout />}>
        {/* index 等价于 path="/" */}
        <Route index element={<HomePage />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="planning" element={<PlanningPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}

export default App;
