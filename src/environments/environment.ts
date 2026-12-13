// Entorno de DESARROLLO.
// Para usar Firebase Authentication real, pega aquí la configuración de tu proyecto
// (Firebase Console > Configuración del proyecto > Tus apps > App web).
// Si apiKey queda vacío y allowLocalFallback es true, la app usa el modo local cifrado (PBKDF2 + AES-256-GCM).
export const environment = {
  production: false,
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
    pbkdf2Iterations: 100000,
    sessionTimeoutMinutes: 30,
    enforceIntegrityCheck: true
  },
  realtimeSyncSeconds: 30
};
