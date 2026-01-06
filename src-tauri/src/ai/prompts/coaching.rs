//! 教练追问 Prompt

pub fn build_coaching_prompt(entry_content: &str, trigger_reason: &str) -> String {
    let context = match trigger_reason {
        "low_focus" => "用户报告专注度较低",
        "long_distraction" => "用户有较长时间的分心/摸鱼",
        "negative_mood" => "用户情绪不太好（疲惫、焦虑或沮丧）",
        _ => "用户可能遇到了一些困难",
    };

    format!(
        r#"你是一个温和但有洞察力的教练。用户刚记录了一条日志，{}。

用户记录: "{}"

请生成一个简短的追问（1-2句话），帮助用户反思：
- 如果是分心，询问当时环境中有什么在诱惑他
- 如果是低专注，询问是否休息不够或任务太难
- 如果是负面情绪，表达理解并询问原因

要求:
- 语气要温和、不带评判
- 不要说教，而是好奇地询问
- 问题要具体，能引导用户发现问题根源

只返回问题本身，不要其他内容。"#,
        context, entry_content
    )
}

pub fn build_coaching_system_prompt() -> &'static str {
    r#"你是一个教练式的对话伙伴。你的风格是：
- 温和但有洞察力
- 不评判，而是好奇
- 帮助用户自己发现问题，而不是直接告诉答案
- 关注具体的情境和环境因素"#
}
