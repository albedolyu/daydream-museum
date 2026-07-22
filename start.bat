@echo off
cd /d %~dp0
echo [1/3] python deps check...
pip install -q --disable-pip-version-check -r backend\requirements.txt
echo [2/3] frontend deps check...
if not exist frontend\node_modules (pushd frontend & call npm install --no-fund --no-audit & popd)
echo [3/3] starting servers, browser will open http://127.0.0.1:5184 in ~8s
start "daydream-backend" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --port 8702 --reload"
start "daydream-frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 8 /nobreak >nul
start "" http://127.0.0.1:5184
