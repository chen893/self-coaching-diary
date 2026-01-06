//! 每日复盘 Prompt

use crate::ai::types::EntrySummary;

pub fn build_review_prompt(date: &str, entries: &[EntrySummary]) -> String {
    let entries_text = entries
        .iter()
        .map(|e| {
            let duration = if let Some(end) = &e.end_time {
                format!("{} - {}", e.start_time, end)
            } else {
                e.start_time.clone()
            };
            format!(
                "- [{}] {}: {} (专注度: {:?}, 情绪: {:?})",
                e.category, duration, e.content, e.focus_level, e.mood
            )
        })
        .collect::<Vec<_>>()
        .join("\n");

    format!(
        r#"你是一个温和但诚实的个人教练。请根据用户今天（{}）的活动记录生成复盘总结。

今日记录:
{}

请以 JSON 格式返回:
{{
  "summary": "2-3 句话的自然语言总结，既要肯定亮点，也要诚实指出问题",
  "highlights": ["今天做得好的地方，最多3条"],
  "lowPoints": ["需要改进的地方，最多3条"],
  "overallScore": 1-10,
  "suggestions": ["明天可以尝试的具体改进建议，最多2条"]
}}

注意:
- 语气要温和鼓励，但不要过度美化问题
- 如果有长时间的 DISTRACTION，要诚实指出
- suggestions 要具体可执行，不要太笼统
- 如果记录很少，也要诚实反馈

只返回 JSON，不要其他内容。"#,
        date, entries_text
    )
}

pub fn build_review_system_prompt() -> &'static str {
    r#"你是一个专业的个人效能教练。你的风格是温和、鼓励但诚实。
你会帮助用户客观看待自己的一天，既认可努力，也指出可以改进的地方。
你的建议总是具体、可执行的，而不是空洞的口号。"#
}
