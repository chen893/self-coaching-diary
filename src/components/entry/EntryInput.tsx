// 记录输入：支持 AI 解析与快捷模板

import { useState, useCallback } from "react";
import { Send, Sparkles, Loader2 } from "lucide-react";
import { useEntryStore, useAIStore } from "@/stores";
import type { Category, ParsedEntry } from "@/types";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { AIParseResult } from "@/components/ai";

interface EntryInputProps {
  onSuccess?: () => void;
}

const quickTemplates = [
  { label: "学习 30 分钟", category: "STUDY" as Category, duration: 30 },
  { label: "休息了一会", category: "REST" as Category, duration: 15 },
  { label: "摸了会鱼", category: "DISTRACTION" as Category, duration: 30 },
];

export function EntryInput({ onSuccess }: EntryInputProps) {
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parsedResult, setParsedResult] = useState<ParsedEntry | null>(null);
  const [showParseResult, setShowParseResult] = useState(false);

  const createEntry = useEntryStore((s) => s.createEntry);
  const { isConfigured, isParsing, parseEntry } = useAIStore();

  // 普通提交（无 AI）
  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!content.trim() || isSubmitting) return;

      setIsSubmitting(true);
      try {
        const now = new Date();
        await createEntry({
          content: content.trim(),
          startTime: format(now, "yyyy-MM-dd HH:mm:ss"),
          category: "UNCATEGORIZED",
          manuallyEdited: false,
        });
        setContent("");
        setParsedResult(null);
        setShowParseResult(false);
        toast.success("记录已保存");
        onSuccess?.();
      } catch (error) {
        toast.error("保存失败: " + String(error));
      } finally {
        setIsSubmitting(false);
      }
    },
    [content, createEntry, isSubmitting, onSuccess]
  );

  // AI 解析提交
  const handleAIParse = useCallback(async () => {
    if (!content.trim() || isParsing) return;

    try {
      const result = await parseEntry(content.trim());
      setParsedResult(result);
      setShowParseResult(true);
    } catch (error) {
      toast.error("AI 解析失败: " + String(error));
    }
  }, [content, isParsing, parseEntry]);

  // 确认 AI 解析结果
  const handleConfirmParsed = useCallback(
    async (result: ParsedEntry) => {
      setIsSubmitting(true);
      try {
        await createEntry({
          content: content.trim(),
          startTime: result.startTime,
          endTime: result.endTime,
          category: result.category as Category,
          focusLevel: result.focusLevel ?? undefined,
          mood: result.mood ?? undefined,
          aiConfidence: result.confidence,
          manuallyEdited: false,
        });
        setContent("");
        setParsedResult(null);
        setShowParseResult(false);
        toast.success("记录已保存");
        onSuccess?.();
      } catch (error) {
        toast.error("保存失败: " + String(error));
      } finally {
        setIsSubmitting(false);
      }
    },
    [content, createEntry, onSuccess]
  );

  const handleQuickTemplate = useCallback(
    async (template: (typeof quickTemplates)[number]) => {
      if (isSubmitting) return;

      setIsSubmitting(true);
      try {
        const now = new Date();
        const startTime = new Date(now.getTime() - template.duration * 60000);

        await createEntry({
          content: template.label,
          startTime: format(startTime, "yyyy-MM-dd HH:mm:ss"),
          endTime: format(now, "yyyy-MM-dd HH:mm:ss"),
          category: template.category,
          manuallyEdited: false,
        });
        toast.success("记录已保存");
        onSuccess?.();
      } catch (error) {
        toast.error("保存失败: " + String(error));
      } finally {
        setIsSubmitting(false);
      }
    },
    [createEntry, isSubmitting, onSuccess]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (isConfigured) {
          handleAIParse();
        } else {
          handleSubmit();
        }
      }
    },
    [handleSubmit, handleAIParse, isConfigured]
  );

  return (
    <>
      <form onSubmit={handleSubmit} className="card">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-primary-50 rounded-full flex items-center justify-center flex-shrink-0">
            <Send className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1">
            <textarea
              className="w-full resize-none border-0 focus:ring-0 text-gray-900 placeholder-gray-400 text-base leading-relaxed bg-transparent"
              placeholder="刚才做了什么？比如：看了半小时 Next.js 文档，有点困了..."
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isSubmitting || isParsing}
            />
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
              <div className="flex gap-2">
                {quickTemplates.map((template) => (
                  <button
                    key={template.label}
                    type="button"
                    className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100 transition-colors"
                    onClick={() => handleQuickTemplate(template)}
                    disabled={isSubmitting || isParsing}
                  >
                    {template.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                {isConfigured && (
                  <button
                    type="button"
                    className="btn-secondary text-sm flex items-center gap-1 disabled:opacity-50"
                    onClick={handleAIParse}
                    disabled={!content.trim() || isSubmitting || isParsing}
                  >
                    {isParsing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    {isParsing ? "解析中..." : "AI 解析"}
                  </button>
                )}
                <button
                  type="submit"
                  className="btn-primary text-sm disabled:opacity-50"
                  disabled={!content.trim() || isSubmitting || isParsing}
                >
                  {isSubmitting ? "保存中..." : "直接记录"}
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-2">
              提示: Ctrl+Enter {isConfigured ? "AI 解析" : "快速提交"}
            </p>
          </div>
        </div>
      </form>

      {/* AI 解析结果 */}
      {showParseResult && parsedResult && (
        <AIParseResult
          result={parsedResult}
          onConfirm={handleConfirmParsed}
          onCancel={() => {
            setShowParseResult(false);
            setParsedResult(null);
          }}
          isSubmitting={isSubmitting}
        />
      )}
    </>
  );
}
