import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { webcrypto } from 'node:crypto';

setupZoneTestEnv();

// jsdom no expone Web Crypto completo: se usa la implementación de Node.
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });

// Evita ruido en consola durante las pruebas (los servicios registran trazas estructuradas).
jest.spyOn(console, 'info').mockImplementation(() => undefined);
jest.spyOn(console, 'warn').mockImplementation(() => undefined);
jest.spyOn(console, 'error').mockImplementation(() => undefined);
