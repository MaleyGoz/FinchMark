// src-tauri/src/commands/cache_ops.rs
use aes_gcm::{
    Aes256Gcm, Nonce,
    aead::{Aead, KeyInit},
};
use rand::Rng;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

const CACHE_MAGIC: &[u8; 4] = b"FMC1";
const CACHE_VERSION: u8 = 1;
const NONCE_LEN: usize = 12;
const KEY_LEN: usize = 32;

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct DraftCachePayload {
    pub cache_id: String,
    pub tab_id: String,
    pub file_name: String,
    pub file_path: Option<String>,
    pub kind: String,
    pub content: String,
    pub is_dirty: bool,
    pub is_source_mode: bool,
    pub updated_at: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DraftCacheEntry {
    pub cache_id: String,
    pub updated_at: u64,
    pub payload: DraftCachePayload,
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn sanitize_id(raw: &str) -> Result<String, String> {
    let clean: String = raw
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();
    if clean.is_empty() || clean.len() > 128 {
        return Err("无效的缓存标识".to_string());
    }
    Ok(clean)
}

// 校验标签/文件格式是否正常：后缀仅允许 md / mdz，且内容不得包含非法控制字符
fn validate_normal_document(
    file_name: &str,
    file_path: Option<&str>,
    kind: &str,
    content: &str,
) -> Result<(), String> {
    let target_name = file_path
        .and_then(|p| Path::new(p).file_name())
        .and_then(|n| n.to_str())
        .unwrap_or(file_name);

    let lower_name = target_name.to_lowercase();
    let has_md = lower_name.ends_with(".md");
    let has_mdz = lower_name.ends_with(".mdz");

    // 具名文件后缀必须是 .md 或 .mdz；未命名标签允许无后缀草稿
    if file_path.is_some() && !has_md && !has_mdz {
        return Err("不支持的文件后缀".to_string());
    }

    if kind == "mdz" && !has_mdz && file_path.is_some() {
        return Err("后缀名与文档类型不符".to_string());
    }

    // 异常格式拦截：若内容包含非法控制字符（除 \t \n \r 外）视为损坏/非文本异常格式
    let has_bad_ctrl = content
        .bytes()
        .any(|b| b < 0x20 && b != b'\t' && b != b'\n' && b != b'\r');
    if has_bad_ctrl {
        return Err("检测到异常内容格式，拒绝缓存".to_string());
    }

    Ok(())
}

fn get_dirs(app: &AppHandle) -> Result<(PathBuf, PathBuf), String> {
    let base_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {e}"))?;
    let cache_dir = base_dir.join(".draft_cache");
    let meta_dir = base_dir.join(".sys_meta");
    fs::create_dir_all(&cache_dir).map_err(|e| format!("创建缓存目录失败: {e}"))?;
    fs::create_dir_all(&meta_dir).map_err(|e| format!("创建元数据目录失败: {e}"))?;
    Ok((cache_dir, meta_dir))
}

#[cfg(target_os = "windows")]
mod platform_key {
    use super::*;
    use std::ptr;
    use windows_sys::Win32::Foundation::{HLOCAL, LocalFree};
    use windows_sys::Win32::Security::Cryptography::{
        CRYPT_INTEGER_BLOB, CryptProtectData, CryptUnprotectData,
    };

    const KEY_FILE_NAME: &str = "cfg_0x9a.dat";

    fn dpapi_protect(plain: &[u8]) -> Result<Vec<u8>, String> {
        unsafe {
            let mut input = CRYPT_INTEGER_BLOB {
                cbData: plain.len() as u32,
                pbData: plain.as_ptr() as *mut u8,
            };
            let mut output = CRYPT_INTEGER_BLOB {
                cbData: 0,
                pbData: ptr::null_mut(),
            };
            let ok = CryptProtectData(
                &mut input,
                ptr::null(),
                ptr::null_mut(),
                ptr::null_mut(),
                ptr::null_mut(),
                0,
                &mut output,
            );
            if ok == 0 || output.pbData.is_null() {
                return Err("Windows DPAPI 加密密钥失败".to_string());
            }
            let slice = std::slice::from_raw_parts(output.pbData, output.cbData as usize);
            let result = slice.to_vec();
            LocalFree(output.pbData as HLOCAL);
            Ok(result)
        }
    }

    fn dpapi_unprotect(cipher: &[u8]) -> Result<Vec<u8>, String> {
        unsafe {
            let mut input = CRYPT_INTEGER_BLOB {
                cbData: cipher.len() as u32,
                pbData: cipher.as_ptr() as *mut u8,
            };
            let mut output = CRYPT_INTEGER_BLOB {
                cbData: 0,
                pbData: ptr::null_mut(),
            };
            let ok = CryptUnprotectData(
                &mut input,
                ptr::null_mut(),
                ptr::null_mut(),
                ptr::null_mut(),
                ptr::null_mut(),
                0,
                &mut output,
            );
            if ok == 0 || output.pbData.is_null() {
                return Err("Windows DPAPI 解密密钥失败".to_string());
            }
            let slice = std::slice::from_raw_parts(output.pbData, output.cbData as usize);
            let result = slice.to_vec();
            LocalFree(output.pbData as HLOCAL);
            Ok(result)
        }
    }

    pub fn load_or_create_key(meta_dir: &Path) -> Result<[u8; KEY_LEN], String> {
        let key_path = meta_dir.join(KEY_FILE_NAME);
        if key_path.exists() {
            let blob = fs::read(&key_path).map_err(|e| format!("读取密钥文件失败: {e}"))?;
            let raw = dpapi_unprotect(&blob)?;
            if raw.len() != KEY_LEN {
                return Err("密钥长度无效".to_string());
            }
            let mut key = [0u8; KEY_LEN];
            key.copy_from_slice(&raw);
            return Ok(key);
        }

        let mut key = [0u8; KEY_LEN];
        rand::rng().fill_bytes(&mut key);
        let protected = dpapi_protect(&key)?;
        fs::write(&key_path, protected).map_err(|e| format!("写入密钥文件失败: {e}"))?;
        Ok(key)
    }
}

#[cfg(not(target_os = "windows"))]
mod platform_key {
    use super::*;
    use base64::{Engine as _, engine::general_purpose::STANDARD as BASE64};

    // 隐蔽文件名，避免直接暴露密钥语义，且存放于应用数据目录内便于随卸载清理
    const KEY_FILE_NAME: &str = ".dconf_state.bin";

    pub fn load_or_create_key(meta_dir: &Path) -> Result<[u8; KEY_LEN], String> {
        let key_path = meta_dir.join(KEY_FILE_NAME);
        if key_path.exists() {
            let encoded =
                fs::read_to_string(&key_path).map_err(|e| format!("读取密钥文件失败: {e}"))?;
            let decoded = BASE64
                .decode(encoded.trim())
                .map_err(|e| format!("解码密钥失败: {e}"))?;
            if decoded.len() != KEY_LEN {
                return Err("密钥长度无效".to_string());
            }
            let mut key = [0u8; KEY_LEN];
            key.copy_from_slice(&decoded);
            return Ok(key);
        }

        let mut key = [0u8; KEY_LEN];
        rand::rng().fill_bytes(&mut key);
        let encoded = BASE64.encode(key);
        fs::write(&key_path, encoded).map_err(|e| format!("写入密钥文件失败: {e}"))?;

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let perms = fs::Permissions::from_mode(0o600);
            let _ = fs::set_permissions(&key_path, perms);
        }

        Ok(key)
    }
}

fn encrypt_payload(key: &[u8; KEY_LEN], payload: &DraftCachePayload) -> Result<Vec<u8>, String> {
    let json_bytes = serde_json::to_vec(payload).map_err(|e| format!("序列化缓存数据失败: {e}"))?;

    let cipher = Aes256Gcm::new_from_slice(key).map_err(|e| format!("初始化加密器失败: {e}"))?;
    let mut nonce_bytes = [0u8; NONCE_LEN];
    rand::rng().fill_bytes(&mut nonce_bytes);
    let nonce =
        Nonce::try_from(nonce_bytes.as_slice()).map_err(|_| "构造随机向量失败".to_string())?;

    let ciphertext = cipher
        .encrypt(&nonce, json_bytes.as_slice())
        .map_err(|_| "AES-256-GCM 加密失败".to_string())?;

    let mut out = Vec::with_capacity(CACHE_MAGIC.len() + 1 + NONCE_LEN + ciphertext.len());
    out.extend_from_slice(CACHE_MAGIC);
    out.push(CACHE_VERSION);
    out.extend_from_slice(&nonce_bytes);
    out.extend_from_slice(&ciphertext);
    Ok(out)
}

fn decrypt_payload(key: &[u8; KEY_LEN], raw: &[u8]) -> Result<DraftCachePayload, String> {
    let min_len = CACHE_MAGIC.len() + 1 + NONCE_LEN;
    if raw.len() <= min_len {
        return Err("缓存文件过短或已损坏".to_string());
    }
    if &raw[..CACHE_MAGIC.len()] != CACHE_MAGIC {
        return Err("缓存文件头标识不匹配".to_string());
    }
    let version = raw[CACHE_MAGIC.len()];
    if version != CACHE_VERSION {
        return Err(format!("不支持的缓存格式版本: {version}"));
    }

    let nonce_start = CACHE_MAGIC.len() + 1;
    let cipher_start = nonce_start + NONCE_LEN;
    let nonce = Nonce::try_from(&raw[nonce_start..cipher_start])
        .map_err(|_| "解析随机向量失败".to_string())?;
    let ciphertext = &raw[cipher_start..];

    let cipher = Aes256Gcm::new_from_slice(key).map_err(|e| format!("初始化解密器失败: {e}"))?;
    let plain_bytes = cipher
        .decrypt(&nonce, ciphertext)
        .map_err(|_| "AES-256-GCM 解密或完整性校验失败".to_string())?;

    let payload: DraftCachePayload =
        serde_json::from_slice(&plain_bytes).map_err(|e| format!("反序列化缓存失败: {e}"))?;

    validate_normal_document(
        &payload.file_name,
        payload.file_path.as_deref(),
        &payload.kind,
        &payload.content,
    )?;

    Ok(payload)
}

#[tauri::command]
pub fn upsert_draft_cache(
    app: AppHandle,
    mut payload: DraftCachePayload,
) -> Result<DraftCacheEntry, String> {
    validate_normal_document(
        &payload.file_name,
        payload.file_path.as_deref(),
        &payload.kind,
        &payload.content,
    )?;

    let safe_id = sanitize_id(&payload.cache_id)?;
    let updated_at = if payload.updated_at == 0 {
        now_ms()
    } else {
        payload.updated_at
    };
    payload.cache_id = safe_id.clone();
    payload.updated_at = updated_at;

    let (cache_dir, meta_dir) = get_dirs(&app)?;
    let key = platform_key::load_or_create_key(&meta_dir)?;
    let encrypted = encrypt_payload(&key, &payload)?;

    let target_file = cache_dir.join(format!("{safe_id}.fmc"));
    fs::write(&target_file, encrypted).map_err(|e| format!("写入加密缓存失败: {e}"))?;

    Ok(DraftCacheEntry {
        cache_id: safe_id,
        updated_at,
        payload,
    })
}

#[tauri::command]
pub fn remove_draft_cache(app: AppHandle, cache_id: String) -> Result<(), String> {
    let safe_id = sanitize_id(&cache_id)?;
    let (cache_dir, _) = get_dirs(&app)?;
    let target_file = cache_dir.join(format!("{safe_id}.fmc"));
    if target_file.exists() {
        fs::remove_file(&target_file).map_err(|e| format!("删除缓存文件失败: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn clear_all_draft_cache(app: AppHandle) -> Result<(), String> {
    let (cache_dir, _) = get_dirs(&app)?;
    if !cache_dir.exists() {
        return Ok(());
    }
    for entry in fs::read_dir(&cache_dir).map_err(|e| format!("读取缓存目录失败: {e}"))? {
        let entry = entry.map_err(|e| format!("遍历缓存目录失败: {e}"))?;
        let path = entry.path();
        if path.is_file() {
            let _ = fs::remove_file(path);
        }
    }
    Ok(())
}

#[tauri::command]
pub fn list_draft_caches(app: AppHandle) -> Result<Vec<DraftCacheEntry>, String> {
    let (cache_dir, meta_dir) = get_dirs(&app)?;
    if !cache_dir.exists() {
        return Ok(Vec::new());
    }
    let key = platform_key::load_or_create_key(&meta_dir)?;
    let mut results = Vec::new();

    let entries = fs::read_dir(&cache_dir).map_err(|e| format!("读取缓存目录失败: {e}"))?;
    for entry in entries {
        let Ok(entry) = entry else { continue };
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let Ok(raw) = fs::read(&path) else {
            continue;
        };
        // 损坏、版本不兼容或格式不符的条目静默跳过，不阻塞会话恢复
        if let Ok(payload) = decrypt_payload(&key, &raw) {
            let updated_at = payload.updated_at;
            let cache_id = payload.cache_id.clone();
            results.push(DraftCacheEntry {
                cache_id,
                updated_at,
                payload,
            });
        }
    }

    results.sort_by(|a, b| a.updated_at.cmp(&b.updated_at));
    Ok(results)
}
