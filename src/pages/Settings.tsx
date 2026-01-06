// 设置页：AI 配置、干扰源管理、导出与关于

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
  const { checkConfiguration } = useAIStore();

  const handleConfigChange = useCallback(() => {
    checkConfiguration();
  }, [checkConfiguration]);

  return (
    <div className="h-full flex flex-col">
      <Header title="设置" />

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* AI 服务配置 */}
          <AISettingsCard onConfigChange={handleConfigChange} />

          {/* 干扰源管理 */}
          <DistractionSettingsCard />

          {/* 数据导出 */}
          <ExportCard />

          {/* 关于 */}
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
