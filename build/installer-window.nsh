; Draws the installer's progress window as one of YARC's cards (docs/design.md): panel, logo, title
; and a thin accent bar, light or dark like Windows' apps. electron-builder shows its stock window
; and then runs customCheckAppRunning, so that is where it is redrawn.
; Colours are tokens.css's for the default space, blended where a token is see-through.

ManifestDPIAware true

!include "getProcessInfo.nsh"
Var pid

!macro customCheckAppRunning
  ${ifNot} ${Silent}
    !insertmacro drawAsYarcCard
  ${endIf}
  !insertmacro IS_POWERSHELL_AVAILABLE
  !insertmacro _CHECK_APP_RUNNING
!macroend

!define CARD_WIDTH 360
!define CARD_HEIGHT 212
!define CARD_PADDING 32
!define LOGO_SIZE 48
!define BAR_HEIGHT 4

!define PANEL_LIGHT 0xFDFDFE
!define PANEL_DARK 0x1B1B23
!define TEXT_LIGHT 0x1D1B22
!define TEXT_DARK 0xF1EFF6
!define TEXT_2_LIGHT 0x57565B
!define TEXT_2_DARK 0xC2C0C8
; The bar's are in Windows' own order: blue, green, red.
!define ACCENT_LIGHT 0xC35663
!define ACCENT_DARK 0xF99B9F
!define LINE_LIGHT 0xE8E6E7
!define LINE_DARK 0x393232

; The ids of the stock window's parts.
!define STOCK_TITLE 1000
!define STOCK_BAR 1001
!define STOCK_SUBTITLE 1002
!define STOCK_LOGO 1025

; Opacity rather than hiding: electron-builder shows its window itself, a moment before it can be redrawn.
!macro setOpacity ALPHA
  System::Call 'user32::SetWindowLong(p $HWNDPARENT, i -20, i 0x50000)' ; WS_EX_LAYERED, WS_EX_APPWINDOW
  System::Call 'user32::SetLayeredWindowAttributes(p $HWNDPARENT, i 0, i ${ALPHA}, i 2)'
!macroend

!ifndef BUILD_UNINSTALLER
  !define MUI_CUSTOMFUNCTION_GUIINIT hideStockWindow
  Function hideStockWindow
    !insertmacro setOpacity 0
  FunctionEnd
!endif

!macro onScreen LENGTH RESULT
  System::Call 'kernel32::MulDiv(i ${LENGTH}, i $windowsDpi, i 96) i.s'
  Pop ${RESULT}
!macroend

; The stock window is a dialog inside the installer's own, and only the installer's draws SetCtlColors.
; Leaves the part's handle in $1.
!macro takeStockPart ID
  GetDlgItem $1 $HWNDPARENT ${ID}
  ${if} $1 == 0
    GetDlgItem $1 $stockWindow ${ID}
    System::Call 'user32::SetParent(p r1, p $HWNDPARENT)'
  ${endIf}
!macroend

; Leaves the part's handle in $1.
!macro placePart ID TOP WIDTH HEIGHT
  !insertmacro takeStockPart ${ID}
  IntOp $2 ${CARD_WIDTH} - ${WIDTH}
  IntOp $2 $2 / 2
  !insertmacro onScreen $2 $2
  !insertmacro onScreen ${TOP} $3
  !insertmacro onScreen ${WIDTH} $4
  !insertmacro onScreen ${HEIGHT} $5
  System::Call 'user32::SetWindowPos(p r1, p 0, i r2, i r3, i r4, i r5, i 0x24)'
!macroend

; SetCtlColors only takes colours known when the installer is built.
!macro paint PART TEXT_COLOR
  ${if} $isDark == 1
    SetCtlColors ${PART} ${${TEXT_COLOR}_DARK} ${PANEL_DARK}
  ${else}
    SetCtlColors ${PART} ${${TEXT_COLOR}_LIGHT} ${PANEL_LIGHT}
  ${endIf}
!macroend

!macro placeText ID TOP HEIGHT TYPE_SIZE WEIGHT COLOR TEXT
  !insertmacro placePart ${ID} ${TOP} ${CARD_WIDTH} ${HEIGHT}
  System::Call 'user32::GetWindowLong(p r1, i -16) i.r2'
  IntOp $2 $2 | 0x1 ; SS_CENTER
  System::Call 'user32::SetWindowLong(p r1, i -16, i r2)'
  !insertmacro onScreen ${TYPE_SIZE} $2
  System::Call 'gdi32::CreateFont(i -$2, i 0, i 0, i 0, i ${WEIGHT}, i 0, i 0, i 0, i 1, i 0, i 0, i 5, i 0, t "Segoe UI") p.r2'
  SendMessage $1 ${WM_SETFONT} $2 1
  !insertmacro paint $1 ${COLOR}
  SendMessage $1 ${WM_SETTEXT} 0 "STR:${TEXT}"
!macroend

