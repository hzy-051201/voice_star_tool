@echo off
chcp 65001 > nul
echo 正在启动：人声识别与星球匹配工具
echo 如果提示缺少依赖，请先运行：pip install -r requirements.txt
python app.py
pause
