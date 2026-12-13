#!/usr/bin/env bash
set -euo pipefail

PKG="cl.ipss.moviles.evu3.taskmaster"
echo "=== Diagnóstico y Profiling en Emulador para $PKG ==="

echo "--- 1. Uso de Memoria Heap y Gráficos (dumpsys meminfo) ---"
adb shell dumpsys meminfo "$PKG" | head -n 35

echo "--- 2. Filtrando trazas estructuradas [EVU3] y excepciones WebView en Logcat ---"
adb logcat -d -s Chromium:E Capacitor:V SystemWebViewClient:E | tail -n 30

echo "--- 3. Recordatorio de depuración remota WebView ---"
echo "Abrir chrome://inspect/#devices en Google Chrome para inspeccionar DOM, Network y Performance Flamechart."
