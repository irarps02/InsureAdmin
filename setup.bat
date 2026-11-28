@echo off
REM ==================================================================
REM  One-step setup for Windows: checks prerequisites and installs all
REM  backend (Maven) and frontend (npm) dependencies.
REM ==================================================================
setlocal
cd /d "%~dp0"
echo.
echo === Insurance Policy and Claims Administration System - setup ===
echo.

where java >nul 2>nul || (echo [ERROR] Java not found. Install JDK 17+ from https://adoptium.net & goto :fail)
where mvn  >nul 2>nul || (echo [ERROR] Maven not found. Install Maven 3.9+ and add its bin folder to PATH. & goto :fail)
where node >nul 2>nul || (echo [ERROR] Node.js not found. Install Node 22.22+ or 24 LTS from https://nodejs.org & goto :fail)
where npm  >nul 2>nul || (echo [ERROR] npm not found. Re-install Node.js. & goto :fail)

echo [OK] Prerequisites found:
java -version 2>&1 | findstr /i "version"
call mvn -v | findstr /i "Apache Maven"
node -v

echo.
echo [1/2] Installing backend dependencies and building the API (Maven)...
call mvn -q -f backend\pom.xml -DskipTests clean package || (echo [ERROR] Maven build failed. & goto :fail)
echo [OK] Backend ready: backend\target\insurance-admin-api.jar

echo.
echo [2/2] Installing frontend dependencies (npm)...
pushd frontend
call npm install || (popd & echo [ERROR] npm install failed. & goto :fail)
popd
echo [OK] Frontend ready.

echo.
echo ================================================================
echo  Setup complete. Make sure MySQL is running, then in two terminals:
echo    1)  cd backend   ^&^&  mvn spring-boot:run
echo    2)  cd frontend  ^&^&  npm start
echo  Open http://localhost:4200
echo ================================================================
exit /b 0

:fail
echo Setup did not complete. See README.md - "Troubleshooting".
exit /b 1
