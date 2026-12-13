#!/usr/bin/env bash
set -euo pipefail

# Simulación de escenarios de uso reales mediante Android Debug Bridge (ADB)
echo "[1/4] Inyectando coordenadas GPS (Maipú, Santiago, Chile: -33.5106, -70.7573)..."
adb emu geo fix -70.7573 -33.5106

echo "[2/4] Simulando latencia de red móvil 3G (speed gsm / delay umts)..."
adb emu network speed umts
adb emu network delay umts
sleep 2

echo "[3/4] Simulando modo avión / desconexión total (prueba Offline-First)..."
adb shell cmd connectivity airplane-mode enable
sleep 2

echo "[4/4] Restaurando conectividad y simulando batería baja (15%)..."
adb shell cmd connectivity airplane-mode disable
adb emu network speed full
adb emu network delay none
adb emu power capacity 15

echo "Escenarios de hardware y red ejecutados correctamente."
