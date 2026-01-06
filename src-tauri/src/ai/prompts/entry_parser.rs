//! 日志解析 Prompt

pub fn build_entry_parser_prompt(input: &str, current_time: &str) -> String {
    format!(
        r#"你是一个日志解析助手。从用户的自然语言输入中提取结构化信息。

当前时间: {}
用户输入: "{}"

请提取以下字段并以 JSON 格式返回:
{{
  "startTime": "YYYY-MM-DD HH:MM:SS",  // 开始时间，根据输入推断
  "endTime": "YYYY-MM-DD HH:MM:SS",    // 结束时间，默认为当前时间
  "category": "STUDY|REST|CHORE|FUN|DISTRACTION|UNCATEGORIZED",
  "focusLevel": 1-10 或 null,          // 专注度
  "mood": "ENERGETIC|NEUTRAL|TIRED|ANXIOUS|FRUSTRATED" 或 null,
  "content": "活动内容摘要",
  "confidence": 0-1                     // 解析置信度
}}

提取规则:
1. 时间推断优先级：明确时间词 > 时长词（如"半小时"则回溯）> 默认当前时间
2. Category 分类：
   - STUDY: 学习、看书、写代码、做项目等
   - REST: 休息、午睡、放松等
   - CHORE: 家务、做饭、打扫等
   - FUN: 娱乐、看电影、玩游戏（有计划的）
   - DISTRACTION: 摸鱼、刷手机、发呆（无计划的消遣）
   - UNCATEGORIZED: 无法判断
3. Mood 情绪：
   - "高效"、"状态好" → ENERGETIC
   - "还行"、"一般" → NEUTRAL
   - "困了"、"累了" → TIRED
   - "焦虑"、"着急" → ANXIOUS
   - "沮丧"、"烦躁" → FRUSTRATED
4. focusLevel: "高效"=8-10，"一般"/"也就那样"=4-6，"摸鱼"/"分心"=1-3
5. 如果无法推断，对应字段置 null，confidence 相应降低

只返回 JSON，不要其他内容。"#,
        current_time, input
    )
}

pub fn build_entry_parser_system_prompt() -> &'static str {
    r#"你是一个精确的日志解析助手。你的任务是从用户的自然语言描述中提取结构化信息。
始终返回有效的 JSON 格式。不要添加任何解释或额外文本。
对于不确定的字段，使用 null 而不是猜测。
confidence 字段应该反映你对整体解析结果的确定程度。"#
}
