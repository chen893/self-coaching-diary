/**
 * 首次启动配置向导（SetupWizard）
 *
 * 作用：在用户第一次使用时引导配置 AI 服务（当前默认 OpenAI 兼容 API）。
 * - baseUrl：OpenAI API 地址（也支持第三方兼容地址）
 * - model：模型名（字符串）
 * - apiKey：API Key（前端提交给后端，后端写入系统 Keyring）
 *
 * 设计取舍：
 * - 这个向导只负责“引导 + 调用命令”，不直接做网络请求；
 * - 真正的连通性测试由后端 `test_ai_connection` 完成（更贴近实际运行环境）。
 */

import { useState } from "react";
import { X, Key, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { useAIStore } from "@/stores";
import toast from "react-hot-toast";

interface SetupWizardProps {
  onClose: () => void;
  onComplete?: () => void;
}

export function SetupWizard({ onClose, onComplete }: SetupWizardProps) {
  // step：目前只实现了第 1 步（可扩展为多步骤向导）
  const [step] = useState(1);
  // OpenAI 兼容 API 默认地址
  const [baseUrl, setBaseUrl] = useState("https://api.openai.com/v1");
  // 默认模型：PRD 中推荐的性价比选项
  const [model, setModel] = useState("gpt-4o-mini");
  // 用户输入的 API Key（不会写入前端本地存储）
  const [apiKey, setApiKey] = useState("");
  // 测试连接的加载态
  const [isTesting, setIsTesting] = useState(false);
  // 测试结果：用于展示绿色/红色提示条
  const [testResult, setTestResult] = useState<"success" | "error" | null>(null);

  // AI store：封装了保存配置与测试连接的 Tauri 命令
  const { saveConfig, testConnection } = useAIStore();

  // 测试连接：
  // 1) 先保存配置与 key（后端持久化）
  // 2) 调用后端测试命令（后端会发起一次真实 AI 请求）
  const handleTest = async () => {
    if (!apiKey.trim()) {
      toast.error("请输入 API Key");
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    try {
      // 先保存配置
      await saveConfig(baseUrl, model, apiKey);
      // 测试连接
      await testConnection();
      setTestResult("success");
      toast.success("连接成功！");
    } catch (error) {
      setTestResult("error");
      toast.error("连接失败: " + String(error));
    } finally {
      setIsTesting(false);
    }
  };

  // 完成配置：保存后关闭向导，并通知父组件刷新配置状态
  const handleComplete = async () => {
    if (!apiKey.trim()) {
      toast.error("请输入 API Key");
      return;
    }

    try {
      await saveConfig(baseUrl, model, apiKey);
      toast.success("配置已保存");
      onComplete?.();
      onClose();
    } catch (error) {
      toast.error("保存失败: " + String(error));
    }
  };

  // 暂时跳过：允许用户先使用“手动记录”功能，稍后再到设置页配置
  const handleSkip = () => {
    toast("已跳过 AI 配置，你可以稍后在设置中配置", { icon: "ℹ️" });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full animate-slide-up">
        {/* 头部 */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">欢迎使用 Mirror</h2>
            <p className="text-sm text-gray-500 mt-1">配置 AI 服务以启用智能解析功能</p>
          </div>
          <button
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 内容 */}
        <div className="p-6">
          {step === 1 && (
            <div className="space-y-4">
              {/* 服务简介：当前仅支持 OpenAI（兼容） */}
              <div className="flex items-center gap-3 p-4 bg-primary-50 rounded-lg">
                <Key className="w-8 h-8 text-primary" />
                <div>
                  <h3 className="font-medium text-gray-900">OpenAI API</h3>
                  <p className="text-sm text-gray-500">使用 OpenAI 的 GPT 模型解析日志</p>
                </div>
              </div>

              {/* API 地址 */}
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  API 地址
                  <span className="text-gray-400 ml-1">(支持自定义)</span>
                </label>
                <input
                  type="text"
                  className="input"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                />
              </div>

              {/* 模型选择 */}
              <div>
                <label className="block text-sm text-gray-600 mb-1">模型</label>
                <input
                  type="text"
                  list="openai-model-presets-setup"
                  className="input"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="例如 gpt-4o-mini"
                />
                <datalist id="openai-model-presets-setup">
                  <option value="gpt-4o-mini" label="gpt-4o-mini (推荐，性价比高)" />
                  <option value="gpt-4o" label="gpt-4o (更强大)" />
                  <option value="gpt-3.5-turbo" label="gpt-3.5-turbo (经济型)" />
                </datalist>
                <p className="text-xs text-gray-400 mt-1">
                  可直接输入自定义模型名（用于 OpenAI 兼容 API）
                </p>
              </div>

              {/* API Key */}
              <div>
                <label className="block text-sm text-gray-600 mb-1">API Key</label>
                <input
                  type="password"
                  className="input"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                />
                <p className="text-xs text-gray-400 mt-1">
                  API Key 将安全存储在系统密钥管理器中
                </p>
              </div>

              {/* 测试结果 */}
              {testResult && (
                <div
                  className={`flex items-center gap-2 p-3 rounded-lg ${
                    testResult === "success"
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {testResult === "success" ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <AlertCircle className="w-5 h-5" />
                  )}
                  <span className="text-sm">
                    {testResult === "success" ? "连接测试成功" : "连接测试失败"}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="flex items-center justify-between p-6 border-t border-gray-100">
          <button
            className="text-sm text-gray-500 hover:text-gray-700"
            onClick={handleSkip}
          >
            暂时跳过
          </button>
          <div className="flex gap-3">
            {/* 测试连接：不会关闭弹窗，用于验证 key/baseUrl/model 是否可用 */}
            <button
              className="btn-secondary text-sm"
              onClick={handleTest}
              disabled={isTesting || !apiKey.trim()}
            >
              {isTesting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  测试中...
                </>
              ) : (
                "测试连接"
              )}
            </button>
            {/* 完成配置：保存并关闭 */}
            <button
              className="btn-primary text-sm"
              onClick={handleComplete}
              disabled={!apiKey.trim()}
            >
              完成配置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
