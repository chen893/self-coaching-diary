/**
 * 记录输入（EntryInput）
 *
 * 这是“记录”功能的核心交互组件，支持两条路径：
 * 1) 直接记录：只保存文本 + startTime（其余字段默认/空）
 * 2) AI 解析：把文本交给后端 AI，得到结构化结果后让用户确认/修正再保存
 *
 * 关键点：
 * - 真正的持久化发生在后端（Tauri/Rust + SQLite），前端通过 `useEntryStore` 调用 `invoke("create_entry")`
 * - 时间字段使用字符串传递，格式常见为 `yyyy-MM-dd HH:mm:ss`（后端会解析多种格式）
 */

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

/** 快捷模板：帮助用户低摩擦快速记录常见场景（不依赖 AI） */
const quickTemplates = [
  { label: "学习 30 分钟", category: "STUDY" as Category, duration: 30 },
  { label: "休息了一会", category: "REST" as Category, duration: 15 },
  { label: "摸了会鱼", category: "DISTRACTION" as Category, duration: 30 },
];

export function EntryInput({ onSuccess }: EntryInputProps) {
  // 输入框文本（用户自然语言）
  const [content, setContent] = useState("");
  // 提交态：防止重复点击/重复提交
  const [isSubmitting, setIsSubmitting] = useState(false);
  // AI 解析结果（结构化字段）
  const [parsedResult, setParsedResult] = useState<ParsedEntry | null>(null);
  // 是否显示解析结果确认面板
  const [showParseResult, setShowParseResult] = useState(false);

  // 记录 store：负责创建条目（内部会 invoke 后端 command）
  const createEntry = useEntryStore((s) => s.createEntry);
  // AI store：是否已配置、是否正在解析、解析函数
  const { isConfigured, isParsing, parseEntry } = useAIStore();

  // 普通提交（无 AI）：只保存“文本 + startTime”，其余字段走默认值
  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!content.trim() || isSubmitting) return;

      setIsSubmitting(true);
      try {
        const now = new Date();
        // 注意：这里 category 先用 UNCATEGORIZED，后续可以在编辑弹窗里改
        await createEntry({
          content: content.trim(),
          startTime: format(now, "yyyy-MM-dd HH:mm:ss"),
          category: "UNCATEGORIZED",
          manuallyEdited: false,
        });
        // 清理 UI 状态（重置输入与解析结果）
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

  // AI 解析：不直接落库，只拿结构化结果供用户确认/修正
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

  // 确认 AI 解析结果：将结构化字段写入 createEntry，正式落库
  const handleConfirmParsed = useCallback(
    async (result: ParsedEntry) => {
      setIsSubmitting(true);
      try {
        await createEntry({
          // content 仍以用户原始输入为准（AI 的 content 字段可视为辅助）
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

  // 快捷模板：按“当前时间 - duration”推算 startTime/endTime，直接落库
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

  // 键盘快捷键：Ctrl/Cmd + Enter 提交（有 AI 配置则默认走 AI 解析）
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
            {/* 输入框：写下你刚才做的事（自然语言） */}
            <textarea
              className="w-full resize-none border-0 focus:ring-0 text-gray-900 placeholder-gray-400 text-base leading-relaxed bg-transparent"
              placeholder="刚才做了什么？比如：看了半小时 Next.js 文档，有点困了..."
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isSubmitting || isParsing}
            />
            {/* 底部工具条：快捷模板 + 操作按钮 */}
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
              {/* 快捷模板：一键写入常用场景 */}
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
              {/* 主要操作：AI 解析（可选）/ 直接记录 */}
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
            {/* 辅助提示：告诉用户快捷键会触发什么行为 */}
            <p className="text-xs text-gray-400 mt-2">
              提示: Ctrl+Enter {isConfigured ? "AI 解析" : "快速提交"}
            </p>
          </div>
        </div>
      </form>

      {/* AI 解析结果确认面板：允许用户修改类别/情绪/专注度等 */}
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
