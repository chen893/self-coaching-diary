/**
 * 设置页
 *
 * 这个页面主要负责“全局/账户级设置”入口，包括：
 * - AI 配置（baseUrl / model / API Key）
 * - 干扰源管理（黑名单/统计等）
 * - 数据导出（JSON / Markdown）
 *
 * 注意：真正的配置保存与 Key 存储发生在后端（Tauri/Rust），前端只负责调用命令。
 */

import { useCallback } from "react";
import { Header } from "@/components/layout";
import {
  AISettingsCard,
  ExportCard,
  DistractionSettingsCard,
} from "@/components/settings";
import { useAIStore } from "@/stores";
import { Info } from "lucide-react";

export function SettingsPage() {
  /** 变更配置后刷新“是否已配置”状态（用于其它页面显示/隐藏 AI 引导） */
  const { checkConfiguration } = useAIStore();

  /** 子组件配置更新回调：重新检查 AI 配置 */
  const handleConfigChange = useCallback(() => {
    checkConfiguration();
  }, [checkConfiguration]);

  return (
    <div className="h-full flex flex-col">
      <Header title="设置" />

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* AI 服务配置：保存 baseUrl/model，并将 API Key 写入系统 Keyring */}
          <AISettingsCard onConfigChange={handleConfigChange} />

          {/* 干扰源管理：查看/切换黑名单状态 */}
          <DistractionSettingsCard />

          {/* 数据导出：从后端导出指定日期范围的记录 */}
          <ExportCard />

          {/* 关于：产品概念与版本信息 */}
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-5 h-5 text-primary" />
              <h3 className="font-medium text-gray-900">关于 Mirror</h3>
            </div>
            <div className="text-sm text-gray-600 space-y-2">
              <p>
                Mirror（镜子）是一个智能反馈闭环工具，帮助你通过
                <span className="font-medium"> 记录 → 检查 → 优化 </span>
                的流程建立自我掌控感。
              </p>
              <p className="text-gray-400">版本 1.0.0</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
