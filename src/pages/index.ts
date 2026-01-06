/**
 * 页面组件统一导出（barrel）
 *
 * 作用：让上层（例如 `src/App.tsx`）可以用 `@/pages` 一次性导入页面组件，
 * 避免大量相对路径与零散 import。
 */

export { HomePage } from "./Home";
export { ReviewPage } from "./Review";
export { PlanningPage } from "./Planning";
export { SettingsPage } from "./Settings";
