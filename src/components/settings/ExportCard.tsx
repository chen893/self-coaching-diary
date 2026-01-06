// 记录导出：时间范围与格式选择

import { useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Download, FileJson, FileText, Loader2 } from "lucide-react";
import { format, subDays } from "date-fns";
import toast from "react-hot-toast";

export function ExportCard() {
  const [startDate, setStartDate] = useState(
    format(subDays(new Date(), 7), "yyyy-MM-dd")
  );
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<"json" | "markdown">("json");

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    try {
      let content: string;
      let filename: string;
      let mimeType: string;

      if (exportFormat === "json") {
        content = await invoke<string>("export_entries_json", {
          startDate,
          endDate,
        });
        filename = `mirror-export-${startDate}-${endDate}.json`;
        mimeType = "application/json";
      } else {
        content = await invoke<string>("export_entries_markdown", {
          startDate,
          endDate,
        });
        filename = `mirror-export-${startDate}-${endDate}.md`;
        mimeType = "text/markdown";
      }

      // 创建下载
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("导出成功");
    } catch (error) {
      toast.error("导出失败: " + String(error));
    } finally {
      setIsExporting(false);
    }
  }, [startDate, endDate, exportFormat]);

  return (
    <div className="card">
      <h3 className="font-medium text-gray-900 mb-4">数据导出</h3>

      <div className="space-y-4">
        {/* 日期范围 */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">开始日期</label>
            <input
              type="date"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-200 focus:border-primary"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">结束日期</label>
            <input
              type="date"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-200 focus:border-primary"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {/* 格式选择 */}
        <div>
          <label className="block text-sm text-gray-600 mb-2">导出格式</label>
          <div className="flex gap-2">
            <button
              type="button"
              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border transition-colors ${
                exportFormat === "json"
                  ? "border-primary bg-primary-50 text-primary"
                  : "border-gray-200 hover:bg-gray-50"
              }`}
              onClick={() => setExportFormat("json")}
            >
              <FileJson className="w-4 h-4" />
              <span className="text-sm">JSON</span>
            </button>
            <button
              type="button"
              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border transition-colors ${
                exportFormat === "markdown"
                  ? "border-primary bg-primary-50 text-primary"
                  : "border-gray-200 hover:bg-gray-50"
              }`}
              onClick={() => setExportFormat("markdown")}
            >
              <FileText className="w-4 h-4" />
              <span className="text-sm">Markdown</span>
            </button>
          </div>
        </div>

        {/* 导出按钮 */}
        <button
          className="w-full btn-primary flex items-center justify-center gap-2"
          onClick={handleExport}
          disabled={isExporting}
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          {isExporting ? "导出中..." : "导出数据"}
        </button>
      </div>
    </div>
  );
}
