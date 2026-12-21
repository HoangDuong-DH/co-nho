$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
node build.mjs
if ($LASTEXITCODE) { throw 'Web build failed' }
& "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /win32icon:dist\brand.ico /out:dist\CoNho.exe /r:dist\Microsoft.Web.WebView2.Core.dll /r:dist\Microsoft.Web.WebView2.WinForms.dll .\src\Window.cs
if ($LASTEXITCODE) { throw 'Windows build failed' }
Get-Item dist\CoNho.exe | Select-Object FullName,Length

