// src-tauri/src/commands/file_ops.rs，后端文件读写
use image::{ColorType, DynamicImage, ImageFormat, imageops::FilterType};
use serde::Serialize;
use std::collections::HashMap;
use std::collections::hash_map::DefaultHasher;
use std::fs::{self, File};
use std::hash::{Hash, Hasher};
use std::io::{ErrorKind, Read};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileMetadataInfo {
    pub created_at: Option<u64>,
    pub mtime: Option<u64>,
    pub is_read_only: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageInspectInfo {
    pub exists: bool,
    pub size_bytes: u64,
    pub header_valid: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MigratedImageEntry {
    pub original_file_name: String,
    pub saved_file_name: String,
    pub saved_path: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConvertSpecialImageResult {
    pub file_name: String,
    pub file_path: String,
    pub width: u32,
    pub height: u32,
}

// 校验扩展名是否为 md / markdown / mdz
fn ensure_supported_ext(path: &Path) -> Result<(), String> {
    let ext = path
        .extension()
        .and_then(|s| s.to_str())
        .map(|s| s.to_lowercase())
        .unwrap_or_default();
    if ext == "md" || ext == "markdown" || ext == "mdz" {
        Ok(())
    } else {
        Err(format!("不支持的文件格式: {}", path.display()))
    }
}

// 将系统 IO 错误转为带明确语义的提示
fn format_io_error(context: &str, err: std::io::Error) -> String {
    match err.kind() {
        ErrorKind::PermissionDenied => format!("{context}：没有权限（PermissionDenied）"),
        ErrorKind::NotFound => format!("{context}：文件或目录不存在（NotFound）"),
        _ => format!("{context}：{err}"),
    }
}

// 提取文件创建时间（毫秒；不支持 created 的平台或文件系统返回 None）
fn extract_created_at_ms(meta: &fs::Metadata) -> Option<u64> {
    meta.created()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
}

// 提取文件修改时间（毫秒）
fn extract_mtime_ms(meta: &fs::Metadata) -> Option<u64> {
    meta.modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
}

// 校验常见图片文件头签名（白名单扩展名对应基础特征检查）
fn verify_image_header(path: &Path, normalized_ext: &str) -> bool {
    let mut file = match File::open(path) {
        Ok(f) => f,
        Err(_) => return false,
    };

    let mut buf = [0u8; 64];
    let n = match file.read(&mut buf) {
        Ok(read_len) => read_len,
        Err(_) => return false,
    };

    if n == 0 {
        return false;
    }

    let ext = normalized_ext.trim_start_matches('.').to_lowercase();
    match ext.as_str() {
        "png" => n >= 8 && &buf[0..8] == b"\x89PNG\r\n\x1a\n",
        "jpg" | "jpeg" => n >= 3 && &buf[0..3] == b"\xFF\xD8\xFF",
        "gif" => n >= 6 && (&buf[0..6] == b"GIF87a" || &buf[0..6] == b"GIF89a"),
        "bmp" => n >= 2 && &buf[0..2] == b"BM",
        "webp" => n >= 12 && &buf[0..4] == b"RIFF" && &buf[8..12] == b"WEBP",
        "avif" | "heic" | "heif" => n >= 12 && &buf[4..8] == b"ftyp",
        "jxl" => {
            (n >= 2 && &buf[0..2] == b"\xFF\x0A")
                || (n >= 12 && &buf[0..12] == b"\x00\x00\x00\x0CJXL \r\n\x87\n")
        }
        "svg" => {
            let text = String::from_utf8_lossy(&buf[..n]).to_lowercase();
            let trimmed = text.trim_start_matches('\u{feff}').trim_start();
            trimmed.starts_with("<svg")
                || trimmed.starts_with("<?xml")
                || trimmed.starts_with("<!doctype svg")
                || text.contains("<svg")
        }
        _ => false,
    }
}

// 在目标目录中生成不覆盖已有文件的安全路径（同名自动追加 -1、-2...）
fn build_non_conflicting_target_path(target_dir: &Path, file_name: &str) -> PathBuf {
    let clean_name = Path::new(file_name)
        .file_name()
        .and_then(|s| s.to_str())
        .filter(|s| !s.trim().is_empty())
        .unwrap_or("image");

    let candidate = target_dir.join(clean_name);
    if !candidate.exists() {
        return candidate;
    }

    let stem = Path::new(clean_name)
        .file_stem()
        .and_then(|s| s.to_str())
        .filter(|s| !s.is_empty())
        .unwrap_or("image");
    let ext = Path::new(clean_name)
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("");

    let mut index: u32 = 1;
    loop {
        let next_name = if ext.is_empty() {
            format!("{stem}-{index}")
        } else {
            format!("{stem}-{index}.{ext}")
        };
        let next_path = target_dir.join(&next_name);
        if !next_path.exists() {
            return next_path;
        }
        index += 1;
    }
}

fn is_heic_or_heif(path: &Path) -> bool {
    matches!(
        path.extension()
            .and_then(|s| s.to_str())
            .map(|s| s.to_lowercase())
            .as_deref(),
        Some("heic") | Some("heif")
    )
}

#[cfg(target_os = "macos")]
fn decode_heic_platform(src: &Path) -> Result<DynamicImage, String> {
    let tmp_dir = std::env::temp_dir().join("finchmark_heic_decode");
    fs::create_dir_all(&tmp_dir).map_err(|e| format!("创建临时解码目录失败: {e}"))?;
    let tmp_png = tmp_dir.join(format!("dec_{}.png", std::process::id()));

    let status = std::process::Command::new("sips")
        .args(["-s", "format", "png"])
        .arg(src)
        .arg("--out")
        .arg(&tmp_png)
        .status()
        .map_err(|e| format!("调用 macOS sips 解码 HEIC 失败: {e}"))?;

    if !status.success() {
        return Err("macOS sips 转换 HEIC 失败".to_string());
    }

    let img = image::open(&tmp_png).map_err(|e| format!("读取转换后 PNG 失败: {e}"))?;
    let _ = fs::remove_file(&tmp_png);
    Ok(img)
}

#[cfg(not(target_os = "macos"))]
fn decode_heic_platform(src: &Path) -> Result<DynamicImage, String> {
    use heic_rs::{DecodeOptions, PixelLayout, decode};

    let bytes = fs::read(src).map_err(|e| format!("读取 HEIC/HEIF 文件失败: {e}"))?;
    let options = DecodeOptions {
        layout: PixelLayout::Rgba8,
        ..DecodeOptions::default()
    };
    let decoded =
        decode(&bytes, &options).map_err(|e| format!("纯 Rust 解码 HEIC/HEIF 失败: {e}"))?;

    let rgba_img = image::RgbaImage::from_raw(decoded.width, decoded.height, decoded.data)
        .ok_or_else(|| "构造 RGBA 图像缓冲失败".to_string())?;
    Ok(DynamicImage::ImageRgba8(rgba_img))
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum DetectedContainerCodec {
    AvifAv1,
    HeicHevc,
    Unknown,
}

fn sniff_heif_like_codec(src: &Path) -> DetectedContainerCodec {
    let mut file = match File::open(src) {
        Ok(f) => f,
        Err(_) => return DetectedContainerCodec::Unknown,
    };

    let mut buf = [0u8; 256];
    let n = match file.read(&mut buf) {
        Ok(read_len) if read_len >= 12 => read_len,
        _ => return DetectedContainerCodec::Unknown,
    };

    if &buf[4..8] != b"ftyp" {
        return DetectedContainerCodec::Unknown;
    }

    let brands_slice = &buf[8..n];
    let has_avif_brand = brands_slice
        .windows(4)
        .any(|w| w == b"avif" || w == b"avis" || w == b"MA1B" || w == b"MA1A");
    if has_avif_brand {
        return DetectedContainerCodec::AvifAv1;
    }

    let has_hevc_brand = brands_slice.windows(4).any(|w| {
        w == b"heic" || w == b"heix" || w == b"hevc" || w == b"hevx" || w == b"mif1" || w == b"msf1"
    });
    if has_hevc_brand {
        return DetectedContainerCodec::HeicHevc;
    }

    DetectedContainerCodec::Unknown
}

fn decode_avif_fallback(src: &Path) -> Result<DynamicImage, String> {
    match sniff_heif_like_codec(src) {
        DetectedContainerCodec::AvifAv1 => {
            Err("检测到该文件实际封装的是 AVIF/AV1 编码，当前后端未内置 AV1 解码器".to_string())
        }
        DetectedContainerCodec::HeicHevc => {
            Err("该 HEIC/HEIF 文件编码或容器结构不受当前解码器支持".to_string())
        }
        DetectedContainerCodec::Unknown => {
            Err("无法识别该文件的容器编码或当前解码器不支持".to_string())
        }
    }
}

fn decode_image_with_fallback(src: &Path) -> Result<DynamicImage, String> {
    match image::open(src) {
        Ok(img) => Ok(img),
        Err(primary_err) => {
            if is_heic_or_heif(src) {
                if sniff_heif_like_codec(src) == DetectedContainerCodec::AvifAv1 {
                    let avif_err = decode_avif_fallback(src).unwrap_err();
                    return Err(format!("原解码失败({primary_err})；{avif_err}"));
                }

                match decode_heic_platform(src) {
                    Ok(img) => Ok(img),
                    Err(heic_err) => {
                        if heic_err.contains("AVIF") || heic_err.contains("AV1") {
                            decode_avif_fallback(src).map_err(|avif_err| {
                                format!(
                                    "原解码失败({primary_err})；HEIC 兜底失败({heic_err})；{avif_err}"
                                )
                            })
                        } else {
                            Err(format!(
                                "原解码失败({primary_err})；HEIC 兜底失败({heic_err})"
                            ))
                        }
                    }
                }
            } else {
                Err(format!("后端解码图片失败: {primary_err}"))
            }
        }
    }
}

#[tauri::command]
pub fn inspect_image_file(path: String, ext: String) -> Result<ImageInspectInfo, String> {
    let p = Path::new(&path);
    let meta = match fs::metadata(p) {
        Ok(m) => m,
        Err(e) => {
            if e.kind() == ErrorKind::NotFound {
                return Ok(ImageInspectInfo {
                    exists: false,
                    size_bytes: 0,
                    header_valid: false,
                });
            }
            return Err(format_io_error("读取图片元数据失败", e));
        }
    };

    if !meta.is_file() {
        return Ok(ImageInspectInfo {
            exists: false,
            size_bytes: 0,
            header_valid: false,
        });
    }

    let size_bytes = meta.len();
    if size_bytes == 0 {
        return Ok(ImageInspectInfo {
            exists: true,
            size_bytes: 0,
            header_valid: false,
        });
    }

    let header_valid = verify_image_header(p, &ext);
    Ok(ImageInspectInfo {
        exists: true,
        size_bytes,
        header_valid,
    })
}

#[tauri::command]
pub fn copy_image_preserve_original(
    source_path: String,
    target_dir: String,
    file_name: String,
) -> Result<String, String> {
    let src = Path::new(&source_path);
    if !src.exists() || !src.is_file() {
        return Err("源图片文件不存在".to_string());
    }

    let dest_dir = Path::new(&target_dir);
    fs::create_dir_all(dest_dir).map_err(|e| format_io_error("创建图片目录失败", e))?;

    let dest_path = build_non_conflicting_target_path(dest_dir, &file_name);
    fs::copy(src, &dest_path).map_err(|e| format_io_error("复制原图失败", e))?;

    dest_path
        .file_name()
        .and_then(|s| s.to_str())
        .map(|s| s.to_string())
        .ok_or_else(|| "无法获取保存后的图片文件名".to_string())
}

fn resolve_draft_cache_dir(app: &AppHandle, cache_id: &str) -> Result<PathBuf, String> {
    let safe_id: String = cache_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();
    let folder_key = if safe_id.is_empty() {
        "default".to_string()
    } else {
        safe_id
    };

    let base_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {e}"))?;
    Ok(base_dir.join(".draft_images").join(folder_key))
}

#[tauri::command]
pub fn stage_draft_image(
    app: AppHandle,
    cache_id: String,
    source_path: String,
    file_name: String,
) -> Result<String, String> {
    let src = Path::new(&source_path);
    if !src.exists() || !src.is_file() {
        return Err("源图片文件不存在".to_string());
    }

    let draft_dir = resolve_draft_cache_dir(&app, &cache_id)?;
    fs::create_dir_all(&draft_dir).map_err(|e| format_io_error("创建草稿图片目录失败", e))?;

    let dest_path = build_non_conflicting_target_path(&draft_dir, &file_name);
    fs::copy(src, &dest_path).map_err(|e| format_io_error("暂存草稿图片失败", e))?;

    Ok(dest_path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn remove_draft_image_cache(app: AppHandle, cache_id: String) -> Result<(), String> {
    let draft_dir = resolve_draft_cache_dir(&app, &cache_id)?;
    if draft_dir.exists() {
        fs::remove_dir_all(&draft_dir).map_err(|e| format_io_error("清理草稿图片缓存失败", e))?;
    }
    Ok(())
}

#[tauri::command]
pub fn copy_images_for_migration(
    items: Vec<(String, String)>,
    target_dir: String,
) -> Result<Vec<MigratedImageEntry>, String> {
    let dest_dir = Path::new(&target_dir);
    fs::create_dir_all(dest_dir).map_err(|e| format_io_error("创建迁移图片目录失败", e))?;

    let mut results = Vec::with_capacity(items.len());
    let mut name_counts: HashMap<String, usize> = HashMap::new();

    for (source_path, file_name) in items {
        let src = Path::new(&source_path);
        if !src.exists() || !src.is_file() {
            continue;
        }

        let _ = name_counts.entry(file_name.clone()).or_insert(0);
        let dest_path = build_non_conflicting_target_path(dest_dir, &file_name);
        fs::copy(src, &dest_path).map_err(|e| format_io_error("迁移图片失败", e))?;

        let saved_file_name = dest_path
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or(&file_name)
            .to_string();

        results.push(MigratedImageEntry {
            original_file_name: file_name,
            saved_file_name,
            saved_path: dest_path.to_string_lossy().to_string(),
        });
    }

    Ok(results)
}

#[tauri::command]
pub fn get_file_metadata(path: String) -> Result<FileMetadataInfo, String> {
    let p = Path::new(&path);
    ensure_supported_ext(p)?;
    let meta = fs::metadata(p).map_err(|e| format_io_error("读取文件信息失败", e))?;
    Ok(FileMetadataInfo {
        created_at: extract_created_at_ms(&meta),
        mtime: extract_mtime_ms(&meta),
        is_read_only: meta.permissions().readonly(),
    })
}

#[tauri::command]
pub fn read_file(path: String) -> Result<String, String> {
    let p = Path::new(&path);
    ensure_supported_ext(p)?;
    fs::read_to_string(p).map_err(|e| format_io_error("读取文件失败", e))
}

#[tauri::command]
pub fn save_file(path: String, content: String) -> Result<(), String> {
    let p = Path::new(&path);
    ensure_supported_ext(p)?;
    fs::write(p, content).map_err(|e| format_io_error("保存文件失败", e))
}

/// 保存任意文本文件（供 HTML 导出使用）
///
/// 与 `save_file` 的区别：
/// - 不限制扩展名（允许 .html / .htm / 任意文本扩展名）
/// - 自动递归创建目标文件的父目录
/// - 覆盖式写入
#[tauri::command]
pub fn save_text_file(path: String, content: String) -> Result<(), String> {
    let p = Path::new(&path);

    if let Some(parent) = p.parent() {
        if !parent.as_os_str().is_empty() && !parent.exists() {
            fs::create_dir_all(parent).map_err(|e| format_io_error("创建目标目录失败", e))?;
        }
    }

    fs::write(p, content).map_err(|e| format_io_error("保存文件失败", e))
}

/// 覆盖式复制单个文件到指定目标路径（供 HTML 导出复制图片使用）
///
/// 与 `copy_image_preserve_original` 的区别：
/// - 不改名（不做 -1 / -2 重名冲突处理），精确写到 target_path
/// - 自动递归创建 target 的父目录
/// - target 已存在同名文件 → 直接覆盖
/// - target 已存在且是目录 → 报错
#[tauri::command]
pub fn copy_file_overwrite(source_path: String, target_path: String) -> Result<(), String> {
    let src = Path::new(&source_path);
    let src_meta = fs::metadata(src).map_err(|e| format_io_error("读取源文件信息失败", e))?;
    if !src_meta.is_file() {
        return Err("源路径不是文件".to_string());
    }

    let dest = Path::new(&target_path);
    if let Some(parent) = dest.parent() {
        if !parent.as_os_str().is_empty() && !parent.exists() {
            fs::create_dir_all(parent).map_err(|e| format_io_error("创建目标目录失败", e))?;
        }
    }

    if dest.exists() {
        let dest_meta =
            fs::metadata(dest).map_err(|e| format_io_error("读取目标路径信息失败", e))?;
        if dest_meta.is_dir() {
            return Err("目标路径是目录".to_string());
        }
    }

    fs::copy(src, dest).map_err(|e| format_io_error("复制文件失败", e))?;
    Ok(())
}

#[tauri::command]
pub fn rename_file(old_path: String, new_path: String) -> Result<(), String> {
    let old = Path::new(&old_path);
    let new = Path::new(&new_path);

    if !old.exists() {
        return Err("原文件不存在".to_string());
    }

    if old == new {
        return Ok(());
    }

    if new.exists() {
        return Err("目标文件已存在".to_string());
    }

    fs::rename(old, new).map_err(|e| e.to_string())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DirectoryEntryInfo {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub kind: String, // "dir" | "md" | "mdz"
}

#[tauri::command]
pub fn list_directory_entries(path: String) -> Result<Vec<DirectoryEntryInfo>, String> {
    let dir_path = Path::new(&path);
    let read_dir = fs::read_dir(dir_path).map_err(|e| format_io_error("读取目录失败", e))?;

    let mut dirs: Vec<DirectoryEntryInfo> = Vec::new();
    let mut files: Vec<DirectoryEntryInfo> = Vec::new();

    for entry_res in read_dir {
        let entry = match entry_res {
            Ok(e) => e,
            Err(_) => continue,
        };
        let entry_path = entry.path();
        let file_name = entry.file_name().to_string_lossy().to_string();
        if file_name.is_empty() {
            continue;
        }

        let meta = match fs::metadata(&entry_path) {
            Ok(m) => m,
            Err(_) => continue,
        };

        if meta.is_dir() {
            dirs.push(DirectoryEntryInfo {
                name: file_name,
                path: entry_path.to_string_lossy().to_string(),
                is_dir: true,
                kind: "dir".to_string(),
            });
        } else if meta.is_file() {
            let ext = entry_path
                .extension()
                .and_then(|s| s.to_str())
                .map(|s| s.to_lowercase())
                .unwrap_or_default();
            if ext == "md" || ext == "markdown" || ext == "mdz" {
                // .md 与 .markdown 在业务上都归为 md 类型，.mdz 单独为 mdz
                let kind = if ext == "mdz" { "mdz" } else { "md" };
                files.push(DirectoryEntryInfo {
                    name: file_name,
                    path: entry_path.to_string_lossy().to_string(),
                    is_dir: false,
                    kind: kind.to_string(),
                });
            }
        }
    }

    dirs.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    files.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));

    dirs.extend(files);
    Ok(dirs)
}

#[tauri::command]
pub fn open_containing_folder(path: String) -> Result<(), String> {
    let target = Path::new(&path);
    let parent_dir = target
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .ok_or_else(|| "无法解析所在目录".to_string())?;

    if !parent_dir.exists() || !parent_dir.is_dir() {
        return Err("所在目录不存在".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        if target.exists() {
            std::process::Command::new("explorer")
                .args(["/select,", &path])
                .spawn()
                .map_err(|e| format!("打开资源管理器失败：{e}"))?;
        } else {
            std::process::Command::new("explorer")
                .arg(parent_dir)
                .spawn()
                .map_err(|e| format!("打开资源管理器失败：{e}"))?;
        }
        return Ok(());
    }

    #[cfg(target_os = "macos")]
    {
        if target.exists() {
            std::process::Command::new("open")
                .args(["-R", &path])
                .spawn()
                .map_err(|e| format!("打开 Finder 失败：{e}"))?;
        } else {
            std::process::Command::new("open")
                .arg(parent_dir)
                .spawn()
                .map_err(|e| format!("打开 Finder 失败：{e}"))?;
        }
        return Ok(());
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        std::process::Command::new("xdg-open")
            .arg(parent_dir)
            .spawn()
            .map_err(|e| format!("打开文件管理器失败：{e}"))?;
        return Ok(());
    }
}

// Webview无法默认渲染的特殊图片转码兜底处理
const IMAGE_TRANSCODE_SPEC_VERSION: u32 = 1;
const MAX_TRANSCODE_PREVIEW_EDGE: u32 = 2048;
const TRANSCODE_CACHE_MAX_BYTES: u64 = 512 * 1024 * 1024;
const TRANSCODE_CACHE_TTL_SECS: u64 = 14 * 24 * 60 * 60;
const TRANSCODE_CACHE_SWEEP_INTERVAL_MS: u64 = 60_000;
static LAST_TRANSCODE_CACHE_SWEEP_MS: AtomicU64 = AtomicU64::new(0);

fn now_millis() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn touch_cache_file_timestamp(path: &Path) {
    let _ = fs::File::options()
        .write(true)
        .open(path)
        .and_then(|f| f.set_modified(SystemTime::now()));
}

fn cleanup_transcode_cache_dir(cache_dir: &Path, force: bool) {
    if !cache_dir.exists() || !cache_dir.is_dir() {
        return;
    }

    let now_ms_val = now_millis();
    let prev_sweep = LAST_TRANSCODE_CACHE_SWEEP_MS.load(Ordering::Relaxed);
    if !force
        && prev_sweep > 0
        && now_ms_val.saturating_sub(prev_sweep) < TRANSCODE_CACHE_SWEEP_INTERVAL_MS
    {
        return;
    }
    LAST_TRANSCODE_CACHE_SWEEP_MS.store(now_ms_val, Ordering::Relaxed);

    let now_sys = SystemTime::now();
    let ttl = Duration::from_secs(TRANSCODE_CACHE_TTL_SECS);

    let Ok(entries) = fs::read_dir(cache_dir) else {
        return;
    };

    struct CacheFileItem {
        path: PathBuf,
        len: u64,
        modified_epoch_secs: u64,
    }

    let mut remaining: Vec<CacheFileItem> = Vec::new();
    let mut total_bytes: u64 = 0;

    for entry in entries.flatten() {
        let path = entry.path();
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        if !meta.is_file() {
            continue;
        }

        let modified_sys = meta.modified().unwrap_or(UNIX_EPOCH);
        let is_expired = now_sys
            .duration_since(modified_sys)
            .map(|age| age > ttl)
            .unwrap_or(false);

        if is_expired {
            let _ = fs::remove_file(&path);
            continue;
        }

        let len = meta.len();
        let modified_epoch_secs = modified_sys
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);

        total_bytes = total_bytes.saturating_add(len);
        remaining.push(CacheFileItem {
            path,
            len,
            modified_epoch_secs,
        });
    }

    if total_bytes <= TRANSCODE_CACHE_MAX_BYTES {
        return;
    }

    remaining.sort_by_key(|item| item.modified_epoch_secs);

    for item in remaining {
        if total_bytes <= TRANSCODE_CACHE_MAX_BYTES {
            break;
        }
        if fs::remove_file(&item.path).is_ok() {
            total_bytes = total_bytes.saturating_sub(item.len);
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageTranscodeResult {
    pub cached_path: String,
    pub format: String,
    pub from_cache: bool,
}

fn has_alpha_channel(img: &DynamicImage) -> bool {
    match img.color() {
        ColorType::La8
        | ColorType::La16
        | ColorType::Rgba8
        | ColorType::Rgba16
        | ColorType::Rgba32F => true,
        _ => false,
    }
}

fn build_transcode_cache_key(
    source_path: &Path,
    size_bytes: u64,
    mtime_ms: Option<u64>,
    max_edge: u32,
) -> String {
    let normalized = source_path
        .to_string_lossy()
        .trim()
        .replace('\\', "/")
        .to_lowercase();
    let mut hasher = DefaultHasher::new();
    IMAGE_TRANSCODE_SPEC_VERSION.hash(&mut hasher);
    normalized.hash(&mut hasher);
    size_bytes.hash(&mut hasher);
    mtime_ms.unwrap_or(0).hash(&mut hasher);
    max_edge.hash(&mut hasher);
    format!("{:016x}", hasher.finish())
}

#[tauri::command]
pub fn transcode_image_fallback(
    app: AppHandle,
    source_path: String,
    max_edge: Option<u32>,
) -> Result<ImageTranscodeResult, String> {
    let src = Path::new(&source_path);
    let meta = fs::metadata(src).map_err(|e| format_io_error("读取源图片信息失败", e))?;
    if !meta.is_file() || meta.len() == 0 {
        return Err("源图片不是有效非空文件".to_string());
    }

    let edge_limit = max_edge
        .unwrap_or(MAX_TRANSCODE_PREVIEW_EDGE)
        .clamp(256, 8192);
    let mtime_ms = extract_mtime_ms(&meta);
    let cache_key = build_transcode_cache_key(src, meta.len(), mtime_ms, edge_limit);

    let base_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {e}"))?;
    let cache_dir = base_dir.join(".image_transcode_cache");
    fs::create_dir_all(&cache_dir).map_err(|e| format!("创建图片转码缓存目录失败: {e}"))?;

    let jpg_path = cache_dir.join(format!("{cache_key}.jpg"));
    if jpg_path.exists() && jpg_path.is_file() {
        touch_cache_file_timestamp(&jpg_path);
        return Ok(ImageTranscodeResult {
            cached_path: jpg_path.to_string_lossy().to_string(),
            format: "jpeg".to_string(),
            from_cache: true,
        });
    }

    let png_path = cache_dir.join(format!("{cache_key}.png"));
    if png_path.exists() && png_path.is_file() {
        touch_cache_file_timestamp(&png_path);
        return Ok(ImageTranscodeResult {
            cached_path: png_path.to_string_lossy().to_string(),
            format: "png".to_string(),
            from_cache: true,
        });
    }

    cleanup_transcode_cache_dir(&cache_dir, false);

    let decoded = decode_image_with_fallback(src)?;
    if png_path.exists() && png_path.is_file() {
        return Ok(ImageTranscodeResult {
            cached_path: png_path.to_string_lossy().to_string(),
            format: "png".to_string(),
            from_cache: true,
        });
    }

    let (w, h) = (decoded.width(), decoded.height());
    let resized = if w > edge_limit || h > edge_limit {
        let scale = edge_limit as f64 / (w.max(h) as f64);
        let target_w = ((w as f64) * scale).round().max(1.0) as u32;
        let target_h = ((h as f64) * scale).round().max(1.0) as u32;
        decoded.resize_exact(target_w, target_h, FilterType::Nearest)
    } else {
        decoded
    };

    let rgb = resized.to_rgb8();
    let (out_w, out_h) = (rgb.width(), rgb.height());
    let mut out_buf = Vec::with_capacity(((out_w as usize) * (out_h as usize)) / 3 + 4096);
    let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out_buf, 75);
    encoder
        .encode(rgb.as_raw(), out_w, out_h, image::ExtendedColorType::Rgb8)
        .map_err(|e| format!("编码 JPEG 缓存图片失败: {e}"))?;
    fs::write(&jpg_path, out_buf).map_err(|e| format!("写入 JPEG 缓存图片失败: {e}"))?;

    Ok(ImageTranscodeResult {
        cached_path: jpg_path.to_string_lossy().to_string(),
        format: "jpeg".to_string(),
        from_cache: false,
    })
}

#[tauri::command]
pub fn convert_special_image_asset(
    source_path: String,
    target_dir: String,
    target_format: String,
    max_width: Option<u32>,
    quality: Option<u8>,
    preserve_original: Option<bool>,
) -> Result<ConvertSpecialImageResult, String> {
    let _ = preserve_original.unwrap_or(true);

    let clean_src = source_path.trim().trim_start_matches("file://");
    let src = Path::new(clean_src);
    let meta = fs::metadata(src).map_err(|e| format_io_error("读取源图片信息失败", e))?;
    if !meta.is_file() || meta.len() == 0 {
        return Err("源图片不是有效非空文件".to_string());
    }

    let decoded = decode_image_with_fallback(src)?;
    let width_cap = max_width.map(|w| w.clamp(64, 8192));
    let working = if let Some(cap) = width_cap {
        if decoded.width() > cap {
            decoded.resize(cap, u32::MAX, FilterType::Lanczos3)
        } else {
            decoded
        }
    } else {
        decoded
    };

    let want_png = match target_format.trim().to_lowercase().as_str() {
        "png" => true,
        "jpg" | "jpeg" => false,
        "auto" | "" => has_alpha_channel(&working),
        other => return Err(format!("不支持的目标图片格式: {other}")),
    };

    let dest_dir = Path::new(&target_dir);
    fs::create_dir_all(dest_dir).map_err(|e| format_io_error("创建目标图片目录失败", e))?;

    let stem = src
        .file_stem()
        .and_then(|s| s.to_str())
        .filter(|s| !s.trim().is_empty())
        .unwrap_or("image");
    let out_ext = if want_png { "png" } else { "jpg" };
    let candidate_name = format!("{stem}.{out_ext}");
    let out_path = build_non_conflicting_target_path(dest_dir, &candidate_name);

    let (final_w, final_h) = (working.width(), working.height());
    if want_png {
        working
            .save_with_format(&out_path, ImageFormat::Png)
            .map_err(|e| format!("保存 PNG 图片失败: {e}"))?;
    } else {
        let jpg_quality = quality.unwrap_or(85).clamp(1, 100);
        let rgb = working.to_rgb8();
        let mut out_buf = Vec::new();
        let mut encoder =
            image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out_buf, jpg_quality);
        encoder
            .encode_image(&DynamicImage::ImageRgb8(rgb))
            .map_err(|e| format!("编码 JPEG 图片失败: {e}"))?;
        fs::write(&out_path, out_buf).map_err(|e| format!("写入 JPEG 图片失败: {e}"))?;
    }

    let file_name = out_path
        .file_name()
        .and_then(|s| s.to_str())
        .map(|s| s.to_string())
        .ok_or_else(|| "无法获取输出文件名".to_string())?;

    Ok(ConvertSpecialImageResult {
        file_name,
        file_path: out_path.to_string_lossy().to_string(),
        width: final_w,
        height: final_h,
    })
}

#[tauri::command]
pub fn directory_exists(path: String) -> Result<bool, String> {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Ok(false);
    }
    let p = Path::new(trimmed);
    match fs::metadata(p) {
        Ok(meta) => Ok(meta.is_dir()),
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(false),
        Err(e) => Err(format_io_error("检查目录是否存在失败", e)),
    }
}

#[tauri::command]
pub fn rename_directory(old_path: String, new_path: String) -> Result<(), String> {
    let old = Path::new(&old_path);
    let new = Path::new(&new_path);

    if !old.exists() || !old.is_dir() {
        return Err("原目录不存在".to_string());
    }

    if old == new {
        return Ok(());
    }

    if new.exists() {
        return Err("目标目录已存在".to_string());
    }

    fs::rename(old, new).map_err(|e| format_io_error("重命名目录失败", e))
}

#[tauri::command]
pub fn save_clipboard_image_bytes(
    app: AppHandle,
    file_name: String,
    bytes_base64: String,
) -> Result<String, String> {
    use base64::{Engine as _, engine::general_purpose::STANDARD as BASE64};

    let data = BASE64
        .decode(bytes_base64)
        .map_err(|e| format!("解码剪贴板图片数据失败: {e}"))?;
    if data.is_empty() {
        return Err("剪贴板图片数据为空".to_string());
    }

    let base_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {e}"))?;
    let tmp_dir = base_dir.join(".clipboard_images");
    fs::create_dir_all(&tmp_dir).map_err(|e| format_io_error("创建剪贴板图片临时目录失败", e))?;

    let dest_path = build_non_conflicting_target_path(&tmp_dir, &file_name);
    fs::write(&dest_path, &data).map_err(|e| format_io_error("写入剪贴板图片失败", e))?;

    Ok(dest_path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn remove_temp_image_file(app: AppHandle, path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if !p.exists() || !p.is_file() {
        return Ok(());
    }

    let base_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {e}"))?;
    let tmp_dir = base_dir.join(".clipboard_images");
    let tmp_canon = fs::canonicalize(&tmp_dir).unwrap_or(tmp_dir);
    let p_canon = fs::canonicalize(p).map_err(|e| format!("解析临时图片路径失败: {e}"))?;

    if !p_canon.starts_with(&tmp_canon) {
        return Ok(());
    }

    fs::remove_file(&p_canon).map_err(|e| format_io_error("删除临时图片失败", e))?;
    Ok(())
}
