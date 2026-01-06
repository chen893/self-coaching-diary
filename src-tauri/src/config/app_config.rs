//! 应用配置管理

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

use crate::error::{AppError, AppResult};

/// 应用配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    #[serde(default)]
    pub ai: AISettings,
    #[serde(default)]
    pub reminders: ReminderSettings,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            ai: AISettings::default(),
            reminders: ReminderSettings::default(),
        }
    }
}

/// AI 设置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AISettings {
    pub active_provider: String,
    pub openai: OpenAISettings,
}

impl Default for AISettings {
    fn default() -> Self {
        Self {
            active_provider: "openai".to_string(),
            openai: OpenAISettings::default(),
        }
    }
}

/// OpenAI 设置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OpenAISettings {
    pub base_url: String,
    pub model: String,
    pub timeout_seconds: u64,
    pub max_retries: u32,
}

impl Default for OpenAISettings {
    fn default() -> Self {
        Self {
            base_url: "https://api.openai.com/v1".to_string(),
            model: "gpt-4o-mini".to_string(),
            timeout_seconds: 10,
            max_retries: 3,
        }
    }
}

/// 提醒设置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReminderSettings {
    pub enabled: bool,
    pub interval_hours: u32,
    pub daily_review_enabled: bool,
    pub daily_review_time: String,
}

impl Default for ReminderSettings {
    fn default() -> Self {
        Self {
            enabled: false,
            interval_hours: 2,
            daily_review_enabled: false,
            daily_review_time: "21:00".to_string(),
        }
    }
}

impl AppConfig {
    /// 获取配置文件路径
    pub fn get_config_path() -> AppResult<PathBuf> {
        let config_dir = dirs::config_dir()
            .ok_or_else(|| AppError::Config("无法获取配置目录".to_string()))?;

        let app_dir = config_dir.join("mirror-diary");
        if !app_dir.exists() {
            fs::create_dir_all(&app_dir)
                .map_err(|e| AppError::Config(format!("创建配置目录失败: {}", e)))?;
        }

        Ok(app_dir.join("config.toml"))
    }

    /// 加载配置
    pub fn load() -> AppResult<Self> {
        let path = Self::get_config_path()?;

        if !path.exists() {
            let default = Self::default();
            default.save()?;
            return Ok(default);
        }

        let content = fs::read_to_string(&path)
            .map_err(|e| AppError::Config(format!("读取配置失败: {}", e)))?;

        toml::from_str(&content)
            .map_err(|e| AppError::Config(format!("解析配置失败: {}", e)))
    }

    /// 保存配置
    pub fn save(&self) -> AppResult<()> {
        let path = Self::get_config_path()?;

        let content = toml::to_string_pretty(self)
            .map_err(|e| AppError::Config(format!("序列化配置失败: {}", e)))?;

        fs::write(&path, content)
            .map_err(|e| AppError::Config(format!("写入配置失败: {}", e)))?;

        Ok(())
    }
}
