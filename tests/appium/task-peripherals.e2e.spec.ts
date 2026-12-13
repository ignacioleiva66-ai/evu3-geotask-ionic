import { $, browser, driver, expect } from '@wdio/globals';

/**
 * Suite E2E en emulador: registro/login, GPS inyectado por el emulador, tarea cifrada,
 * importación desde API externa y auditoría OWASP embebida.
 * Cada ejecución usa un correo único para no depender de datos previos.
 */
const E2E_EMAIL = process.env['E2E_EMAIL'] ?? `e2e.${Date.now()}@ipss.cl`;
const E2E_PASSWORD = process.env['E2E_PASSWORD'] ?? 'Emulador2026Seg';

async function switchToWebView(): Promise<void> {
  await browser.waitUntil(async () => (await driver.getContexts()).length > 1, {
    timeout: 30000,
    timeoutMsg: 'No apareció el contexto WEBVIEW de la app Capacitor'
  });
  const contexts = await driver.getContexts();
  const webview = contexts.map(c => (typeof c === 'string' ? c : c.id)).find(id => id.startsWith('WEBVIEW'));
  if (!webview) throw new Error('Contexto WEBVIEW no disponible');
  await driver.switchContext(webview);
}

describe('E2E en emulador: autenticación, periféricos (GPS), almacenamiento cifrado, API y auditoría', () => {
  before(async () => {
    await switchToWebView();
  });

  it('debe rechazar una contraseña débil en el registro', async () => {
    await $('#input-email').waitForDisplayed({ timeout: 20000 });
    await $('#input-email input').setValue(E2E_EMAIL);
    await $('#input-password input').setValue('123');
    await $('#btn-register').click();
    await expect($('#login-error')).toBeDisplayed();
  });

  it('debe registrar al usuario y abrir la pantalla de tareas protegida', async () => {
    await $('#input-password input').setValue(E2E_PASSWORD);
    await $('#btn-register').click();
    await expect($('#btn-save-task')).toBeDisplayed();
  });

  it('debe obtener la ubicación GPS simulada por el emulador y adjuntarla', async () => {
    // Comando del emulador (contexto nativo): Maipú, Santiago de Chile
    await driver.switchContext('NATIVE_APP');
    await driver.setGeoLocation({ latitude: -33.5106, longitude: -70.7573, altitude: 520 });
    await switchToWebView();

    await $('#btn-gps').click();
    await expect($('#gps-preview')).toBeDisplayed();
    await expect($('#gps-preview')).toHaveText(expect.stringContaining('-33.5106'));
  });

  it('debe guardar la tarea cifrada y mostrarla en la lista', async () => {
    await $('#task-title input').setValue('Verificación E2E Appium en emulador');
    await $('#btn-save-task').click();
    await expect($('#tasks-list')).toHaveText(expect.stringContaining('Verificación E2E Appium'));
  });

  it('debe importar tareas desde la API externa', async () => {
    await $('#btn-import-api').click();
    await expect($('#status-banner')).toHaveText(expect.stringContaining('importadas'));
  });

  it('debe ejecutar la auditoría OWASP y no reportar controles fallidos', async () => {
    await $('#btn-audit').click();
    await expect($('#audit-results')).toBeDisplayed();
    await expect($('#audit-results')).not.toHaveText(expect.stringContaining('FALLA'));
  });

  it('debe cerrar sesión y volver al login', async () => {
    await $('#btn-logout').click();
    await expect($('#btn-login')).toBeDisplayed();
  });
});
