; =====================================================================
; FinchMark Windows 右键菜单与文件图标配置（最终版）
; =====================================================================

!define DEFAULT_CTX_MENU_NAME "Open with FinchMark"
!define FINCHMARK_PROGID_MD  "FinchMark.Markdown"
!define FINCHMARK_PROGID_MDZ "FinchMark.MarkdownZIP"

; ---------- 1. 右键菜单多语言 ----------
LangString CTX_MENU_NAME ${LANG_ENGLISH} "Open with FinchMark"
LangString CTX_MENU_NAME ${LANG_SIMPCHINESE} "使用 FinchMark 打开"
LangString CTX_MENU_NAME ${LANG_TRADCHINESE} "使用 FinchMark 開啟"
LangString CTX_MENU_NAME ${LANG_JAPANESE} "FinchMark で開く"
LangString CTX_MENU_NAME ${LANG_KOREAN} "FinchMark로 열기"
LangString CTX_MENU_NAME ${LANG_FRENCH} "Ouvrir avec FinchMark"
LangString CTX_MENU_NAME ${LANG_GERMAN} "Mit FinchMark öffnen"
LangString CTX_MENU_NAME ${LANG_SPANISH} "Abrir con FinchMark"
LangString CTX_MENU_NAME ${LANG_ITALIAN} "Apri con FinchMark"
LangString CTX_MENU_NAME ${LANG_RUSSIAN} "Открыть в FinchMark"
LangString CTX_MENU_NAME ${LANG_PORTUGUESEBR} "Abrir com FinchMark"
LangString CTX_MENU_NAME ${LANG_POLISH} "Otwórz za pomocą FinchMark"
LangString CTX_MENU_NAME ${LANG_DUTCH} "Openen met FinchMark"
LangString CTX_MENU_NAME ${LANG_TURKISH} "FinchMark ile aç"
LangString CTX_MENU_NAME ${LANG_VIETNAMESE} "Mở bằng FinchMark"
LangString CTX_MENU_NAME ${LANG_THAI} "เปิดด้วย FinchMark"
LangString CTX_MENU_NAME ${LANG_INDONESIAN} "Buka dengan FinchMark"
LangString CTX_MENU_NAME ${LANG_ARABIC} "فتح باستخدام FinchMark"
LangString CTX_MENU_NAME ${LANG_FARSI} "باز کردن با FinchMark"

!ifdef LANG_HINDI
  LangString CTX_MENU_NAME ${LANG_HINDI} "FinchMark के साथ खोलें"
!endif

; ---------- 2. 宏：写入右键菜单（SystemFileAssociations 后备） ----------
!macro FINCHMARK_WRITE_CTX_MENU EXT ICON_FILE
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\${EXT}\shell\FinchMark" "" "$0"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\${EXT}\shell\FinchMark" "Icon" "$INSTDIR\${ICON_FILE},0"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\${EXT}\shell\FinchMark" "Position" "Top"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\${EXT}\shell\FinchMark\command" "" '"$INSTDIR\FinchMark.exe" "%1"'
!macroend

; ---------- 3. 宏：确保 ProgID 存在，并覆盖 DefaultIcon ----------
; 逻辑：
;   - 读取扩展名当前的默认 ProgID；
;   - 若为空，则使用预定义 ProgID 并设为该扩展名的默认值；
;   - 覆盖该 ProgID 的 DefaultIcon 为指定 .ico。
!macro FINCHMARK_ENSURE_PROGID_ICON EXT ICON_FILE DEFAULT_PROGID
  ClearErrors
  ReadRegStr $1 HKCU "Software\Classes\${EXT}" ""
  StrCmp $1 "" 0 progid_exists_${EXT}
    ; 扩展名没有默认 ProgID：使用预定义的，并写入扩展名默认值
    StrCpy $1 "${DEFAULT_PROGID}"
    WriteRegStr HKCU "Software\Classes\${EXT}" "" "$1"
  progid_exists_${EXT}:
    ; 覆盖该 ProgID 的 DefaultIcon
    WriteRegStr HKCU "Software\Classes\$1\DefaultIcon" "" "$INSTDIR\${ICON_FILE},0"
!macroend

; ---------- 4. 安装时写入 ----------
!macro NSIS_HOOK_POSTINSTALL
  StrCpy $0 "$(CTX_MENU_NAME)"
  StrCmp $0 "" 0 +2
    StrCpy $0 "${DEFAULT_CTX_MENU_NAME}"

  ; 右键菜单（保留）
  !insertmacro FINCHMARK_WRITE_CTX_MENU ".md" "markdown.ico"
  !insertmacro FINCHMARK_WRITE_CTX_MENU ".markdown" "markdown.ico"
  !insertmacro FINCHMARK_WRITE_CTX_MENU ".mdz" "markdownZIP.ico"

  ; 覆盖 Tauri 生成的 ProgID 的 DefaultIcon
  !insertmacro FINCHMARK_ENSURE_PROGID_ICON ".md" "markdown.ico" "${FINCHMARK_PROGID_MD}"
  !insertmacro FINCHMARK_ENSURE_PROGID_ICON ".markdown" "markdown.ico" "${FINCHMARK_PROGID_MD}"
  !insertmacro FINCHMARK_ENSURE_PROGID_ICON ".mdz" "markdownZIP.ico" "${FINCHMARK_PROGID_MDZ}"

  ; “打开方式”对话框中 FinchMark 自身的图标
  WriteRegStr HKCU "Software\Classes\Applications\FinchMark.exe\DefaultIcon" "" "$INSTDIR\icon.ico,0"

  ; 刷新资源管理器图标缓存
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend

; ---------- 5. 卸载时清理 ----------
!macro NSIS_HOOK_PREUNINSTALL
  ; 清理右键菜单
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.md\shell\FinchMark"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.markdown\shell\FinchMark"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.mdz\shell\FinchMark"

  ; 清理 Applications 下的 DefaultIcon（若仍指向我们的路径）
  ReadRegStr $1 HKCU "Software\Classes\Applications\FinchMark.exe\DefaultIcon" ""
  StrCmp $1 "$INSTDIR\icon.ico,0" 0 +2
    DeleteRegValue HKCU "Software\Classes\Applications\FinchMark.exe\DefaultIcon" ""

  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend