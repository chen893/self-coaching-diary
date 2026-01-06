// 复盘与统计相关类型定义

// 时间统计
export interface TimeStats {
  studyMinutes: number;
  restMinutes: number;
  choreMinutes: number;
  funMinutes: number;
  distractionMinutes: number;
  uncategorizedMinutes: number;
  totalMinutes: number;
}

// 专注度统计
export interface FocusStats {
  averageFocus: number | null;
  highFocusEntries: number;
  lowFocusEntries: number;
  totalEntriesWithFocus: number;
}

// 情绪分布
export interface MoodDistribution {
  energetic: number;
  neutral: number;
  tired: number;
  anxious: number;
  frustrated: number;
}

// 每日统计
export interface DailyStatistics {
  date: string;
  entryCount: number;
  timeStats: TimeStats;
  focusStats: FocusStats;
  moodDistribution: MoodDistribution;
  productiveRatio: number;
  distractionRatio: number;
}

// 时间线条目
export interface TimelineEntry {
  id: string;
  content: string;
  category: string;
  startTime: string;
  endTime: string | null;
  startMinutes: number;
  endMinutes: number;
  durationMinutes: number;
  focusLevel: number | null;
  mood: string | null;
}

// 每日复盘
export interface DailyReview {
  id: string | null;
  date: string;
  statistics: DailyStatistics;
  timeline: TimelineEntry[];
  highlights: string[];
  lowPoints: string[];
  aiSummary: string | null;
  overallScore: number | null;
}

// 明日计划
export interface Plan {
  id: string;
  userId: string;
  targetDate: string;
  bigGoal: string;
  microSteps: string[];
  environmentAdvice: string[];
  createdAt: string;
  completed: boolean;
  completedAt: string | null;
}
