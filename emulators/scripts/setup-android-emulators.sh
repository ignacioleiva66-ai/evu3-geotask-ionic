#!/usr/bin/env bash
set -euo pipefail

echo "=== Configurando imágenes de sistema y AVDs multi-versión para EVU3 ==="
sdkmanager --install "system-images;android-30;google_apis;x86_64" "system-images;android-34;google_apis;x86_64"

echo "no" | avdmanager create avd --force   --name "Pixel_4_API_30_Android11"   --package "system-images;android-30;google_apis;x86_64"   --device "pixel_4"

echo "no" | avdmanager create avd --force   --name "Pixel_7_API_34_Android14"   --package "system-images;android-34;google_apis;x86_64"   --device "pixel_7"

echo "AVDs creados exitosamente. Listando dispositivos disponibles:"
emulator -list-avds
