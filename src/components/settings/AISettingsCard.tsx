// AI 服务配置表单

import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Check, Loader2, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";

interface AIConfigResponse {
  provider: string;
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
}

interface AISettingsCardProps {
  onConfigChange?: () => void;
}

// 常用模型预设，仅用于输入提示
const OPENAI_MODEL_PRESETS = [
  { value: "gpt-4o-mini", label: "gpt-4o-mini (推荐)" },
  { value: "gpt-4o", label: "gpt-4o" },
  { value: "gpt-4-turbo", label: "gpt-4-turbo" },
  { value: "gpt-3.5-turbo", label: "gpt-3.5-turbo" },
] as const;

export function AISettingsCard({ onConfigChange }: AISettingsCardProps) {
  const [config, setConfig] = useState({
    provider: "openai",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  });
  const [apiKey, setApiKey] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);

  // 加载当前配置
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const existingConfig = await invoke<AIConfigResponse>("get_ai_config");
        setConfig({
          provider: existingConfig.provider,
          baseUrl: existingConfig.baseUrl,
          model: existingConfig.model,
        });
        setIsConfigured(existingConfig.hasApiKey);
      } catch (error) {
        console.error("加载配置失败:", error);
      }
    };
    loadConfig();
  }, []);

  const handleTest = useCallback(async () => {
    if (!apiKey && !isConfigured) {
      toast.error("请输入 API Key");
      return;
    }

    setIsTesting(true);
    try {
      // 用当前表单配置进行一次不落盘的连接测试
      const message = await invoke<string>("test_ai_connection_with_config", {
        request: {
          baseUrl: config.baseUrl,
          model: config.model,
          apiKey: apiKey || undefined,
        },
      });
      toast.success(message || "连接成功");
    } catch (error) {
      toast.error("连接失败: " + String(error));
    } finally {
      setIsTesting(false);
    }
  }, [config, apiKey, isConfigured]);

  const handleSave = useCallback(async () => {
    if (!apiKey && !isConfigured) {
      toast.error("请输入 API Key");
      return;
    }

    setIsLoading(true);
    try {
      // 保存配置后清空输入，避免 API Key 留在界面
      await invoke("save_ai_config", {
        request: {
          baseUrl: config.baseUrl,
          model: config.model,
          apiKey: apiKey || undefined,
        },
      });
      toast.success("配置已保存");
      setIsConfigured(true);
      setApiKey("");
      onConfigChange?.();
    } catch (error) {
      toast.error("保存失败: " + String(error));
    } finally {
      setIsLoading(false);
    }
  }, [config, apiKey, isConfigured, onConfigChange]);

  const handleDeleteApiKey = useCallback(async () => {
    if (!confirm("确定要删除 API Key 吗？删除后需要重新配置。")) return;

    try {
      await invoke("delete_api_key", { provider: "openai" });
      toast.success("API Key 已删除");
      setIsConfigured(false);
      setApiKey("");
      onConfigChange?.();
    } catch (error) {
      toast.error("删除失败: " + String(error));
    }
  }, [onConfigChange]);

  return (
    <div className="card">
      <h3 className="font-medium text-gray-900 mb-4">AI 服务配置</h3>

      {isConfigured && (
        <div className="flex items-center gap-2 mb-4 p-3 bg-green-50 rounded-lg">
          <Check className="w-4 h-4 text-green-600" />
          <span className="text-sm text-green-700">AI 服务已配置</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Base URL */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">API 地址</label>
          <input
            type="text"
            className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-200 focus:border-primary"
            placeholder="https://api.openai.com/v1"
            value={config.baseUrl}
            onChange={(e) => setConfig({ ...config, baseUrl: e.target.value })}
          />
          <p className="text-xs text-gray-400 mt-1">
            支持 OpenAI 兼容的 API 服务
          </p>
        </div>

        {/* Model */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">模型</label>
          <input
            type="text"
            list="openai-model-presets-settings"
            className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-200 focus:border-primary"
            placeholder="例如 gpt-4o-mini"
            value={config.model}
            onChange={(e) => setConfig({ ...config, model: e.target.value })}
          />
          <datalist id="openai-model-presets-settings">
            {OPENAI_MODEL_PRESETS.map((preset) => (
              <option
                key={preset.value}
                value={preset.value}
                label={preset.label}
              />
            ))}
          </datalist>
          <p className="text-xs text-gray-400 mt-1">
            可直接输入自定义模型名（用于 OpenAI 兼容 API）
          </p>
        </div>

        {/* API Key */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            API Key {isConfigured && "(留空保持现有)"}
          </label>
          <input
            type="password"
            className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-200 focus:border-primary"
            placeholder={isConfigured ? "••••••••" : "sk-..."}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-2 pt-2">
          <button
            className="btn-secondary text-sm flex-1 flex items-center justify-center gap-1"
            onClick={handleTest}
            disabled={isTesting}
          >
            {isTesting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            {isTesting ? "测试中..." : "测试连接"}
          </button>
          <button
            className="btn-primary text-sm flex-1 flex items-center justify-center gap-1"
            onClick={handleSave}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            {isLoading ? "保存中..." : "保存配置"}
          </button>
        </div>

        {isConfigured && (
          <button
            className="w-full text-sm text-red-500 hover:text-red-600 py-2"
            onClick={handleDeleteApiKey}
          >
            删除 API Key
          </button>
        )}
      </div>
    </div>
  );
}
