# TaskMaster Pro (EVU3) — Aplicación Móvil Híbrida con Periféricos, APIs, Seguridad y Pruebas Automatizadas

[![Mobile CI/CD & QA](https://img.shields.io/badge/CI%2FCD-GitHub_Actions-2088FF?logo=github-actions&logoColor=white)](.github/workflows/mobile-ci-qa.yml)
[![Ionic](https://img.shields.io/badge/Ionic-8.3-3880FF?logo=ionic&logoColor=white)](https://ionicframework.com/)
[![Angular](https://img.shields.io/badge/Angular-18_Standalone-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-6.1-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![Firebase](https://img.shields.io/badge/Auth-Firebase_Authentication-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Security](https://img.shields.io/badge/Encryption-AES--256--GCM-2F855A)]()
[![Testing](https://img.shields.io/badge/Testing-Jest_36_Tests_%2B_Appium-C21325?logo=jest&logoColor=white)]()

## Información Académica

| Campo | Detalle |
| :--- | :--- |
| **Institución** | Instituto Profesional San Sebastián (IPSS) |
| **Carrera** | Técnico en Programación y Análisis de Sistemas |
| **Asignatura** | Desarrollo de Aplicaciones Móviles (`T3-26-(50)-DESARROLLO DE APLICACIONES MÓVILES-IF206IINF`) |
| **Evaluación** | Evaluación Sumativa Unidad N° 3 — Producto |
| **Docente** | Vicente Alfonso Zapata Concha |
| **Grupo** | Spring |
| **Integrantes** | • Ignacio Nicolás Leiva Cordero<br>• Daniel Barrera L.<br>• Matías Ramírez P. |
| **Repositorio** | [github.com/ignacioleiva66-ai/evu3-taskmaster-ionic](https://github.com/ignacioleiva66-ai/evu3-taskmaster-ionic) |

---

## 1. Descripción General del Proyecto

**TaskMaster Pro (EVU3)** amplía la aplicación móvil híbrida de gestión de tareas desarrollada con **Ionic 8**, **Angular 18 (componentes standalone)** y **Capacitor 6** hacia una arquitectura resiliente **Offline-First**. El sistema integra captura nativa de evidencias con cámara/galería y geolocalización GPS, sincronización bidireccional con servicios web REST externos, almacenamiento local cifrado por usuario, autenticación con **Firebase Authentication** (y respaldo local cifrado PBKDF2 para evaluación en emulador), configuración multi-emulador, depuración instrumentada y pruebas automatizadas con **Jest** y **Appium**.

---

## 2. Funcionalidades Principales Implementadas

1. **Periféricos Nativos (`@capacitor/camera` y `@capacitor/geolocation`):**
   - Captura fotográfica desde cámara o galería (`CameraSource.Prompt`) con control de permisos en tiempo de ejecución y compresión optimizada (**1024 px**, calidad **80 %**) para prevenir desbordamientos de memoria (*Out-Of-Memory*).
   - Geolocalización GPS de alta precisión con tiempo máximo de 10 s, *fallback* automático balanceado (8 s), enlace a OpenStreetMap y enriquecimiento meteorológico mediante **Open-Meteo**.
2. **Sincronización con APIs Externas y Operación Offline-First (`ApiSyncService` y `NetworkService`):**
   - Sincronización `POST /todos` hacia la API REST con cola local en estado `pending` al detectar modo avión / sin red y reenvío automático al reconectar o en ciclo periódico de 30 segundos.
   - Importación remota (`GET /todos`) con sanitización preventiva y operaciones CRUD completas (crear, marcar completada y eliminar) persistidas localmente en `@capacitor/preferences`.
3. **Seguridad, Cifrado AES-256-GCM y Auditoría OWASP (`AuthService`, `CryptoService`, `SecurityAuditService`):**
   - Registro e inicio de sesión con **Firebase Authentication** (o modo local PBKDF2-SHA256 + sal cuando `apiKey` está vacío y `allowLocalFallback` está activo), mensajes claros ante cuenta inexistente o clave incorrecta y protección de rutas mediante `authGuard`.
   - Cifrado autenticado **AES-256-GCM** con derivación **PBKDF2-SHA256**, IV aleatorio de 96 bits y verificación de integridad **SHA-256** por tarea. La contraseña solo vive en memoria; sin sesión, la bóveda permanece bloqueada.
   - Auditoría automatizada **OWASP Mobile Top 10** ejecutable desde la pantalla principal (`SEC-01` a `SEC-04`), `Content-Security-Policy` estricta y `android:allowBackup="false"` en `AndroidManifest.xml`.
4. **Depuración, Emuladores y Pruebas Automatizadas:**
   - Perfiles para **Android 11 (API 30)**, **Android 14 (API 34)** e **iOS 17.4** en `emulators/configs/` y scripts ADB en `emulators/scripts/`.
   - Panel en pantalla **Ver Logs PERF** conectado a `DebugLoggerService` (niveles `DEBUG` a `PERF`, temporizadores `performance.now()` y lectura de *heap* JS).
   - **6 suites en Jest (36 pruebas)** y suite **E2E en Appium 2 + WebdriverIO** integradas en `.github/workflows/mobile-ci-qa.yml`.

---

## 3. Guía Rápida de Ejecución (Windows / Android Studio / GitHub)

```bash
# 1. Instalar dependencias
npm install

# 2. Ejecutar las 6 suites de pruebas automatizadas Jest con cobertura
npm test

# 3. Compilar aplicación web y sincronizar con Android
npm run build
npx cap sync android

# 4. Abrir el proyecto en Android Studio y ejecutar en emulador (Run / Shift+F10)
npx cap open android
```

### Probar la app en el Emulador Android
1. En la pantalla de acceso, escribe un correo y contraseña (mín. 8 caracteres con letras y números) o toca **Rellenar datos de prueba (Emulador)**.
2. Presiona **Crear cuenta** la primera vez (o **Iniciar sesión** si ya creaste la cuenta). Si presionas *Iniciar sesión* con un correo no registrado, la app indicará claramente que la cuenta no existe.
3. En la pantalla de tareas prueba **Capturar Foto**, **Obtener GPS**, **Guardar Tarea**, **Importar API**, **Auditoría OWASP** y **Ver Logs PERF**.
4. Para conectar **Firebase Authentication real**, pega la configuración de tu app web de Firebase Console en `src/environments/environment.ts` y `src/environments/environment.prod.ts` (y cambia `allowLocalFallback` a `false` en producción si deseas exigir Firebase).
