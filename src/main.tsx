/**
 * 应用入口（Web 前端）
 *
 * 这里负责把 React 应用挂载到 `index.html` 里的 `#root` 节点，并初始化：
 * - 路由容器（BrowserRouter）
 * - 全局样式（index.css / Tailwind）
 * - 全局提示（react-hot-toast）
 *
 * 新手阅读建议：
 * 1) 先从 `App.tsx` 看路由与页面结构
 * 2) 再到 `src/pages/*` 看每个页面的业务
 * 3) 最后到 `src/stores/*` 看数据如何通过 Tauri 命令读写本地数据库
 */

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {/* 路由容器：决定 URL 与页面组件的映射关系 */}
    <BrowserRouter>
      {/* 主应用：内部定义 Routes/Layouts */}
      <App />
      {/* 全局 toast：任何页面/组件都可以调用 toast.success/error */}
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: "#1f2937",
            color: "#fff",
            borderRadius: "8px",
            fontSize: "14px",
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
