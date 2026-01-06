// 首次启动的 AI 配置向导

import { useState } from "react";
import { X, Key, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { useAIStore } from "@/stores";
import toast from "react-hot-toast";

interface SetupWizardProps {
  onClose: () => void;
  onComplete?: () => void;
}

export function SetupWizard({ onClose, onComplete }: SetupWizardProps) {
  const [step] = useState(1);
  const [baseUrl, setBaseUrl] = useState("https://api.openai.com/v1");
  const [model, setModel] = useState("gpt-4o-mini");
  const [apiKey, setApiKey] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<"success" | "error" | null>(null);

  const { saveConfig, testConnection } = useAIStore();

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
