// 应用路由定义：以 MainLayout 作为页面骨架

import { Routes, Route } from "react-router-dom";
import { MainLayout } from "@/components/layout";
import { HomePage, ReviewPage, PlanningPage, SettingsPage } from "@/pages";

function App() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="planning" element={<PlanningPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}

export default App;
