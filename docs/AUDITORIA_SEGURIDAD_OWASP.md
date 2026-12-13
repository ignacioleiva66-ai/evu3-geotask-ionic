# Informe de Auditoría de Seguridad (OWASP Mobile Top 10)

**Proyecto:** TaskMaster Pro — Evaluación Unidad 3 (Desarrollo de Aplicaciones Móviles)  
**Institución:** Instituto Profesional San Sebastián (IPSS)  
**Estudiante:** Ignacio Nicolás Leiva Cordero  

## 1. Metodología
La auditoría combinó: (a) revisión estática del código fuente, (b) auditoría automatizada embebida (`SecurityAuditService`, botón *Auditoría OWASP* en la app), (c) pruebas automatizadas de seguridad con Jest (`npm run test:security`) y (d) revisión de dependencias con `npm audit`. El procedimiento de prueba manual sobre el emulador (sección 4) debe ejecutarse y anexarse con evidencia.

## 2. Hallazgos de la revisión y correcciones aplicadas

| # | OWASP | Hallazgo en la versión previa | Corrección aplicada | Verificación |
| - | :--- | :--- | :--- | :--- |
| 1 | M3 Autenticación insegura | `login()` aceptaba cualquier correo con contraseña de 8+ caracteres y fabricaba un "JWT" local falso | Integración real con **Firebase Authentication** (`signInWithEmailAndPassword` / `createUserWithEmailAndPassword`) y uso del ID Token real; modo local solo en desarrollo con PBKDF2 + sal y comparación en tiempo constante | `auth.service.spec.ts` |
| 2 | M1/M9 Credenciales y claves embebidas | Contraseña de prueba precargada en el formulario y clave de cifrado por defecto (`IPSS-DEFAULT-...`) si no había sesión | Formulario vacío; sin clave por defecto: sin sesión la bóveda queda **bloqueada** | `auth.service.spec.ts` |
| 3 | M9 Almacenamiento inseguro | La sesión restaurada no tenía la frase para descifrar la bóveda (datos ilegibles o clave por defecto) | La contraseña solo vive en memoria; al reiniciar la app se exige autenticación y se purga la sesión residual | `auth.service.spec.ts` |
| 4 | M4 Validación de entradas | `sanitizeInput` escapaba HTML (doble escape en pantalla) | Se eliminan etiquetas y esquemas peligrosos (`javascript:`, `data:text/html`) en bucle hasta estabilizar; Angular escapa la salida | `crypto-security.service.spec.ts` |
| 5 | M5 Comunicación insegura | — | `cleartext: false`, solo endpoints `https://` (verificado por `SecurityAuditService`), CSP en `index.html` | auditoría SEC-04 |
| 6 | M8 Configuración insegura | `allowBackup="true"` y permisos no declarados | `allowBackup="false"` y permisos explícitos (cámara, ubicación) en `AndroidManifest.xml` | revisión de manifiesto |
| 7 | M9 Integridad | — | AES-256-GCM (IV aleatorio de 96 bits) + hash SHA-256 por tarea; la alteración del texto cifrado es rechazada | `storage-network-guard.spec.ts` |

## 3. Riesgos residuales (declarados)
- `@capacitor/preferences` **no es un almacén seguro por hardware** (Keychain / Keystore). Los datos van cifrados con AES-256-GCM, pero un cambio recomendable es guardar secretos en un plugin de almacenamiento seguro.
- `npm audit` reporta avisos en Angular 18 (i18n, `HttpClient`) y en módulos de Firebase no utilizados (Firestore/gRPC). La app no usa i18n, `HttpClient` ni Firestore; la mitigación definitiva es migrar a una versión mayor de Angular.
- La clave API web de Firebase no es secreta, pero las reglas de seguridad del proyecto Firebase deben configurarse en la consola.
- La sincronización usa JSONPlaceholder (API de pruebas): no persiste datos reales.

## 4. Procedimiento de prueba de penetración sobre el emulador (a ejecutar y anexar evidencia)
1. Crear una tarea en la app (emulador Android API 34, build *debug*).
2. Intentar extraer el almacenamiento: `adb exec-out run-as cl.ipss.moviles.evu3.taskmaster cat shared_prefs/TaskMasterSecureVault.xml`.
3. Verificar que el valor de `EVU3_ENCRYPTED_TASKS_<uid>` es Base64 opaco (sin el título de la tarea en texto plano).
4. Modificar un carácter del valor, reabrir sesión y comprobar que la app rechaza la bóveda (fallo de la etiqueta GCM).
5. Intentar acceder a `/tasks` sin sesión: `authGuard` debe redirigir a `/login`.

Resultado esperado respaldado por pruebas automatizadas: pasos 3–5 (`storage-network-guard.spec.ts`, `auth.service.spec.ts`).
