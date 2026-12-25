// src-tauri/src/commands/mdz_ops.rs
// mdz 格式后端：宽进严出。
// 读取端尽量兼容 manifest/index/唯一 md、同名 .assets/assets/images；
// 写入端固定输出安全 ZIP，拒绝路径穿越、符号链接、重复条目、压缩炸弹等异常。

use serde::Serialize;
use std::collections::HashSet;
use std::fs::{self, File};
use std::io::{self, ErrorKind, Read};
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

const MAX_ZIP_ENTRIES: usize = 20_000;
const MAX_SINGLE_FILE_BYTES: u64 = 256 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED_BYTES: u64 = 1024 * 1024 * 1024;
const MAX_COMPRESSION_RATIO: u64 = 200;
const COMPRESSION_RATIO_MIN_SIZE: u64 = 32 * 1024 * 1024;
const MAX_PATH_DEPTH: usize = 16;
const MAX_ZIP_NAME_LEN: usize = 4096;
const MAX_COMPONENT_CHARS: usize = 255;
const MAX_MANIFEST_BYTES: u64 = 1024 * 1024;

static NEXT_TMP_ID: AtomicU64 = AtomicU64::new(1);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MdzWorkspaceInfo {
    pub work_dir: String,
    pub entry_md_relative: String,
    pub entry_md_path: String,
    pub assets_dir_relative: String,
    pub assets_dir_path: String,
    pub md_file_name: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MdzExtractResult {
    pub work_dir: String,
    pub entry_md_path: String,
    pub entry_md_relative: String,
    pub entry_md_dir_relative: String,
    pub assets_dir_relative: Option<String>,
    pub assets_dir_path: Option<String>,
    pub has_assets: bool,
    pub md_file_name: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MdzPackResult {
    pub output_path: String,
    pub size_bytes: u64,
    pub entry_count: u64,
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn format_io_error(context: &str, err: io::Error) -> String {
    match err.kind() {
        ErrorKind::PermissionDenied => format!("{context}：没有权限（PermissionDenied）"),
        ErrorKind::NotFound => format!("{context}：文件或目录不存在（NotFound）"),
        _ => format!("{context}：{err}"),
    }
}

fn clean_input_path(raw: &str) -> String {
    raw.trim().to_string()
}

fn is_md_file(path: &Path) -> bool {
    path.extension()
        .and_then(|s| s.to_str())
        .map(|s| s.eq_ignore_ascii_case("md"))
        .unwrap_or(false)
}

fn is_windows_reserved_component(part: &str) -> bool {
    let base = part.split('.').next().unwrap_or("").trim().to_uppercase();
    matches!(
        base.as_str(),
        "CON"
            | "PRN"
            | "AUX"
            | "NUL"
            | "COM1"
            | "COM2"
            | "COM3"
            | "COM4"
            | "COM5"
            | "COM6"
            | "COM7"
            | "COM8"
            | "COM9"
            | "LPT1"
            | "LPT2"
            | "LPT3"
            | "LPT4"
            | "LPT5"
            | "LPT6"
            | "LPT7"
            | "LPT8"
            | "LPT9"
    )
}

// 严格解析相对路径：拒绝绝对路径、盘符、..、控制字符、Windows 保留名、过深层级。
// 同时宽容处理 ./、空段和反斜杠。
fn parse_safe_relative_path(raw: &str, context: &str) -> Result<PathBuf, String> {
    let s = raw.trim().replace('\\', "/");
    if s.is_empty() {
        return Err(format!("{context}为空"));
    }
    if s.len() > MAX_ZIP_NAME_LEN {
        return Err(format!("{context}过长"));
    }
    if s.starts_with('/') {
        return Err(format!("{context}不能是绝对路径"));
    }
    if s.len() >= 2 && s.as_bytes()[1] == b':' {
        return Err(format!("{context}包含盘符"));
    }

    let mut out = PathBuf::new();
    let mut depth = 0usize;

    for part in s.split('/') {
        if part.is_empty() || part == "." {
            continue;
        }
        if part == ".." {
            return Err(format!("{context}包含上级路径"));
        }
        if part.contains(':') {
            return Err(format!("{context}包含非法字符"));
        }
        if part.chars().any(|c| c.is_control()) {
            return Err(format!("{context}包含控制字符"));
        }
        if part.chars().count() > MAX_COMPONENT_CHARS {
            return Err(format!("{context}文件名过长"));
        }
        if is_windows_reserved_component(part) {
            return Err(format!("{context}包含系统保留名称"));
        }

        depth += 1;
        if depth > MAX_PATH_DEPTH {
            return Err(format!("{context}目录层级过深"));
        }
        out.push(part);
    }

    if out.as_os_str().is_empty() {
        return Err(format!("{context}无效"));
    }
    Ok(out)
}

fn path_to_slash(path: &Path) -> String {
    path.components()
        .filter_map(|comp| match comp {
            Component::Normal(seg) => Some(seg.to_string_lossy().to_string()),
            _ => None,
        })
        .collect::<Vec<_>>()
        .join("/")
}

fn to_relative_slash(base: &Path, target: &Path) -> Result<String, String> {
    let rel = target
        .strip_prefix(base)
        .map_err(|_| "路径不在工作目录内".to_string())?;
    Ok(path_to_slash(rel))
}

fn path_duplicate_key(path: &Path) -> String {
    let mut parts = Vec::new();
    for comp in path.components() {
        if let Component::Normal(seg) = comp {
            let mut s = seg.to_string_lossy().to_lowercase();
            while s.ends_with(' ') || s.ends_with('.') {
                s.pop();
            }
            parts.push(s);
        }
    }
    parts.join("/")
}

fn is_ignored_component(name: &str) -> bool {
    let lower = name.to_lowercase();
    matches!(
        lower.as_str(),
        ".ds_store" | "thumbs.db" | "desktop.ini" | "__macosx"
    )
}

fn find_root_entry_case_insensitive(
    dir: &Path,
    target_name: &str,
) -> Result<Option<PathBuf>, String> {
    let target = target_name.to_lowercase();
    let entries = fs::read_dir(dir).map_err(|e| format_io_error("读取目录失败", e))?;
    for entry in entries {
        let entry = entry.map_err(|e| format_io_error("遍历目录失败", e))?;
        let name = entry.file_name().to_string_lossy().to_string();
        if name.to_lowercase() == target {
            let p = entry.path();
            let meta =
                fs::symlink_metadata(&p).map_err(|e| format_io_error("读取文件信息失败", e))?;
            if meta.file_type().is_symlink() {
                continue;
            }
            if meta.is_file() {
                return Ok(Some(p));
            }
        }
    }
    Ok(None)
}

fn find_dir_case_insensitive(parent: &Path, target_name: &str) -> Result<Option<PathBuf>, String> {
    let target = target_name.to_lowercase();
    let entries = fs::read_dir(parent).map_err(|e| format_io_error("读取资源目录失败", e))?;
    for entry in entries {
        let entry = entry.map_err(|e| format_io_error("遍历资源目录失败", e))?;
        let name = entry.file_name().to_string_lossy().to_string();
        if name.to_lowercase() == target {
            let p = entry.path();
            let meta =
                fs::symlink_metadata(&p).map_err(|e| format_io_error("读取目录信息失败", e))?;
            if meta.file_type().is_symlink() {
                continue;
            }
            if meta.is_dir() {
                return Ok(Some(p));
            }
        }
    }
    Ok(None)
}

fn collect_md_files(
    dir: &Path,
    recursive: bool,
    out: &mut Vec<PathBuf>,
    depth: usize,
) -> Result<(), String> {
    if depth > MAX_PATH_DEPTH {
        return Ok(());
    }

    let entries = fs::read_dir(dir).map_err(|e| format_io_error("读取目录失败", e))?;
    for entry in entries {
        let entry = entry.map_err(|e| format_io_error("遍历目录失败", e))?;
        let p = entry.path();
        let meta = fs::symlink_metadata(&p).map_err(|e| format_io_error("读取路径信息失败", e))?;

        if meta.file_type().is_symlink() {
            continue;
        }

        let name = entry.file_name().to_string_lossy().to_string();
        if meta.is_dir() {
            if recursive {
                let lower = name.to_lowercase();
                if lower == "__macosx"
                    || lower == "assets"
                    || lower == "images"
                    || lower.ends_with(".assets")
                {
                    continue;
                }
                collect_md_files(&p, true, out, depth + 1)?;
            }
        } else if meta.is_file() && is_md_file(&p) {
            out.push(p);
        }
    }

    Ok(())
}

fn find_entry_md(work_dir: &Path) -> Result<PathBuf, String> {
    // 1. manifest.json -> entryPoint（仅安全范围内采用；无效则继续回退）
    if let Some(manifest_path) = find_root_entry_case_insensitive(work_dir, "manifest.json")? {
        let meta = fs::metadata(&manifest_path)
            .map_err(|e| format_io_error("读取 manifest 信息失败", e))?;
        if meta.len() <= MAX_MANIFEST_BYTES {
            if let Ok(text) = fs::read_to_string(&manifest_path) {
                if let Ok(value) = serde_json::from_str::<serde_json::Value>(&text) {
                    if let Some(entry_point) = value.get("entryPoint").and_then(|v| v.as_str()) {
                        if let Ok(rel) =
                            parse_safe_relative_path(entry_point, "manifest.entryPoint")
                        {
                            let candidate = work_dir.join(&rel);
                            if candidate.is_file() && is_md_file(&candidate) {
                                if let (Ok(wd_c), Ok(cand_c)) =
                                    (fs::canonicalize(work_dir), fs::canonicalize(&candidate))
                                {
                                    if cand_c.starts_with(&wd_c) {
                                        return Ok(candidate);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // 2. index.md
    if let Some(index_md) = find_root_entry_case_insensitive(work_dir, "index.md")? {
        return Ok(index_md);
    }

    // 3. 根目录唯一 .md
    let mut root_mds = Vec::new();
    collect_md_files(work_dir, false, &mut root_mds, 0)?;
    if root_mds.len() == 1 {
        return Ok(root_mds.remove(0));
    }
    if root_mds.len() > 1 {
        return Err("根目录存在多个 Markdown 文档，无法确定入口".to_string());
    }

    // 4. 宽容回退：全包唯一 .md（跳过资源目录）
    let mut all_mds = Vec::new();
    collect_md_files(work_dir, true, &mut all_mds, 0)?;
    if all_mds.len() == 1 {
        return Ok(all_mds.remove(0));
    }
    if all_mds.is_empty() {
        return Err("未找到 Markdown 入口文档".to_string());
    }

    Err("存在多个 Markdown 文档且无 manifest.json/index.md，无法确定入口".to_string())
}

fn find_assets_dir(entry_parent: &Path, entry_md: &Path) -> Result<Option<PathBuf>, String> {
    let stem = entry_md.file_stem().and_then(|s| s.to_str()).unwrap_or("");

    if !stem.is_empty() {
        let target = format!("{stem}.assets");
        if let Some(dir) = find_dir_case_insensitive(entry_parent, &target)? {
            return Ok(Some(dir));
        }
    }

    for name in ["assets", "images"] {
        if let Some(dir) = find_dir_case_insensitive(entry_parent, name)? {
            return Ok(Some(dir));
        }
    }

    Ok(None)
}

fn extract_archive(archive: &mut ZipArchive<File>, work_dir: &Path) -> Result<(), String> {
    let entry_count = archive.len();
    if entry_count == 0 {
        return Err("mdz 包为空".to_string());
    }
    if entry_count > MAX_ZIP_ENTRIES {
        return Err("ZIP 条目数量超出限制".to_string());
    }

    let mut seen_paths: HashSet<String> = HashSet::new();
    let mut actual_total: u64 = 0;

    for i in 0..entry_count {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("读取 ZIP 条目失败: {e}"))?;

        let raw_name = entry.name().to_string();
        if raw_name.len() > MAX_ZIP_NAME_LEN {
            return Err("ZIP 条目路径过长".to_string());
        }

        let safe_path = parse_safe_relative_path(&raw_name, "ZIP 条目路径")?;

        if let Some(mode) = entry.unix_mode() {
            let file_type = mode & 0o170000;
            if file_type == 0o120000 {
                return Err("ZIP 包含符号链接，拒绝解压".to_string());
            }
            if file_type != 0 && file_type != 0o100000 && file_type != 0o040000 {
                return Err("ZIP 包含特殊文件类型，拒绝解压".to_string());
            }
        }

        let key = path_duplicate_key(&safe_path);
        if key.is_empty() {
            return Err("ZIP 条目路径无效".to_string());
        }
        if !seen_paths.insert(key) {
            return Err(format!("ZIP 包含重复或跨平台冲突条目: {raw_name}"));
        }

        let dest = work_dir.join(&safe_path);

        if entry.is_dir() {
            fs::create_dir_all(&dest).map_err(|e| format_io_error("创建解压目录失败", e))?;
            continue;
        }

        let declared_size = entry.size();
        if declared_size > MAX_SINGLE_FILE_BYTES {
            return Err("单个文件解压后超出大小限制".to_string());
        }

        let compressed_size = entry.compressed_size();
        if declared_size >= COMPRESSION_RATIO_MIN_SIZE {
            if compressed_size == 0
                || declared_size / compressed_size.max(1) > MAX_COMPRESSION_RATIO
            {
                return Err("压缩比异常，疑似压缩炸弹，拒绝解压".to_string());
            }
        }

        if let Some(parent) = dest.parent() {
            fs::create_dir_all(parent).map_err(|e| format_io_error("创建解压父目录失败", e))?;
        }

        let mut out = File::create(&dest).map_err(|e| format_io_error("创建解压文件失败", e))?;

        // 实际读取也做硬限制，防止 ZIP 头伪造 size。
        let mut limited = (&mut entry).take(MAX_SINGLE_FILE_BYTES + 1);
        let copied = io::copy(&mut limited, &mut out)
            .map_err(|e| format!("解压条目失败({raw_name}): {e}"))?;

        if copied > MAX_SINGLE_FILE_BYTES {
            return Err("单个文件实际解压大小超出限制".to_string());
        }

        actual_total = actual_total.saturating_add(copied);
        if actual_total > MAX_TOTAL_UNCOMPRESSED_BYTES {
            return Err("解压总大小超出限制".to_string());
        }
    }

    Ok(())
}

fn create_unique_work_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_local_data_dir()
        .map_err(|e| format!("获取本地数据目录失败: {e}"))?
        .join(".mdz_work");

    fs::create_dir_all(&base).map_err(|e| format_io_error("创建 mdz 工作根目录失败", e))?;

    for _ in 0..32 {
        let id = NEXT_TMP_ID.fetch_add(1, Ordering::Relaxed);
        let dir = base.join(format!("mdz-{}-{}-{}", now_ms(), std::process::id(), id));
        match fs::create_dir(&dir) {
            Ok(()) => return Ok(dir),
            Err(e) if e.kind() == ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(format_io_error("创建 mdz 工作目录失败", e)),
        }
    }

    Err("无法创建唯一 mdz 工作目录".to_string())
}

fn sanitize_doc_base_name(raw: &str) -> String {
    let mut s: String = raw
        .trim()
        .chars()
        .map(|c| {
            if matches!(c, '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|') || c.is_control() {
                '_'
            } else {
                c
            }
        })
        .collect();

    s = s.trim_matches(|c| c == '.' || c == ' ').to_string();

    if s.is_empty() || s == "." || s == ".." {
        s = "untitled".to_string();
    }

    if is_windows_reserved_component(&s) {
        s.push_str("_doc");
    }

    const MAX_DOC_NAME_CHARS: usize = 80; // 给 ".assets" 等后缀留足余量
    if s.chars().count() > MAX_DOC_NAME_CHARS {
        s = s.chars().take(MAX_DOC_NAME_CHARS).collect();
        s = s.trim_matches(|c| c == '.' || c == ' ').to_string();
        if s.is_empty() {
            s = "untitled".to_string();
        }
    }

    s
}

fn zip_default_file_options() -> SimpleFileOptions {
    SimpleFileOptions::default()
        .compression_method(CompressionMethod::Deflated)
        .unix_permissions(0o644)
}

fn add_file_to_zip(
    zip: &mut ZipWriter<File>,
    abs_path: &Path,
    zip_name: &str,
    total_bytes: &mut u64,
) -> Result<(), String> {
    let meta =
        fs::symlink_metadata(abs_path).map_err(|e| format_io_error("读取待打包文件信息失败", e))?;

    if meta.file_type().is_symlink() {
        return Err(format!("不允许打包符号链接: {zip_name}"));
    }
    if !meta.is_file() {
        return Err(format!("待打包路径不是文件: {zip_name}"));
    }
    if meta.len() > MAX_SINGLE_FILE_BYTES {
        return Err(format!("文件过大，拒绝打包: {zip_name}"));
    }

    let options = zip_default_file_options();
    zip.start_file(zip_name, options)
        .map_err(|e| format!("写入 ZIP 条目失败({zip_name}): {e}"))?;

    let file = File::open(abs_path).map_err(|e| format_io_error("打开待打包文件失败", e))?;
    let mut limited = file.take(MAX_SINGLE_FILE_BYTES + 1);
    let copied =
        io::copy(&mut limited, zip).map_err(|e| format!("写入 ZIP 数据失败({zip_name}): {e}"))?;

    if copied > MAX_SINGLE_FILE_BYTES {
        return Err(format!("文件读取超出限制: {zip_name}"));
    }

    *total_bytes = total_bytes.saturating_add(copied);
    if *total_bytes > MAX_TOTAL_UNCOMPRESSED_BYTES {
        return Err("打包总大小超出限制".to_string());
    }

    Ok(())
}

fn collect_asset_files(
    dir: &Path,
    work_dir_c: &Path,
    out: &mut Vec<(PathBuf, String)>,
    depth: usize,
) -> Result<(), String> {
    if depth > MAX_PATH_DEPTH {
        return Err("资源目录层级过深".to_string());
    }

    let entries = fs::read_dir(dir).map_err(|e| format_io_error("读取资源目录失败", e))?;
    for entry in entries {
        let entry = entry.map_err(|e| format_io_error("遍历资源目录失败", e))?;
        let name = entry.file_name().to_string_lossy().to_string();

        if is_ignored_component(&name) {
            continue;
        }

        let p = entry.path();
        let meta =
            fs::symlink_metadata(&p).map_err(|e| format_io_error("读取资源文件信息失败", e))?;

        if meta.file_type().is_symlink() {
            return Err(format!("资源目录包含符号链接，拒绝打包: {}", p.display()));
        }

        if meta.is_dir() {
            collect_asset_files(&p, work_dir_c, out, depth + 1)?;
        } else if meta.is_file() {
            let rel = p
                .strip_prefix(work_dir_c)
                .map_err(|_| "资源文件不在工作目录内".to_string())?;
            let zip_name = path_to_slash(rel);
            if !zip_name.is_empty() {
                out.push((p, zip_name));
            }
        }
    }

    Ok(())
}

fn write_mdz_zip(
    tmp_path: &Path,
    work_dir_c: &Path,
    entry_abs: &Path,
    entry_zip_name: &str,
    assets_abs: Option<&Path>,
    assets_zip_prefix: Option<&str>,
) -> Result<u64, String> {
    let file = File::create(tmp_path).map_err(|e| format_io_error("创建临时 mdz 文件失败", e))?;

    let mut zip = ZipWriter::new(file);
    let mut total_bytes: u64 = 0;
    let mut entry_count: u64 = 0;

    add_file_to_zip(&mut zip, entry_abs, entry_zip_name, &mut total_bytes)?;
    entry_count += 1;

    if let (Some(assets_dir), Some(prefix)) = (assets_abs, assets_zip_prefix) {
        let dir_entry = format!("{}/", prefix.trim_end_matches('/'));
        let options = zip_default_file_options();
        zip.add_directory(dir_entry, options)
            .map_err(|e| format!("写入资源目录条目失败: {e}"))?;

        let mut files = Vec::new();
        collect_asset_files(assets_dir, work_dir_c, &mut files, 0)?;
        files.sort_by(|a, b| a.1.cmp(&b.1));

        for (abs_path, zip_name) in files {
            add_file_to_zip(&mut zip, &abs_path, &zip_name, &mut total_bytes)?;
            entry_count += 1;
        }
    }

    zip.finish()
        .map_err(|e| format!("完成 ZIP 写入失败: {e}"))?;

    Ok(entry_count)
}

#[tauri::command]
pub fn mdz_create_workspace(app: AppHandle, base_name: String) -> Result<MdzWorkspaceInfo, String> {
    let name = sanitize_doc_base_name(&base_name);
    let work_dir = create_unique_work_dir(&app)?;

    let entry_md_relative = format!("{name}.md");
    let assets_dir_relative = format!("{name}.assets");

    let entry_md_path = work_dir.join(&entry_md_relative);
    let assets_dir_path = work_dir.join(&assets_dir_relative);

    if let Err(e) = fs::create_dir_all(&assets_dir_path) {
        let _ = fs::remove_dir_all(&work_dir);
        return Err(format_io_error("创建资源目录失败", e));
    }

    if let Err(e) = File::create(&entry_md_path) {
        let _ = fs::remove_dir_all(&work_dir);
        return Err(format_io_error("创建主文档失败", e));
    }

    Ok(MdzWorkspaceInfo {
        work_dir: work_dir.to_string_lossy().to_string(),
        entry_md_relative,
        entry_md_path: entry_md_path.to_string_lossy().to_string(),
        assets_dir_relative,
        assets_dir_path: assets_dir_path.to_string_lossy().to_string(),
        md_file_name: name,
    })
}

#[tauri::command]
pub fn mdz_extract(app: AppHandle, path: String) -> Result<MdzExtractResult, String> {
    let raw_path = clean_input_path(&path);
    if raw_path.is_empty() {
        return Err("mdz 文件路径为空".to_string());
    }

    let mdz_path = PathBuf::from(&raw_path);
    let meta = fs::metadata(&mdz_path).map_err(|e| format_io_error("读取 mdz 文件信息失败", e))?;
    if !meta.is_file() {
        return Err("mdz 路径不是文件".to_string());
    }

    let file = File::open(&mdz_path).map_err(|e| format_io_error("打开 mdz 文件失败", e))?;
    let mut archive = ZipArchive::new(file).map_err(|e| format!("不是有效的 mdz/ZIP 文件: {e}"))?;

    let work_dir = create_unique_work_dir(&app)?;

    let result = (|| -> Result<MdzExtractResult, String> {
        extract_archive(&mut archive, &work_dir)?;

        let entry = find_entry_md(&work_dir)?;

        let wd_c =
            fs::canonicalize(&work_dir).map_err(|e| format_io_error("解析工作目录失败", e))?;
        let entry_c =
            fs::canonicalize(&entry).map_err(|e| format_io_error("解析入口文档失败", e))?;

        if !entry_c.starts_with(&wd_c) {
            return Err("入口文档路径越界".to_string());
        }

        let entry_parent = entry
            .parent()
            .ok_or_else(|| "入口文档没有父目录".to_string())?;

        let entry_md_relative = to_relative_slash(&work_dir, &entry)?;
        let entry_md_dir_relative = to_relative_slash(&work_dir, entry_parent)?;

        let md_file_name = entry
            .file_name()
            .and_then(|s| s.to_str())
            .map(|s| s.to_string())
            .ok_or_else(|| "入口文档文件名无效".to_string())?;

        let assets_opt = find_assets_dir(entry_parent, &entry)?;
        let (assets_dir_relative, assets_dir_path, has_assets) = if let Some(assets) = assets_opt {
            let assets_c =
                fs::canonicalize(&assets).map_err(|e| format_io_error("解析资源目录失败", e))?;
            if !assets_c.starts_with(&wd_c) {
                return Err("资源目录路径越界".to_string());
            }
            let rel = to_relative_slash(&work_dir, &assets)?;
            (Some(rel), Some(assets.to_string_lossy().to_string()), true)
        } else {
            (None, None, false)
        };

        Ok(MdzExtractResult {
            work_dir: work_dir.to_string_lossy().to_string(),
            entry_md_path: entry.to_string_lossy().to_string(),
            entry_md_relative,
            entry_md_dir_relative,
            assets_dir_relative,
            assets_dir_path,
            has_assets,
            md_file_name,
        })
    })();

    if result.is_err() {
        let _ = fs::remove_dir_all(&work_dir);
    }

    result
}

#[tauri::command]
pub fn mdz_pack(
    work_dir: String,
    entry_md_relative: String,
    assets_dir_relative: Option<String>,
    output_path: String,
) -> Result<MdzPackResult, String> {
    let work_dir_raw = clean_input_path(&work_dir);
    if work_dir_raw.is_empty() {
        return Err("mdz 工作目录为空".to_string());
    }

    let work_dir_path = PathBuf::from(&work_dir_raw);
    if !work_dir_path.is_dir() {
        return Err("mdz 工作目录不存在或不是目录".to_string());
    }

    let work_dir_c =
        fs::canonicalize(&work_dir_path).map_err(|e| format_io_error("解析工作目录失败", e))?;

    let entry_rel_path = parse_safe_relative_path(entry_md_relative.trim(), "入口文档路径")?;
    if !is_md_file(&entry_rel_path) {
        return Err("入口文档必须是 .md 文件".to_string());
    }

    let entry_abs = work_dir_c.join(&entry_rel_path);
    let entry_meta =
        fs::symlink_metadata(&entry_abs).map_err(|e| format_io_error("读取入口文档失败", e))?;
    if entry_meta.file_type().is_symlink() {
        return Err("入口文档不能是符号链接".to_string());
    }
    if !entry_meta.is_file() {
        return Err("入口文档不存在或不是文件".to_string());
    }

    let entry_abs_c =
        fs::canonicalize(&entry_abs).map_err(|e| format_io_error("解析入口文档失败", e))?;
    if !entry_abs_c.starts_with(&work_dir_c) {
        return Err("入口文档路径越界".to_string());
    }

    let entry_zip_name = to_relative_slash(&work_dir_c, &entry_abs_c)?;
    if entry_zip_name.is_empty() {
        return Err("入口文档路径无效".to_string());
    }

    let assets_opt = assets_dir_relative
        .as_deref()
        .map(|s| s.trim())
        .filter(|s| !s.is_empty());

    let mut assets_abs_c_opt: Option<PathBuf> = None;
    let mut assets_zip_prefix_opt: Option<String> = None;

    if let Some(assets_rel_raw) = assets_opt {
        let assets_rel_path = parse_safe_relative_path(assets_rel_raw, "资源目录路径")?;
        let assets_abs = work_dir_c.join(&assets_rel_path);

        let meta = fs::symlink_metadata(&assets_abs)
            .map_err(|e| format_io_error("读取资源目录失败", e))?;
        if meta.file_type().is_symlink() {
            return Err("资源目录不能是符号链接".to_string());
        }
        if !meta.is_dir() {
            return Err("资源目录不存在或不是目录".to_string());
        }

        let assets_abs_c =
            fs::canonicalize(&assets_abs).map_err(|e| format_io_error("解析资源目录失败", e))?;
        if !assets_abs_c.starts_with(&work_dir_c) {
            return Err("资源目录路径越界".to_string());
        }

        let prefix = to_relative_slash(&work_dir_c, &assets_abs_c)?;
        if prefix.is_empty() {
            return Err("资源目录路径无效".to_string());
        }

        assets_abs_c_opt = Some(assets_abs_c);
        assets_zip_prefix_opt = Some(prefix);
    }

    let output_raw = clean_input_path(&output_path);
    if output_raw.is_empty() {
        return Err("输出路径为空".to_string());
    }

    let output = PathBuf::from(&output_raw);
    let ext = output
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_lowercase();
    if ext != "mdz" {
        return Err("mdz 输出文件必须以 .mdz 结尾".to_string());
    }
    if output.exists() && output.is_dir() {
        return Err("输出路径是目录".to_string());
    }

    let parent = output
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .ok_or_else(|| "输出路径缺少父目录".to_string())?;
    if !parent.exists() || !parent.is_dir() {
        return Err("输出目录不存在".to_string());
    }

    let tmp_id = NEXT_TMP_ID.fetch_add(1, Ordering::Relaxed);
    let tmp_name = format!(".mdz-tmp-{}-{}.tmp", now_ms(), tmp_id);
    let tmp_path = parent.join(tmp_name);

    let write_result = write_mdz_zip(
        &tmp_path,
        &work_dir_c,
        &entry_abs_c,
        &entry_zip_name,
        assets_abs_c_opt.as_deref(),
        assets_zip_prefix_opt.as_deref(),
    );

    let entry_count = match write_result {
        Ok(count) => count,
        Err(e) => {
            let _ = fs::remove_file(&tmp_path);
            return Err(e);
        }
    };

    // 替换旧文件前先备份，失败可恢复，避免写坏原 mdz。
    let mut backup_path_opt: Option<PathBuf> = None;
    if output.exists() {
        let backup_id = NEXT_TMP_ID.fetch_add(1, Ordering::Relaxed);
        let backup_path = parent.join(format!(".mdz-backup-{}-{}.tmp", now_ms(), backup_id));
        if let Err(e) = fs::rename(&output, &backup_path) {
            let _ = fs::remove_file(&tmp_path);
            return Err(format_io_error("备份旧 mdz 文件失败", e));
        }
        backup_path_opt = Some(backup_path);
    }

    if let Err(e) = fs::rename(&tmp_path, &output) {
        let _ = fs::remove_file(&tmp_path);
        if let Some(backup) = backup_path_opt {
            let _ = fs::rename(&backup, &output);
        }
        return Err(format_io_error("保存 mdz 文件失败", e));
    }

    if let Some(backup) = backup_path_opt {
        let _ = fs::remove_file(backup);
    }

    let size_bytes = fs::metadata(&output).map(|m| m.len()).unwrap_or(0);

    Ok(MdzPackResult {
        output_path: output.to_string_lossy().to_string(),
        size_bytes,
        entry_count,
    })
}

#[tauri::command]
pub fn mdz_cleanup(app: AppHandle, work_dir: String) -> Result<(), String> {
    let raw = clean_input_path(&work_dir);
    if raw.is_empty() {
        return Ok(());
    }

    let p = PathBuf::from(&raw);
    if !p.exists() {
        return Ok(());
    }

    let meta = fs::symlink_metadata(&p).map_err(|e| format_io_error("读取工作目录信息失败", e))?;
    if meta.file_type().is_symlink() {
        return Err("拒绝清理符号链接目录".to_string());
    }
    if !meta.is_dir() {
        return Err("工作路径不是目录".to_string());
    }

    let base = app
        .path()
        .app_local_data_dir()
        .map_err(|e| format!("获取本地数据目录失败: {e}"))?
        .join(".mdz_work");

    if !base.exists() {
        return Err("mdz 工作目录不在缓存区".to_string());
    }

    let base_c =
        fs::canonicalize(&base).map_err(|e| format_io_error("解析 mdz 工作根目录失败", e))?;
    let p_c = fs::canonicalize(&p).map_err(|e| format_io_error("解析工作目录失败", e))?;

    if p_c == base_c || !p_c.starts_with(&base_c) {
        return Err("拒绝清理非 mdz 缓存工作目录".to_string());
    }

    fs::remove_dir_all(&p_c).map_err(|e| format_io_error("清理 mdz 工作目录失败", e))?;
    Ok(())
}

#[tauri::command]
pub fn mdz_cleanup_stale_workspaces(
    app: AppHandle,
    max_age_hours: Option<u64>,
) -> Result<u64, String> {
    // 默认只清理超过 24 小时的异常残留，避免多实例或刚解压的工作区被误删。
    // 传 Some(0) 可表示清理全部子目录（不建议启动时这样调用）。
    let max_age_secs = max_age_hours.unwrap_or(24).saturating_mul(3600);

    let base = app
        .path()
        .app_local_data_dir()
        .map_err(|e| format!("获取本地数据目录失败: {e}"))?
        .join(".mdz_work");

    if !base.exists() {
        return Ok(0);
    }

    let base_c =
        fs::canonicalize(&base).map_err(|e| format_io_error("解析 mdz 工作根目录失败", e))?;

    let entries = match fs::read_dir(&base_c) {
        Ok(rd) => rd,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(0),
        Err(e) => return Err(format_io_error("读取 mdz 工作根目录失败", e)),
    };

    let now = SystemTime::now();
    let mut removed: u64 = 0;

    for entry in entries {
        let Ok(entry) = entry else {
            continue;
        };

        let path = entry.path();
        let meta = match fs::symlink_metadata(&path) {
            Ok(m) => m,
            Err(_) => continue,
        };

        if meta.file_type().is_symlink() || !meta.is_dir() {
            continue;
        }

        let modified = match meta.modified() {
            Ok(t) => t,
            Err(_) => continue,
        };

        let age_secs = now
            .duration_since(modified)
            .map(|d| d.as_secs())
            .unwrap_or(0);

        if age_secs < max_age_secs {
            continue;
        }

        let Ok(path_c) = fs::canonicalize(&path) else {
            continue;
        };

        if path_c == base_c || !path_c.starts_with(&base_c) {
            continue;
        }

        // Windows 上若目录内文件仍被占用，remove_dir_all 会失败；跳过即可，不中断其他清理。
        if fs::remove_dir_all(&path_c).is_ok() {
            removed += 1;
        }
    }

    Ok(removed)
}
