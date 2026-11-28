#!/usr/bin/env bash
# ==================================================================
#  One-step setup for macOS / Linux / Git Bash: checks prerequisites
#  and installs all backend (Maven) and frontend (npm) dependencies.
# ==================================================================
set -e
cd "$(dirname "$0")"
echo
echo "=== Insurance Policy and Claims Administration System - setup ==="
echo

need() { command -v "$1" >/dev/null 2>&1 || { echo "[ERROR] $1 not found. $2"; exit 1; }; }
need java "Install JDK 17+ from https://adoptium.net"
need mvn  "Install Maven 3.9+ (brew install maven / sudo apt install maven)"
need node "Install Node 22.22+ or 24 LTS from https://nodejs.org"
need npm  "Re-install Node.js"

echo "[OK] Prerequisites found:"
java -version 2>&1 | head -1
mvn -v | head -1
echo "node $(node -v)"

echo
echo "[1/2] Installing backend dependencies and building the API (Maven)..."
mvn -q -f backend/pom.xml -DskipTests clean package
echo "[OK] Backend ready: backend/target/insurance-admin-api.jar"

echo
echo "[2/2] Installing frontend dependencies (npm)..."
(cd frontend && npm install)
echo "[OK] Frontend ready."

cat <<'EOF'

================================================================
 Setup complete. Make sure MySQL is running, then in two terminals:
   1)  cd backend   && mvn spring-boot:run
   2)  cd frontend  && npm start
 Open http://localhost:4200
================================================================
EOF
