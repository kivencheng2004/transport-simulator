@echo off
setlocal

cd /d "%~dp0"

echo ==========================================
echo   Transport Simulator - Dev Launcher
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js 未安装或未加入 PATH。
  echo 请先安装 Node.js LTS: https://nodejs.org/
  echo.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm 不可用。请检查 Node.js 安装是否完整。
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [INFO] 首次启动，正在安装依赖...
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] 依赖安装失败，请检查网络或 npm 配置。
    pause
    exit /b 1
  )
  echo.
)

echo [INFO] 正在启动开发服务器...
echo [INFO] 启动后通常访问: http://localhost:5173
echo [INFO] 关闭本窗口可停止服务。
echo.

call npm run dev

echo.
echo [INFO] 开发服务器已退出。
pause
