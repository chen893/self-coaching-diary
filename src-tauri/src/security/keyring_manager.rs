//! API Key 安全存储管理

use keyring::Entry;
use crate::error::{AppError, AppResult};

const SERVICE_NAME: &str = "mirror-diary";

pub struct KeyringManager;

impl KeyringManager {
    /// 保存 API Key
    pub fn save_api_key(provider: &str, key: &str) -> AppResult<()> {
        let entry = Entry::new(SERVICE_NAME, provider)
            .map_err(|e| AppError::ApiKey(format!("创建 Keyring 条目失败: {}", e)))?;

        entry
            .set_password(key)
            .map_err(|e| AppError::ApiKey(format!("保存 API Key 失败: {}", e)))?;

        log::info!("API Key 已保存: {}", provider);
        Ok(())
    }

    /// 获取 API Key
    pub fn get_api_key(provider: &str) -> AppResult<String> {
        let entry = Entry::new(SERVICE_NAME, provider)
            .map_err(|e| AppError::ApiKey(format!("创建 Keyring 条目失败: {}", e)))?;

        entry
            .get_password()
            .map_err(|e| AppError::ApiKey(format!("获取 API Key 失败: {}", e)))
    }

    /// 删除 API Key
    pub fn delete_api_key(provider: &str) -> AppResult<()> {
        let entry = Entry::new(SERVICE_NAME, provider)
            .map_err(|e| AppError::ApiKey(format!("创建 Keyring 条目失败: {}", e)))?;

        entry
            .delete_credential()
            .map_err(|e| AppError::ApiKey(format!("删除 API Key 失败: {}", e)))?;

        log::info!("API Key 已删除: {}", provider);
        Ok(())
    }

    /// 检查是否存在 API Key
    pub fn has_api_key(provider: &str) -> bool {
        Self::get_api_key(provider).is_ok()
    }
}
