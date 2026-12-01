!include "MUI2.nsh"
!include "x64.nsh"

!ifndef VERSION
  !error "VERSION must be defined, for example /DVERSION=1.2.1"
!endif

!define PAYLOAD "artifacts\\Ovro-Anywhere-${VERSION}-Windows-x86-x64"

Name "Ovro Anywhere ${VERSION}"
OutFile "artifacts\\Ovro-Anywhere-Setup-${VERSION}-Windows-x64.exe"
InstallDir "$PROGRAMFILES64\\Ovro"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
SetOverwrite on
Unicode true
ManifestDPIAware true

VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Ovro Anywhere"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "FileDescription" "Ovro native Bangla phonetic IME installer"
VIAddVersionKey "LegalCopyright" "Ovro integration 2026; upstream Lekhoni contributors"

!define MUI_ICON "..\\..\\public\\icons\\icon.ico"
!define MUI_UNICON "..\\..\\public\\icons\\icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Install Ovro Anywhere"
!define MUI_WELCOMEPAGE_TEXT "This compact native companion adds Avro-compatible Bangla phonetic typing to compatible Windows applications.$\r$\n$\r$\nIt is an experimental, unsigned integration build. Keep another keyboard enabled and test in a disposable document first."
!define MUI_FINISHPAGE_TITLE "Ovro Anywhere is installed"
!define MUI_FINISHPAGE_TEXT "Press Win+Space and choose Ovro Bangla Phonetic. If it is not listed immediately, sign out and back in once."

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "${PAYLOAD}\\LICENSE"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_LANGUAGE "English"

Var PayloadDir
Var ShareDir
Var SetupResult

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "This single-file installer requires 64-bit Windows. For 32-bit Windows, use the x86/x64 ZIP package and its install.ps1 script instead."
    Abort
  ${EndIf}
FunctionEnd

Section "Install Ovro Anywhere" SEC_MAIN
  InitPluginsDir
  StrCpy $PayloadDir "$PLUGINSDIR\\OvroAnywhere"
  StrCpy $ShareDir "$INSTDIR\\share"

  SetOutPath "$PayloadDir"
  File "${PAYLOAD}\\Ovro-Anywhere-Setup.exe"
  File "${PAYLOAD}\\OVRO.md"
  File "${PAYLOAD}\\UPSTREAM.md"
  File "${PAYLOAD}\\LICENSE"
  File "${PAYLOAD}\\THIRD_PARTY_NOTICES.md"
  File "${PAYLOAD}\\LEKHONI-README.md"
  File "${PAYLOAD}\\RELEASE_CHECKLIST.md"

  SetOutPath "$PayloadDir\\bin"
  File /r "${PAYLOAD}\\bin\\*"
  SetOutPath "$PayloadDir\\source"
  File /r "${PAYLOAD}\\source\\*"
  SetOutPath "$PayloadDir\\third-party-licenses"
  File /r "${PAYLOAD}\\third-party-licenses\\*"

  DetailPrint "Registering the native x86/x64 text service..."
  ExecWait '"$PayloadDir\\Ovro-Anywhere-Setup.exe" --no-pause' $SetupResult
  ${If} $SetupResult != 0
    MessageBox MB_ICONSTOP "Ovro's native registration helper returned exit code $SetupResult. The helper may have rolled back an incomplete installation. Check that no other installer is running, then try again as administrator."
    Abort "Native IME registration failed."
  ${EndIf}

  ; Keep attribution, licenses, documentation, and GPL corresponding source
  ; beside the installed binaries as well as inside this installer.
  CreateDirectory "$ShareDir"
  CreateDirectory "$ShareDir\\source"
  CreateDirectory "$ShareDir\\third-party-licenses"
  CopyFiles "$PayloadDir\\*.md" "$ShareDir"
  CopyFiles "$PayloadDir\\LICENSE" "$ShareDir"
  CopyFiles "$PayloadDir\\source\\*.*" "$ShareDir\\source"
  CopyFiles "$PayloadDir\\third-party-licenses\\*.*" "$ShareDir\\third-party-licenses"
SectionEnd
