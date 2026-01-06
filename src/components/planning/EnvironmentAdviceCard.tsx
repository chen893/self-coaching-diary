// 环境建议展示

import { Shield, Lightbulb } from "lucide-react";

interface EnvironmentAdviceCardProps {
  advice: string[];
}

export function EnvironmentAdviceCard({ advice }: EnvironmentAdviceCardProps) {
  if (advice.length === 0) return null;

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="w-5 h-5 text-primary" />
        <h3 className="font-medium text-gray-900">环境设计建议</h3>
      </div>
      <p className="text-xs text-gray-500 mb-3">
        基于你的历史记录，以下建议可以帮助减少干扰
      </p>
      <ul className="space-y-2">
        {advice.map((item, index) => (
          <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
            <Lightbulb className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
