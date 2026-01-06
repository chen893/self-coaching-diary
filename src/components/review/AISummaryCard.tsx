// AI 复盘总结展示与触发

import { Sparkles, Loader2 } from "lucide-react";

interface AISummaryCardProps {
  summary: string | null;
  isGenerating: boolean;
  isConfigured: boolean;
  hasEntries: boolean;
  onGenerate: () => void;
}

export function AISummaryCard({
  summary,
  isGenerating,
  isConfigured,
  hasEntries,
  onGenerate,
}: AISummaryCardProps) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="font-medium text-gray-900">AI 复盘总结</h3>
        </div>
        {isConfigured && hasEntries && !summary && (
          <button
            className="btn-secondary text-sm flex items-center gap-1"
            onClick={onGenerate}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                生成中...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                生成总结
              </>
            )}
          </button>
        )}
      </div>

      {summary ? (
        <div className="prose prose-sm max-w-none">
          <div className="whitespace-pre-wrap text-gray-700 text-sm leading-relaxed">
            {summary}
          </div>
        </div>
      ) : isGenerating ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : !isConfigured ? (
        <p className="text-sm text-gray-400">
          配置 AI 服务后可以生成智能总结
        </p>
      ) : !hasEntries ? (
        <p className="text-sm text-gray-400">
          今天还没有记录，无法生成总结
        </p>
      ) : (
        <p className="text-sm text-gray-400">
          点击右上角按钮生成 AI 总结
        </p>
      )}
    </div>
  );
}
