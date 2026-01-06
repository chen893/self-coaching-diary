// 教练对话弹窗：采集反馈与干扰

import { useState } from "react";
import { X, MessageCircle, Send, AlertCircle, Loader2 } from "lucide-react";
import { useCoachingStore } from "@/stores";
import toast from "react-hot-toast";

interface CoachingModalProps {
  onClose?: () => void;
}

const TRIGGER_LABELS: Record<string, string> = {
  LowFocus: "低专注度",
  NegativeMood: "负面情绪",
  LongDistraction: "长时间分心",
  RepeatedDistraction: "重复分心",
  UserRequest: "主动请求",
};

export function CoachingModal({ onClose }: CoachingModalProps) {
  const { currentSession, showModal, closeModal, respondToCoaching } =
    useCoachingStore();
  const [response, setResponse] = useState("");
  const [distraction, setDistraction] = useState("");
  const [showDistractionInput, setShowDistractionInput] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!showModal || !currentSession) return null;

  const handleSubmit = async () => {
    if (!response.trim()) return;

    setIsSubmitting(true);
    try {
      await respondToCoaching(
        response.trim(),
        showDistractionInput && distraction.trim() ? distraction.trim() : undefined
      );
      toast.success("感谢你的反馈");
      closeModal();
      onClose?.();
    } catch (error) {
      toast.error("提交失败: " + String(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    closeModal();
    onClose?.();
  };

  const triggerLabel = TRIGGER_LABELS[currentSession.trigger] || currentSession.trigger;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md animate-slide-up">
        {/* 头部 */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            <span className="font-medium text-gray-900">教练对话</span>
          </div>
          <button
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
            onClick={handleClose}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* 内容 */}
        <div className="p-4 space-y-4">
          {/* 触发原因 */}
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4 text-orange-500" />
            <span className="text-gray-500">
              检测到：<span className="text-orange-600 font-medium">{triggerLabel}</span>
            </span>
          </div>

          {/* AI 问题 */}
          <div className="bg-primary-50 rounded-xl p-4">
            <p className="text-sm text-gray-700 leading-relaxed">
              {currentSession.aiQuestion}
            </p>
          </div>

          {/* 用户回复输入 */}
          {!currentSession.userResponse ? (
            <>
              <div>
                <label className="block text-sm text-gray-600 mb-2">
                  你的回答
                </label>
                <textarea
                  className="w-full resize-none border rounded-lg p-3 focus:ring-2 focus:ring-primary-200 focus:border-primary text-gray-900 placeholder-gray-400"
                  placeholder="说说你的想法..."
                  rows={3}
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              {/* 干扰源捕捉 */}
              <div>
                <button
                  type="button"
                  className="text-sm text-primary hover:underline"
                  onClick={() => setShowDistractionInput(!showDistractionInput)}
                >
                  {showDistractionInput ? "取消添加干扰源" : "+ 记录一个干扰源"}
                </button>
                {showDistractionInput && (
                  <input
                    type="text"
                    className="w-full mt-2 border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-200 focus:border-primary"
                    placeholder="例如：手机通知、社交媒体..."
                    value={distraction}
                    onChange={(e) => setDistraction(e.target.value)}
                    disabled={isSubmitting}
                  />
                )}
              </div>

              {/* 提交按钮 */}
              <button
                className="w-full btn-primary flex items-center justify-center gap-2"
                onClick={handleSubmit}
                disabled={!response.trim() || isSubmitting}
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {isSubmitting ? "提交中..." : "提交回答"}
              </button>
            </>
          ) : (
            /* 已回复状态 */
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-500 mb-1">你的回答：</p>
              <p className="text-sm text-gray-700">{currentSession.userResponse}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