!macro drawAsYarcCard
  Var /GLOBAL stockWindow
  Var /GLOBAL windowsDpi
  Var /GLOBAL isDark

  System::Call 'user32::GetDC(p 0) p.r1'
  System::Call 'gdi32::GetDeviceCaps(p r1, i 88) i.r2' ; LOGPIXELSX
  System::Call 'user32::ReleaseDC(p 0, p r1)'
  StrCpy $windowsDpi $2

  StrCpy $isDark 0
  ClearErrors
  ReadRegDWORD $1 HKCU "Software\Microsoft\Windows\CurrentVersion\Themes\Personalize" "AppsUseLightTheme"
  ${ifNot} ${Errors}
  ${andIf} $1 == 0
    StrCpy $isDark 1
  ${endIf}
  ClearErrors

  FindWindow $stockWindow "#32770" "" $HWNDPARENT
  FindWindow $stockWindow "#32770" "" $HWNDPARENT $stockWindow

  ; No title bar; Windows 11 rounds the corners and adds the shadow.
  System::Call 'user32::SetWindowLong(p $HWNDPARENT, i -16, i 0x920A0000)' ; WS_POPUP, WS_VISIBLE, WS_CLIPCHILDREN, WS_SYSMENU, WS_MINIMIZEBOX
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 33, *i 2, i 4)'
  !insertmacro onScreen ${CARD_WIDTH} $4
  !insertmacro onScreen ${CARD_HEIGHT} $5
  System::Call 'user32::GetSystemMetrics(i 0) i.r2'
  System::Call 'user32::GetSystemMetrics(i 1) i.r3'
  IntOp $2 $2 - $4
  IntOp $2 $2 / 2
  IntOp $3 $3 - $5
  IntOp $3 $3 / 2
  System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i r2, i r3, i r4, i r5, i 0x24)'
  !insertmacro paint $HWNDPARENT TEXT

  !insertmacro placePart ${STOCK_LOGO} ${CARD_PADDING} ${LOGO_SIZE} ${LOGO_SIZE}
  !insertmacro paint $1 TEXT
  System::Call 'kernel32::GetModuleHandle(p 0) p.r3'
  System::Call 'comctl32::LoadIconWithScaleDown(p r3, p 103, i r4, i r5, *p .r2)' ; 103: the installer's own icon
  SendMessage $1 0x0170 $2 0 ; STM_SETICON

  ${if} ${isUpdated}
    !insertmacro placeText ${STOCK_TITLE} 92 30 22 700 TEXT "Updating ${PRODUCT_NAME}"
  ${else}
    !insertmacro placeText ${STOCK_TITLE} 92 30 22 700 TEXT "Installing ${PRODUCT_NAME}"
  ${endIf}
  !insertmacro placeText ${STOCK_SUBTITLE} 126 20 14 400 TEXT_2 "It opens by itself when it’s done."

  ShowWindow $stockWindow ${SW_HIDE}

  !insertmacro placePart ${STOCK_BAR} 172 296 ${BAR_HEIGHT}
  System::Call 'uxtheme::SetWindowTheme(p r1, w "", w "")' ; Windows' own bar ignores colours
  System::Call 'user32::SetWindowLong(p r1, i -16, i 0x50000001)' ; PBS_SMOOTH
  System::Call 'user32::SetWindowLong(p r1, i -20, i 0)' ; no sunken edge
  !insertmacro placePart ${STOCK_BAR} 172 296 ${BAR_HEIGHT}
  ${if} $isDark == 1
    SendMessage $1 0x0409 0 ${ACCENT_DARK} ; PBM_SETBARCOLOR
    SendMessage $1 0x2001 0 ${LINE_DARK} ; PBM_SETBKCOLOR
  ${else}
    SendMessage $1 0x0409 0 ${ACCENT_LIGHT}
    SendMessage $1 0x2001 0 ${LINE_LIGHT}
  ${endIf}
  IntOp $2 $4 + 1
  IntOp $3 $5 + 1
  System::Call 'gdi32::CreateRoundRectRgn(i 0, i 0, i r2, i r3, i r5, i r5) p.r2'
  System::Call 'user32::SetWindowRgn(p r1, p r2, i 1)'

  System::Call 'user32::RedrawWindow(p $HWNDPARENT, p 0, p 0, i 0x185)'
  !insertmacro setOpacity 255
!macroend

; $R0: the window of the YARC that was just installed, or 0.
!macro findYarcWindow
  StrCpy $R0 0
  ${do}
    FindWindow $R0 "Chrome_WidgetWin_1" "" 0 $R0
    ${if} $R0 == 0
      ${exitDo}
    ${endIf}
    System::Call 'user32::IsWindowVisible(p R0) i.r1'
    ${if} $1 != 0
      System::Call 'user32::GetWindowThreadProcessId(p R0, *i .r2)'
      System::Call 'kernel32::OpenProcess(i 0x1000, i 0, i r2) p.r3' ; PROCESS_QUERY_LIMITED_INFORMATION
      System::Call 'kernel32::QueryFullProcessImageName(p r3, i 0, t .r4, *i ${NSIS_MAX_STRLEN})'
      System::Call 'kernel32::CloseHandle(p r3)'
      ${if} $4 == $appExe
        ${exitDo}
      ${endIf}
    ${endIf}
  ${loop}
!macroend

; The first start of a new version can take many seconds while Windows scans its files. electron-builder
; closes the window before starting the app, so YARC is opened here and the card stays until its window shows.
!macro openYarcBehindCard
  GetDlgItem $1 $HWNDPARENT ${STOCK_TITLE}
  SendMessage $1 ${WM_SETTEXT} 0 "STR:Opening ${PRODUCT_NAME}"
  StrCpy $1 ""
  ${if} ${isUpdated}
    StrCpy $1 "--updated"
  ${endIf}
  ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"

  ${forEach} $R1 1 300 + 1
    Sleep 200
    !insertmacro findYarcWindow
    ${if} $R0 != 0
      System::Call 'user32::SetForegroundWindow(p R0)' ; only the program in front may pass that on
      ${exitFor}
    ${endIf}
  ${next}
  !insertmacro quitSuccess
!macroend
