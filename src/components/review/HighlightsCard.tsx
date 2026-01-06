// 高光与低谷清单

import { Star, TrendingDown } from "lucide-react";

interface HighlightsCardProps {
  highlights: string[];
  lowPoints: string[];
}

export function HighlightsCard({ highlights, lowPoints }: HighlightsCardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* 高光时刻 */}
      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <Star className="w-5 h-5 text-yellow-500" />
          <h3 className="font-medium text-gray-900">高光时刻</h3>
        </div>
        {highlights.length > 0 ? (
          <ul className="space-y-2">
            {highlights.map((item, index) => (
              <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
                <span className="text-yellow-500 flex-shrink-0">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-400">今天还没有高光时刻</p>
        )}
      </div>

      {/* 低谷时刻 */}
      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <TrendingDown className="w-5 h-5 text-orange-500" />
          <h3 className="font-medium text-gray-900">需要改进</h3>
        </div>
        {lowPoints.length > 0 ? (
          <ul className="space-y-2">
            {lowPoints.map((item, index) => (
              <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
                <span className="text-orange-500 flex-shrink-0">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-400">今天表现不错，没有明显的低谷</p>
        )}
      </div>
    </div>
  );
}
