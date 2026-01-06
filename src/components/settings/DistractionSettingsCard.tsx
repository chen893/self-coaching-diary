// 干扰源管理入口

import { useEffect, useCallback } from "react";
import { useCoachingStore } from "@/stores";
import { DistractionList } from "@/components/coaching";
import toast from "react-hot-toast";

export function DistractionSettingsCard() {
  const { distractions, fetchDistractions, toggleBlock } = useCoachingStore();

  useEffect(() => {
    fetchDistractions();
  }, [fetchDistractions]);

  const handleToggleBlock = useCallback(
    async (itemId: string) => {
      try {
        await toggleBlock(itemId);
        toast.success("已更新");
      } catch (error) {
        toast.error("操作失败: " + String(error));
      }
    },
    [toggleBlock]
  );

  return (
    <div className="card">
      <h3 className="font-medium text-gray-900 mb-4">干扰源管理</h3>
      <p className="text-xs text-gray-500 mb-4">
        点击屏蔽按钮将干扰源加入黑名单，AI 会在规划时提醒你避免这些干扰
      </p>
      <DistractionList items={distractions} onToggleBlock={handleToggleBlock} />
    </div>
  );
}
