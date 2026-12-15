@echo off
set "PY=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
if exist "%PY%" (
  "%PY%" "%~dp0etf_ma_ratio.py" %*
) else (
  py "%~dp0etf_ma_ratio.py" %*
)
