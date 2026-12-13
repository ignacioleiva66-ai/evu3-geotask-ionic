import { Preferences } from '@capacitor/preferences';
import { AuthService } from '../../src/app/core/services/auth.service';
import { CryptoService } from '../../src/app/core/services/crypto.service';
import { DebugLoggerService } from '../../src/app/core/services/debug-logger.service';

const memoryStore = new Map<string, string>();

jest.mock('@capacitor/preferences', () => ({
  Preferences: {
    set: jest.fn(async ({ key, value }: { key: string; value: string }) => {
      memoryStore.set(key, value);
    }),
    get: jest.fn(async ({ key }: { key: string }) => ({ value: memoryStore.get(key) ?? null })),
    remove: jest.fn(async ({ key }: { key: string }) => {
      memoryStore.delete(key);
    })
  }
}));

jest.mock('firebase/app', () => ({
  getApps: jest.fn(() => []),
  getApp: jest.fn(),
  initializeApp: jest.fn(() => ({ name: 'mock-app' }))
}));

jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(() => ({ name: 'mock-auth' })),
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signOut: jest.fn().mockResolvedValue(undefined)
}));

import * as firebaseAuth from 'firebase/auth';
import { environment } from '../../src/environments/environment';

describe('AuthService (Autenticación Firebase y Control de Sesión)', () => {
  let authService: AuthService;
  const validPass = 'Seguridad2026!';

  beforeEach(() => {
    jest.clearAllMocks();
    memoryStore.clear();
    environment.firebase.apiKey = '';
    environment.firebase.projectId = '';
    environment.allowLocalFallback = true;
    (environment as { production: boolean }).production = false;
    authService = new AuthService(new CryptoService(), new DebugLoggerService());
  });

  describe('modo local de pruebas (sin Firebase configurado)', () => {
    it('debe registrar y autenticar un usuario con contraseña protegida por PBKDF2', async () => {
      await authService.register('Alumno@ipss.cl', validPass);
      await authService.logout();

      const user = await authService.login('alumno@ipss.cl', validPass);
      expect(user.provider).toBe('local-emulator');
      expect(user.email).toBe('alumno@ipss.cl');
      expect(authService.isAuthenticated()).toBe(true);

      const stored = memoryStore.get('EVU3_LOCAL_USERS') ?? '';
      expect(stored).not.toContain(validPass);
    });

    it('debe indicar claramente si no existe cuenta registrada o si la contraseña es incorrecta', async () => {
      await authService.register('alumno@ipss.cl', validPass);
      await authService.logout();

      await expect(authService.login('alumno@ipss.cl', 'OtraClave2026')).rejects.toThrow('Correo o contraseña incorrectos');
      await expect(authService.login('nadie@ipss.cl', validPass)).rejects.toThrow('No existe una cuenta registrada');
      expect(authService.isAuthenticated()).toBe(false);
    });

    it('debe rechazar contraseñas débiles y correos inválidos', async () => {
      await expect(authService.login('alumno@ipss.cl', '12345')).rejects.toThrow();
      await expect(authService.login('alumno@ipss.cl', 'soloLetrasSinNumero')).rejects.toThrow();
      await expect(authService.login('no-es-correo', validPass)).rejects.toThrow('Correo electrónico inválido');
      expect(authService.isAuthenticated()).toBe(false);
    });

    it('no debe permitir registrar dos veces el mismo correo', async () => {
      await authService.register('alumno@ipss.cl', validPass);
      await expect(authService.register('alumno@ipss.cl', validPass)).rejects.toThrow('Ya existe una cuenta');
    });

    it('debe mantener la bóveda bloqueada sin sesión (no existe clave por defecto)', async () => {
      expect(() => authService.encryptionPassphrase).toThrow('Bóveda bloqueada');
      await authService.register('alumno@ipss.cl', validPass);
      expect(authService.encryptionPassphrase).toBe(validPass);
      await authService.logout();
      expect(() => authService.encryptionPassphrase).toThrow('Bóveda bloqueada');
    });

    it('debe invalidar la sesión cuando expira el tiempo de sesión', async () => {
      await authService.register('alumno@ipss.cl', validPass);
      const user = authService.activeUser!;
      (user as { expiresAt: number }).expiresAt = Date.now() - 1000;
      expect(authService.isAuthenticated()).toBe(false);
    });

    it('restoreSession debe exigir nueva autenticación y purgar sesiones residuales', async () => {
      memoryStore.set('EVU3_ACTIVE_SESSION', '{"token":"antiguo"}');
      const restored = await authService.restoreSession();
      expect(restored).toBeNull();
      expect(memoryStore.has('EVU3_ACTIVE_SESSION')).toBe(false);
      expect(authService.isAuthenticated()).toBe(false);
      expect(Preferences.remove).toHaveBeenCalled();
    });
  });

  describe('Firebase Authentication (mock del SDK)', () => {
    beforeEach(() => {
      environment.firebase.apiKey = 'test-api-key';
      environment.firebase.projectId = 'test-project';
    });

    it('debe iniciar sesión con Firebase y usar el ID Token emitido', async () => {
      (firebaseAuth.signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
        user: { uid: 'fb-uid-1', email: 'alumno@ipss.cl', displayName: null, getIdToken: async () => 'firebase-id-token' }
      });

      const user = await authService.login('alumno@ipss.cl', validPass);
      expect(firebaseAuth.signInWithEmailAndPassword).toHaveBeenCalledTimes(1);
      expect(user.provider).toBe('firebase');
      expect(user.uid).toBe('fb-uid-1');
      expect(user.token).toBe('firebase-id-token');
    });

    it('debe crear cuentas con createUserWithEmailAndPassword', async () => {
      (firebaseAuth.createUserWithEmailAndPassword as jest.Mock).mockResolvedValue({
        user: { uid: 'fb-uid-2', email: 'nuevo@ipss.cl', displayName: 'Nuevo', getIdToken: async () => 'tok' }
      });
      const user = await authService.register('nuevo@ipss.cl', validPass);
      expect(user.displayName).toBe('Nuevo');
    });

    it('debe traducir errores de Firebase a mensajes seguros sin filtrar detalles', async () => {
      (firebaseAuth.signInWithEmailAndPassword as jest.Mock).mockRejectedValue({ code: 'auth/invalid-credential' });
      await expect(authService.login('alumno@ipss.cl', validPass)).rejects.toThrow('Correo o contraseña incorrectos');

      (firebaseAuth.signInWithEmailAndPassword as jest.Mock).mockRejectedValue({ code: 'auth/network-request-failed' });
      await expect(authService.login('alumno@ipss.cl', validPass)).rejects.toThrow('Sin conexión');

      (firebaseAuth.createUserWithEmailAndPassword as jest.Mock).mockRejectedValue({ code: 'auth/email-already-in-use' });
      await expect(authService.register('alumno@ipss.cl', validPass)).rejects.toThrow('Ya existe una cuenta');

      (firebaseAuth.signInWithEmailAndPassword as jest.Mock).mockRejectedValue({ code: 'auth/too-many-requests' });
      await expect(authService.login('alumno@ipss.cl', validPass)).rejects.toThrow('Demasiados intentos');

      (firebaseAuth.signInWithEmailAndPassword as jest.Mock).mockRejectedValue({ code: 'otro' });
      await expect(authService.login('alumno@ipss.cl', validPass)).rejects.toThrow('No fue posible autenticar');
    });

    it('debe cerrar la sesión en Firebase al hacer logout', async () => {
      (firebaseAuth.signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
        user: { uid: 'u', email: 'alumno@ipss.cl', displayName: null, getIdToken: async () => 't' }
      });
      await authService.login('alumno@ipss.cl', validPass);
      await authService.logout();
      expect(firebaseAuth.signOut).toHaveBeenCalled();
      expect(authService.isAuthenticated()).toBe(false);
    });
  });

  it('debe bloquear la autenticación en producción si Firebase no está configurado y allowLocalFallback es false', async () => {
    (environment as { production: boolean }).production = true;
    environment.allowLocalFallback = false;
    try {
      await expect(authService.login('alumno@ipss.cl', validPass)).rejects.toThrow('Firebase Authentication no está configurado');
    } finally {
      (environment as { production: boolean }).production = false;
      environment.allowLocalFallback = true;
    }
  });
});
