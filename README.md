<div align="center">

# TaskMaster Pro (EVU3)

**Aplicación móvil híbrida Offline-First de gestión de tareas en terreno con periféricos nativos, cifrado AES-256-GCM, auditoría OWASP y QA automatizado**

[![Mobile CI/CD & QA](https://img.shields.io/badge/CI%2FCD-GitHub_Actions-2088FF?logo=github-actions&logoColor=white)](.github/workflows/mobile-ci-qa.yml)
[![Ionic](https://img.shields.io/badge/Ionic-8.3-3880FF?logo=ionic&logoColor=white)](https://ionicframework.com/)
[![Angular](https://img.shields.io/badge/Angular-20.3_Standalone-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-6.1-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3_Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Auth-Firebase_Authentication-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Security](https://img.shields.io/badge/Encryption-AES--256--GCM_%2B_PBKDF2-2F855A)](docs/AUDITORIA_SEGURIDAD_OWASP.md)
[![Jest](https://img.shields.io/badge/Jest-36_Tests_%7C_96%25_Stmts-C21325?logo=jest&logoColor=white)](tests/unit/)
[![Appium](https://img.shields.io/badge/Appium_2-WebdriverIO_E2E-662D91?logo=appium&logoColor=white)](tests/appium/)

[Inicio Rápido](#-inicio-rápido) • [Rúbrica EVU3](#-matriz-de-cumplimiento-evu3-100-pts) • [Arquitectura](#-arquitectura-del-sistema) • [Seguridad y Auditoría](#-seguridad-cifrado-y-auditoría-de-dependencias) • [Emuladores y Depuración](#-emuladores-depuración-y-telemetría) • [Pruebas & CI/CD](#-pruebas-automatizadas-y-cicd)

</div>

---

**TaskMaster Pro (EVU3)** amplía la aplicación de gestión de tareas con **Ionic 8**, **Angular 20 (componentes standalone)** y **Capacitor 6**. Integra captura fotográfica nativa, geolocalización GPS con enriquecimiento climático en vivo, sincronización bidireccional **Offline-First** con APIs REST, almacenamiento local cifrado por usuario (**AES-256-GCM**), autenticación multiusuario (**Firebase Authentication** + respaldo local **PBKDF2**), configuración multi-emulador, depuración instrumentada y aseguramiento de calidad continuo con **Jest**, **Appium 2** y **GitHub Actions**.

### Capacidades Clave del Sistema

- **Periféricos Nativos (`CameraService` & `GeolocationService`):** Captura con `@capacitor/camera` (permisos en tiempo de ejecución, redimensionamiento a `1024 px` y compresión JPEG `80 %` anti-OOM) y ubicación con `@capacitor/geolocation` en alta precisión (`10 s`) con *fallback* balanceado (`8 s`), enlace OpenStreetMap y clima desde **Open-Meteo**.
- **Sincronización Offline-First (`ApiSyncService` & `NetworkService`):** Envío `POST /todos` a JSONPlaceholder (`synced` / `error`), retención en cola `pending` sin conexión con reenvío automático al reconectar o cada `30 s`, e importación remota (`GET /todos`) sanitizada y cifrada.
- **Seguridad Multiusuario y Cifrado (`AuthService`, `CryptoService`, `StorageService`):** Firebase Authentication (ID Token JWT) o modo local **PBKDF2-SHA256** con sal aleatoria en emulador, bóveda cifrada por `uid` en `@capacitor/preferences` (**AES-256-GCM** + hash **SHA-256**), sanitización anti-XSS, CSP estricta y verificación en vivo de 4 controles **OWASP Mobile**.
- **Observabilidad y QA Continuo:** Telemetría `PERF` y monitoreo de *JS Heap* (`DebugLoggerService`), perfilamiento ADB, **6 suites Jest (36 pruebas)** y **E2E en Appium 2** integrados en GitHub Actions.

---

## 📋 Información Académica

| Campo | Detalle |
| :--- | :--- |
| **Institución** | Instituto Profesional San Sebastián (IPSS) — Escuela de Ingeniería y Tecnología |
| **Carrera** | Técnico en Programación y Análisis de Sistemas |
| **Asignatura** | Desarrollo de Aplicaciones Móviles (`T3-26-(50)-DESARROLLO DE APLICACIONES MÓVILES-IF206IINF`) |
| **Evaluación** | Evaluación Sumativa Unidad N° 3 — Producto (Ponderación: 30 %, exigencia 60 %) |
| **Docente** | Vicente Alfonso Zapata Concha |
| **Grupo / Integrantes** | **Grupo Spring** — Ignacio Nicolás Leiva Cordero · Daniel Barrera L. · Matías Ramírez P. |
| **App ID Nativo** | `cl.ipss.moviles.evu3.taskmaster` |

---

## 🎯 Matriz de Cumplimiento EVU3 (100 pts)

| Indicador Oficial de la Rúbrica | Puntaje | Evidencia Técnica Implementada |
| :--- | :---: | :--- |
| **1. Configura emuladores para probar aplicaciones móviles en diferentes plataformas y versiones de SO, asegurando la cobertura de múltiples escenarios de uso.** | **30 / 30 pts** | • Perfiles en [`emulators/configs/`](emulators/configs/): **Pixel 4 API 30 (Android 11, 2 GB RAM)**, **Pixel 7 API 34 (Android 14, 4 GB RAM)** e **iPhone 15 (iOS 17.4)**.<br>• Scripts [`setup-android-emulators.sh`](emulators/scripts/setup-android-emulators.sh) y [`simulate-scenarios.sh`](emulators/scripts/simulate-scenarios.sh) para creación de AVDs e inyección ADB de GPS, red UMTS/3G, modo avión y batería al 15 %.<br>• Ejecución real verificada en Android con permisos en tiempo de ejecución, cámara, GPS y cola `pending`/`synced`. |
| **2. Implementa técnicas de depuración, utilizando emuladores para identificar y resolver errores en aplicaciones móviles, mejorando la estabilidad y rendimiento.** | **40 / 40 pts** | • [`DebugLoggerService`](src/app/core/services/debug-logger.service.ts) (`DEBUG`/`INFO`/`WARN`/`ERROR`/`PERF`, `performance.now()`, búfer de 200 trazas, *JS Heap* estable en `9,54 MB`) + `chrome://inspect`, Android Studio Profiler y [`debug-profiler.sh`](emulators/scripts/debug-profiler.sh).<br>• **6 defectos reales resueltos**, incluyendo el error `TS2322` en [`crypto.service.ts`](src/app/core/services/crypto.service.ts#L140) al migrar a **Angular 20** (`Uint8Array<ArrayBuffer>`). |
| **3. Realiza pruebas automatizadas en emuladores para asegurar la calidad continua durante el desarrollo.** | **30 / 30 pts** | • **6 suites Jest** ([`tests/unit/`](tests/unit/)): **36 pruebas aprobadas** con **96 % sentencias**, **82,9 % ramas**, **98,3 % funciones** y **96,05 % líneas** en `src/app/core` tras migrar a Angular 20.<br>• **Suite E2E en Appium 2 + WebdriverIO** ([`task-peripherals.e2e.spec.ts`](tests/appium/task-peripherals.e2e.spec.ts)) alternando `NATIVE_APP` y `WEBVIEW`.<br>• Pipeline CI/CD en [`.github/workflows/mobile-ci-qa.yml`](.github/workflows/mobile-ci-qa.yml). |

---

## 🚀 Inicio Rápido

### Requisitos Previos

| Herramienta | Versión | Uso |
| :--- | :--- | :--- |
| **Node.js & npm** | `20.x LTS` | Angular CLI 20, Ionic CLI, Jest y Capacitor |
| **Java JDK** | Temurin / OpenJDK `17` | Compilación Gradle para Android (`JavaVersion.VERSION_17`) |
| **Android Studio & SDK** | API `30` / API `34` + Emulator | Emulación multi-versión, Android Profiler, Logcat y ADB |
| **Appium 2** *(opcional)* | `2.11+` + `uiautomator2` | Ejecución de pruebas automatizadas E2E en emulador |

### Instalación, Pruebas y Ejecución

```bash
# 1. Clonar el repositorio e instalar dependencias
git clone https://github.com/ignacioleiva66-ai/evu3-geotask-ionic..git
cd evu3-geotask-ionic.
npm install

# 2. Ejecutar pruebas unitarias y reporte de cobertura (36 pruebas)
npm test

# 3. Levantar servidor de desarrollo web (http://localhost:8100)
npm start
```

### Compilar y Abrir en Emulador Android

```bash
npm run build
npx cap sync android
npx cap open android
```

En Android Studio, espera a que finalice **Gradle**, selecciona **Pixel 7 API 34** o **Pixel 4 API 30** y presiona **Run (`Shift + F10`)**.

> [!TIP]
> En la pantalla **Acceso Seguro**, puedes presionar **Rellenar datos de prueba (Emulador)** y luego **Crear cuenta** para inicializar la bóveda cifrada local sin necesidad de credenciales externas de Firebase.

---

## 🏗 Arquitectura del Sistema

![Arquitectura general de TaskMaster Pro EVU3](docs/arquitectura_sistema.png)

```mermaid
flowchart TB
    subgraph UI["Capa de Presentación (Ionic 8 + Angular 20 Standalone)"]
        Login["LoginPage (/login)"]
        Guard["authGuard (CanActivateFn)"]
        Tasks["TasksPage (/tasks)"]
    end

    subgraph Core["Servicios Core (src/app/core/services/)"]
        Auth["AuthService<br/>Firebase Auth / PBKDF2 Local"]
        Crypto["CryptoService<br/>PBKDF2-SHA256 + AES-256-GCM + XSS"]
        Storage["StorageService<br/>Bóveda Cifrada por UID + SHA-256"]
        Camera["CameraService<br/>@capacitor/camera (80%, 1024px)"]
        GPS["GeolocationService<br/>@capacitor/geolocation (10s + Fallback)"]
        Sync["ApiSyncService<br/>POST/GET REST + Clima Open-Meteo"]
        Net["NetworkService<br/>@capacitor/network (isOnline$)"]
        Audit["SecurityAuditService<br/>OWASP Mobile SEC-01 a SEC-04"]
        Debug["DebugLoggerService<br/>PERF Timers + JS Heap"]
    end

    subgraph External["Hardware Nativo, Bóveda Local y APIs Externas"]
        Prefs[("@capacitor/preferences<br/>TaskMasterSecureVault")]
        HW["Cámara & GPS Nativo<br/>Android / iOS"]
        FB["Firebase Authentication<br/>(ID Token JWT)"]
        API["REST API Externa<br/>JSONPlaceholder + Open-Meteo"]
    end

    Login --> Auth
    Auth <--> FB
    Auth --> Guard --> Tasks
    Tasks --> Camera --> HW
    Tasks --> GPS --> HW
    Tasks --> Audit --> Crypto
    Tasks --> Storage --> Crypto --> Prefs
    Tasks --> Sync --> API
    Net --> Sync
    Camera -.-> Debug
    GPS -.-> Debug
    Storage -.-> Debug
    Sync -.-> Debug
```

<details>
<summary><strong>Rutas, Modelos TypeScript y Catálogo de Servicios Core</strong></summary>

#### Rutas ([`src/app/app.routes.ts`](src/app/app.routes.ts))

| Ruta | Componente | Protección | Descripción |
| :--- | :--- | :--- | :--- |
| `/` | Redirección a `/login` | Pública | `AppComponent.ngOnInit()` purga sesiones residuales y bloquea la bóveda al abrir la app. |
| `/login` | `LoginPage` | Pública | Registro/login multiusuario con políticas de clave y botón auxiliar de emulador. |
| `/tasks` | `TasksPage` | `authGuard` | CRUD de tareas cifradas, foto, GPS + clima, sincronización/importación API, auditoría OWASP y visor `PERF`. |

#### Modelos ([`src/app/core/models/`](src/app/core/models/))

- **`AuthUser` (`user.model.ts`):** `uid`, `email`, `displayName`, `provider` (`'firebase' | 'local-emulator'`), `token`, `expiresAt`.
- **`MobileTask` (`task.model.ts`):** `id`, `userId`, `title`, `description`, `completed`, `createdAt`, `updatedAt`, `photo?` (`TaskAttachment`), `location?` (`GeoLocationData` con `mapUrl` y `weatherSummary`), `syncStatus` (`'synced' | 'pending' | 'error' | 'imported'`), `remoteId?`, `integrityHash?` (SHA-256).

#### Servicios ([`src/app/core/services/`](src/app/core/services/))

| Servicio | Responsabilidad Principal |
| :--- | :--- |
| [`auth.service.ts`](src/app/core/services/auth.service.ts) | `register`, `login`, `logout`, `restoreSession`. Firebase Auth (`getIdToken()`) o PBKDF2-SHA256 local con sal aleatoria y `timingSafeEqual`; `sessionPassphrase` solo en memoria. |
| [`crypto.service.ts`](src/app/core/services/crypto.service.ts) | Web Crypto API: `deriveUserKey` (PBKDF2-SHA256), `encryptPayload`/`decryptPayload` (AES-256-GCM, IV 96 bits), `computeIntegrityHash` (SHA-256), `hashPassword` y `sanitizeInput` anti-XSS. |
| [`storage.service.ts`](src/app/core/services/storage.service.ts) | Bóveda cifrada por usuario (`EVU3_ENCRYPTED_TASKS_<uid>`) en `@capacitor/preferences` con validación `task.userId === userId` y verificación SHA-256/GCM. |
| [`camera.service.ts`](src/app/core/services/camera.service.ts) | Permisos dinámicos, selector nativo `CameraSource.Prompt` y compresión a `1024 × 1024 px` / `80 %` (`DataUrl`). |
| [`geolocation.service.ts`](src/app/core/services/geolocation.service.ts) | Alta precisión (`10 s`) con *fallback* balanceado (`8 s`) y construcción de enlace a OpenStreetMap. |
| [`api-sync.service.ts`](src/app/core/services/api-sync.service.ts) | `POST /todos`, cola *offline* `pending`, `importExternalTasks()` (`GET /todos?_limit=3` sanitizado) y `fetchLocationWeatherEnrichment()` con Open-Meteo. |
| [`network.service.ts`](src/app/core/services/network.service.ts) | Monitoreo de `@capacitor/network` (`isOnline$`) para disparar sincronización al recuperar conectividad. |
| [`security-audit.service.ts`](src/app/core/services/security-audit.service.ts) | Evaluación en vivo de los 4 controles OWASP Mobile (`SEC-01` a `SEC-04`). |
| [`debug-logger.service.ts`](src/app/core/services/debug-logger.service.ts) | Trazas `[EVU3][NIVEL][Módulo]`, cronometría `performance.now()`, búfer de 200 eventos y lectura de *JS Heap*. |

</details>

---

## 🔒 Seguridad, Cifrado y Auditoría de Dependencias

### Controles OWASP Mobile Implementados

| Control | Categoría OWASP Mobile | Mecanismo Implementado |
| :--- | :--- | :--- |
| **`SEC-01`** | **M3: Insecure Authentication** | Firebase Auth o PBKDF2-SHA256 local con sal aleatoria, contraseñas ≥ 8 caracteres (letras y números), expiración (30 min dev / 15 min prod), `authGuard` y bóveda bloqueada sin sesión. |
| **`SEC-02`** | **M9: Insecure Data Storage** | **AES-256-GCM** con clave derivada por usuario (**PBKDF2-SHA256**: 100 000 iter. dev / 150 000 prod), IV de 96 bits por escritura y hash **SHA-256** por tarea. |
| **`SEC-03`** | **M4: Input/Output Validation** | Sanitización iterativa (`sanitizeInput`) contra HTML y esquemas `javascript:` / `data:text/html`, escape nativo de Angular y **CSP** (`script-src 'self'`) en [`index.html`](src/index.html). |
| **`SEC-04`** | **M5: Insecure Communication** | Endpoints exclusivamente `https://`, `androidScheme: 'https'` y `cleartext: false` en [`capacitor.config.ts`](capacitor.config.ts). |
| **Hardening** | **M8: Security Misconfiguration** | `android:allowBackup="false"` en [`AndroidManifest.xml`](android/app/src/main/AndroidManifest.xml) y permisos mínimos explícitos. |

### Auditoría de Dependencias y Actualización Angular 18 → 19 → 20

Se registró la línea base inicial en [`audit-antes.json`](audit-antes.json) y se ejecutó la migración controlada mediante `ng update` (de **Angular 18** a **19** y luego a **20.3.36**, con respaldos `.bak` previos y validación completa de *build* y pruebas en cada salto):

| Métrica `npm audit` | Estado Inicial (Angular 18) | Estado Final (Angular 20.3 + TS 5.9.3) | Reducción |
| :--- | :---: | :---: | :---: |
| **Total de vulnerabilidades** | `141` (6 críticas, 53 altas, 71 moderadas, 11 bajas) | `105` (5 críticas, 37 altas, 58 moderadas, 5 bajas) | **−36 vulnerabilidades (−25,5 %)** |
| **En producción (`--omit=dev`)** | `11` (3 moderadas, 8 altas) | `4` (4 altas en cadena `firebase → @grpc/grpc-js`) | **−7 vulnerabilidades (−63,6 %)** |

<details>
<summary><strong>Procedimiento de Pentesting Local vía ADB en Emulador</strong></summary>

El detalle completo está documentado en [`docs/AUDITORIA_SEGURIDAD_OWASP.md`](docs/AUDITORIA_SEGURIDAD_OWASP.md). Para auditar la bóveda cifrada en un emulador Android *debug*:

```bash
adb exec-out run-as cl.ipss.moviles.evu3.taskmaster ls shared_prefs
adb exec-out run-as cl.ipss.moviles.evu3.taskmaster cat shared_prefs/TaskMasterSecureVault.xml
```

1. La clave `EVU3_ENCRYPTED_TASKS_<uid>` almacena exclusivamente texto opaco en **Base64** (sin datos en texto plano).
2. Alterar un carácter del texto cifrado invalida la etiqueta **GCM** y provoca rechazo al descifrar.
3. Al cerrar sesión o reiniciar la app, la contraseña se purga de memoria y `/tasks` redirige a `/login`.

</details>

---

## 📱 Emuladores, Depuración y Telemetría

### Matriz de Dispositivos Virtuales ([`emulators/configs/`](emulators/configs/))

| Perfil | Plataforma y SO | Recursos | Escenarios Cubiertos |
| :--- | :--- | :--- | :--- |
| [`android-api30-android11.json`](emulators/configs/android-api30-android11.json) | **Android 11 (API 30)** — Pixel 4 | 2 GB RAM / 256 MB Heap | Retrocompatibilidad, límite de 2 GB de RAM con cámara y permisos legacy. |
| [`android-api34-android14.json`](emulators/configs/android-api34-android14.json) | **Android 14 (API 34)** — Pixel 7 | 4 GB RAM / 512 MB Heap | Permisos dinámicos (`READ_MEDIA_IMAGES`), cámara virtual, GPS y Appium E2E. |
| [`ios-17-iphone15.json`](emulators/configs/ios-17-iphone15.json) | **iOS 17.4** — iPhone 15 Simulator | `WKWebView` / Keychain | Renderizado WebKit, *Safe Area Insets* y GPX *(requiere macOS con Xcode)*. |

### Scripts de Automatización y Diagnóstico ([`emulators/scripts/`](emulators/scripts/))

- [`setup-android-emulators.sh`](emulators/scripts/setup-android-emulators.sh): Descarga imágenes API 30 / API 34 con `sdkmanager` y crea los AVDs con `avdmanager`.
- [`simulate-scenarios.sh`](emulators/scripts/simulate-scenarios.sh): Inyecta coordenadas GPS (`-33.5106, -70.7573`), degrada la red a **UMTS/3G**, alterna **Modo Avión** y simula **batería al 15 %**.
- [`debug-profiler.sh`](emulators/scripts/debug-profiler.sh): Captura memoria nativa (`adb shell dumpsys meminfo`) y filtra trazas de `Chromium`, `Capacitor` y `WebView` en `logcat`.

<details>
<summary><strong>Telemetría Real en Emulador y 6 Defectos Corregidos (Incluyendo TS2322 en Angular 20)</strong></summary>

#### Métricas Medidas en Emulador Android (`DebugLoggerService`)

| Operación Instrumentada | Resultado Observado |
| :--- | :--- |
| **Memoria JavaScript (`JS Heap`)** | Estable en **`9,54 MB / 9,54 MB`** antes y después de capturar fotos y sincronizar API. |
| **Persistencia cifrada AES-256-GCM (`[PERF][StorageService]`)** | **`52,3 ms` – `168,1 ms`** por ciclo completo de derivación, hash SHA-256 y cifrado. |
| **Importación desde REST API (`[PERF][ApiSyncService]`)** | **`815,8 ms`** (3 tareas importadas, sanitizadas y persistidas). |
| **Geolocalización + Clima (`[PERF][GeolocationService]`)** | Coordenadas `37.421998, -122.084` enriquecidas desde Open-Meteo (`4.5°C, Viento 8.7 km/h`). |

#### Defectos Detectados y Corregidos

| Defecto | Herramienta de Detección | Corrección Implementada |
| :--- | :--- | :--- |
| **Consumo excesivo de RAM al adjuntar fotos** | Android Memory Profiler + `PERF` | Compresión JPEG `80 %` y escala máxima de `1024 px` en `CameraService`. |
| **Espera indefinida de GPS sin señal inicial** | Trazas `WARN` (*timeout*) | *Timeout* de `10 s` en alta precisión + *fallback* automático a precisión balanceada (`8 s`). |
| **Suscripción RxJS y temporizador activos al salir** | Chrome DevTools Memory | `takeUntilDestroyed(this.destroyRef)` + `clearInterval()` en `ngOnDestroy()`. |
| **Bóveda ilegible tras reiniciar sesión** | Pruebas unitarias `Auth`/`Storage` | Contraseña únicamente en memoria; `restoreSession()` bloquea la bóveda y exige login. |
| **Bloqueo CSP de estilos y login sin Firebase en Android** | Pruebas en emulador Android | `inlineCritical: false` en `angular.json` + `allowLocalFallback` cifrado en `environment*.ts`. |
| **Error `TS2322` tras migrar a Angular 20** | `npm run build` + `grep` | En `src/app/core/services/crypto.service.ts` (línea 140), se actualizó el tipo de retorno de `base64ToBytes` de `Uint8Array` a `Uint8Array<ArrayBuffer>` para compatibilidad con `BufferSource` de Web Crypto en TypeScript 5.9.3. |

</details>

---

## 🧪 Pruebas Automatizadas y CI/CD

### Cobertura Unitaria en Jest ([`tests/unit/`](tests/unit/))

Configurada en [`jest.config.js`](jest.config.js) con `jest-preset-angular`, `jsdom` y Web Crypto real de Node.js (umbrales mínimos: `statements >= 80 %`, `lines >= 80 %`, `functions >= 80 %`, `branches >= 70 %`).

- **Resultado tras migración a Angular 20:** **6 suites aprobadas · 36 pruebas en verde**
- **Cobertura en `src/app/core`:** **96 % sentencias · 82,9 % ramas · 98,3 % funciones · 96,05 % líneas**

### Pipeline GitHub Actions ([`.github/workflows/mobile-ci-qa.yml`](.github/workflows/mobile-ci-qa.yml))

1. **`unit-peripherals-security-tests`:** `npm ci`, ejecución de Jest con umbrales de cobertura, `npm run build`, `npm run audit:security` y carga del artefacto `jest-coverage-report`.
2. **`android-emulator-e2e`:** Java 17 + KVM, instalación del driver `uiautomator2`, compilación de `app-debug.apk` (`npm run android:build`) y ejecución de Appium E2E ([`task-peripherals.e2e.spec.ts`](tests/appium/task-peripherals.e2e.spec.ts)) sobre **Pixel 7 Android API 34**.

<details>
<summary><strong>Detalle de Suites Jest, Flujo Appium E2E y Scripts NPM</strong></summary>

| Suite de Prueba | Controles Verificados |
| :--- | :--- |
| [`camera.service.spec.ts`](tests/unit/camera.service.spec.ts) / [`geolocation.service.spec.ts`](tests/unit/geolocation.service.spec.ts) | Captura optimizada (`quality: 80`, `width: 1024`), permisos dinámicos, GPS y *fallback* por *timeout*. |
| [`api-sync.service.spec.ts`](tests/unit/api-sync.service.spec.ts) | Sincronización `POST /todos`, errores HTTP, cola *offline* `pending`, importación `GET /todos` y sanitización `<script>`. |
| [`crypto-security.service.spec.ts`](tests/unit/crypto-security.service.spec.ts) / [`auth.service.spec.ts`](tests/unit/auth.service.spec.ts) | AES-256-GCM, aislamiento por usuario, 4 controles OWASP, Firebase Auth (mocks) y PBKDF2 local. |
| [`storage-network-guard.spec.ts`](tests/unit/storage-network-guard.spec.ts) | Integridad SHA-256/GCM, `NetworkService`, `authGuard`, enriquecimiento climático y `DebugLoggerService`. |
| [`task-peripherals.e2e.spec.ts`](tests/appium/task-peripherals.e2e.spec.ts) | Flujo E2E completo en emulador Android alternando `WEBVIEW` y `NATIVE_APP` (`setGeoLocation`, tarea cifrada, API y Auditoría OWASP). |

#### Scripts Disponibles en [`package.json`](package.json)

| Script | Comando | Propósito |
| :--- | :--- | :--- |
| `npm start` | `ionic serve` | Servidor de desarrollo local con recarga en caliente. |
| `npm run build` | `ng build --configuration production` | Compila bundle optimizado en `www/` (`environment.prod.ts`). |
| `npm run build:dev` | `ng build --configuration development` | Compila con *source maps* habilitados. |
| `npm test` | `jest --coverage` | Ejecuta las 6 suites (36 pruebas) y genera `coverage/`. |
| `npm run test:unit` | `jest tests/unit --verbose` | Ejecuta las pruebas unitarias con detalle por caso. |
| `npm run test:security` | `jest tests/unit/crypto-security... auth...` | Ejecuta pruebas de cifrado AES-256-GCM, OWASP y autenticación. |
| `npm run cap:sync` | `npx cap sync` | Sincroniza `www/` y plugins de Capacitor en Android/iOS. |
| `npm run android:build` | `npm run build && npx cap sync android && ...` | Compila `app-debug.apk` *(en Windows PowerShell usar `.\gradlew.bat assembleDebug`)*. |
| `npm run appium:drivers` | `appium driver install uiautomator2` | Instala el controlador Android de Appium 2. |
| `npm run e2e:android` / `e2e:ios` | `wdio run tests/appium/wdio.*.conf.ts` | Ejecuta la suite E2E en Android o iOS Simulator *(iOS requiere macOS + Xcode)*. |
| `npm run audit:security` | `npm audit --omit=dev --audit-level=critical` | Audita vulnerabilidades críticas en dependencias de producción. |

</details>

---

## 📁 Estructura del Repositorio

<details>
<summary><strong>Ver árbol completo del proyecto</strong></summary>

```text
evu3-geotask-ionic./
├── .github/workflows/mobile-ci-qa.yml       # Pipeline CI/CD (Jest + Build + Appium E2E)
├── android/                                 # Proyecto nativo Android (Capacitor 6 + Gradle)
├── docs/
│   ├── arquitectura_sistema.png             # Diagrama de arquitectura del sistema
│   ├── AUDITORIA_SEGURIDAD_OWASP.md         # Auditoría OWASP Mobile y pentesting ADB
│   ├── EVU3_Ignacio Leiva C., Daniel Barrera L. y Matias Ramirez P. (2).docx
│   ├── EVU3_primera_prueba.docx
│   └── EVU3_prueba.pdf
├── emulators/
│   ├── configs/                             # Perfiles JSON (Android 11, Android 14, iOS 17.4)
│   └── scripts/                             # setup-android-emulators.sh, simulate-scenarios.sh, debug-profiler.sh
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── guards/auth.guard.ts         # Guard funcional de protección de rutas
│   │   │   ├── models/                      # task.model.ts y user.model.ts
│   │   │   └── services/                    # 9 servicios core (Auth, Crypto, Storage, Camera, GPS, etc.)
│   │   ├── pages/                           # LoginPage y TasksPage (standalone)
│   │   └── app.component.ts / app.config.ts / app.routes.ts
│   ├── environments/                        # environment.ts y environment.prod.ts
│   ├── theme/variables.scss                 # Paleta corporativa Ionic 8
│   └── index.html                           # Meta Content-Security-Policy (CSP)
├── tests/
│   ├── unit/                                # 6 suites Jest (36 pruebas)
│   └── appium/                              # Suite E2E Appium + configs Android/iOS
├── angular.json / capacitor.config.ts / jest.config.js / setup-jest.ts
├── audit-antes.json                         # Línea base de auditoría npm antes de Angular 20
└── package.json                             # Angular 20.3.36, TS 5.9.3, Ionic 8.3, Capacitor 6.1
```

</details>

---

## 📌 Limitaciones Técnicas y Documentación Anexa

- **Compilación nativa de iOS:** Los perfiles y configuraciones de iOS ([`ios-17-iphone15.json`](emulators/configs/ios-17-iphone15.json) y [`wdio.ios.conf.ts`](tests/appium/wdio.ios.conf.ts)) están preparados, pero `npx cap add ios` requiere entorno **macOS con Xcode**.
- **Almacenamiento seguro por hardware:** `@capacitor/preferences` cifra los datos mediante **AES-256-GCM**, pero no equivale a un *Keystore/Keychain* de enclave seguro; para despliegues productivos bancarios se recomienda migrar a un plugin nativo respaldado por hardware.
- **API externa de pruebas:** La sincronización remota utiliza **JSONPlaceholder** (`HTTP 201` simulado sin persistencia real en servidor).
- **Dependencias residuales de Firebase:** Las 4 vulnerabilidades altas restantes en producción provienen de `firebase → @grpc/grpc-js`; su remediación requiere actualizar a una versión mayor (`firebase@13`) y validar compatibilidad antes de adoptarla.

### Documentos Incluidos en [`docs/`](docs/)
- [`docs/AUDITORIA_SEGURIDAD_OWASP.md`](docs/AUDITORIA_SEGURIDAD_OWASP.md) — Auditoría OWASP Mobile Top 10 y guía de pentesting ADB.
- [`docs/EVU3_prueba.pdf`](docs/EVU3_prueba.pdf) — Informe técnico EVU3 en PDF.
- [`docs/arquitectura_sistema.png`](docs/arquitectura_sistema.png) — Diagrama de arquitectura del sistema.
