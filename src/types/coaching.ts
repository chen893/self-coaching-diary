// 教练会话与干扰源类型定义

// 教练会话
export interface CoachingSession {
  id: string;
  entryId: string;
  userId: string;
  question: string;
  answer: string | null;
  triggeredBy: CoachingTrigger;
  createdAt: string;
  answeredAt: string | null;
}

// 教练触发类型
export type CoachingTrigger =
  | "low_focus"
  | "long_distraction"
  | "negative_mood";

// 干扰源
export interface DistractionItem {
  id: string;
  userId: string;
  name: string;
  frequency: number;
  lastSeen: string;
  severity: number;
  isActive: boolean;
  userNotes: string | null;
  createdAt: string;
}
