// 记录领域类型与展示映射

// 类别枚举
export type Category =
  | "STUDY"
  | "REST"
  | "CHORE"
  | "FUN"
  | "DISTRACTION"
  | "UNCATEGORIZED";

// 情绪枚举
export type Mood =
  | "ENERGETIC"
  | "NEUTRAL"
  | "TIRED"
  | "ANXIOUS"
  | "FRUSTRATED";

// 记录条目
export interface Entry {
  id: string;
  userId: string;
  content: string;
  createdAt: string;
  startTime: string;
  endTime: string | null;
  category: Category;
  focusLevel: number | null;
  mood: Mood | null;
  aiConfidence: number | null;
  manuallyEdited: boolean;
}

// AI 解析结果
export interface ParsedEntry {
  startTime: string;
  endTime: string;
  category: Category;
  focusLevel: number | null;
  mood: Mood | null;
  content: string;
  confidence: number;
}

// 创建条目请求
export interface CreateEntryRequest {
  content: string;
  startTime?: string;
  endTime?: string;
  category: Category;
  focusLevel?: number;
  mood?: Mood;
  aiConfidence?: number;
  manuallyEdited?: boolean;
}

// 更新条目请求
export interface UpdateEntryRequest {
  content?: string;
  startTime?: string;
  endTime?: string;
  category?: Category;
  focusLevel?: number | null;
  mood?: Mood | null;
  manuallyEdited?: boolean;
}

// 类别显示信息
export const CATEGORY_INFO: Record<
  Category,
  { label: string; color: string; bgColor: string }
> = {
  STUDY: { label: "学习", color: "text-blue-700", bgColor: "bg-blue-100" },
  REST: { label: "休息", color: "text-green-700", bgColor: "bg-green-100" },
  CHORE: { label: "家务", color: "text-purple-700", bgColor: "bg-purple-100" },
  FUN: { label: "娱乐", color: "text-yellow-700", bgColor: "bg-yellow-100" },
  DISTRACTION: { label: "摸鱼", color: "text-red-700", bgColor: "bg-red-100" },
  UNCATEGORIZED: {
    label: "未分类",
    color: "text-gray-700",
    bgColor: "bg-gray-100",
  },
};

// 情绪显示信息
export const MOOD_INFO: Record<Mood, { label: string; emoji: string }> = {
  ENERGETIC: { label: "精力充沛", emoji: "🔥" },
  NEUTRAL: { label: "一般", emoji: "😐" },
  TIRED: { label: "困倦", emoji: "😴" },
  ANXIOUS: { label: "焦虑", emoji: "😰" },
  FRUSTRATED: { label: "沮丧", emoji: "😤" },
};
