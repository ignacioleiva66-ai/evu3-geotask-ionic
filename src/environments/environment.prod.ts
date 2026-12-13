// Entorno de PRODUCCIÓN.
// Completa los valores de Firebase para activar Firebase Authentication en la nube.
// Mientras apiKey esté vacío para pruebas en emulador/evaluación académica, allowLocalFallback=true
// permite probar el registro, inicio de sesión y cifrado AES-256-GCM sin bloquear la app.
// En un despliegue productivo final con Firebase configurado, cambia allowLocalFallback a false.
export const environment = {
  production: true,
  allowLocalFallback: true,
  appName: 'TaskMaster Pro EVU3',
  apiBaseUrl: 'https://jsonplaceholder.typicode.com',
  weatherEnrichmentUrl: 'https://api.open-meteo.com/v1/forecast',
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  },
  security: {
    pbkdf2Iterations: 150000,
    sessionTimeoutMinutes: 15,
    enforceIntegrityCheck: true
  },
  realtimeSyncSeconds: 30
};
