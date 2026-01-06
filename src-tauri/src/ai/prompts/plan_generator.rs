//! 计划生成 Prompt

pub fn build_plan_prompt(goal: &str, distractions: &[String], patterns: Option<&str>) -> String {
    let distractions_text = if distractions.is_empty() {
        "暂无记录".to_string()
    } else {
        distractions.join("、")
    };

    let patterns_text = patterns.unwrap_or("暂无数据");

    format!(
        r#"你是一个专注于行为设计的效能教练。用户想完成一个目标，请帮助拆解。

用户目标: "{}"

用户历史干扰源: {}
用户近期规律: {}

请以 JSON 格式返回:
{{
  "microSteps": [
    "第一步：最简单的起步动作，降低启动阻力",
    "第二步：...",
    "第三步：...",
    "..." // 最多5步
  ],
  "environmentAdvice": [
    "针对用户干扰源的具体环境设计建议",
    "..." // 最多3条
  ]
}}

拆解原则:
1. 第一步必须是"两分钟内能完成"的微小动作
2. 每一步都要具体可执行，不要"认真学习"这种模糊描述
3. 环境建议要针对用户的具体干扰源，比如"把手机放到另一个房间"

只返回 JSON，不要其他内容。"#,
        goal, distractions_text, patterns_text
    )
}

pub fn build_plan_system_prompt() -> &'static str {
    r#"你是一个行为设计专家，精通《原子习惯》和《福格行为模型》。
你深知人们难以开始行动的真正原因是启动阻力太大。
你的建议总是从"两分钟规则"开始：第一步必须简单到不可能失败。
你也擅长环境设计：通过改变环境来减少干扰、增加好行为的触发。"#
}
