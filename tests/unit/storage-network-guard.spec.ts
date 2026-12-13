import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { Network } from '@capacitor/network';
import { Preferences } from '@capacitor/preferences';
import { authGuard } from '../../src/app/core/guards/auth.guard';
import { MobileTask } from '../../src/app/core/models/task.model';
import { ApiSyncService } from '../../src/app/core/services/api-sync.service';
import { AuthService } from '../../src/app/core/services/auth.service';
import { CryptoService } from '../../src/app/core/services/crypto.service';
import { DebugLoggerService } from '../../src/app/core/services/debug-logger.service';
import { NetworkService } from '../../src/app/core/services/network.service';
import { StorageService } from '../../src/app/core/services/storage.service';

const memoryStore = new Map<string, string>();
let networkListener: ((s: { connected: boolean; connectionType: string }) => void) | undefined;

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

jest.mock('@capacitor/network', () => ({
  Network: {
    getStatus: jest.fn(),
    addListener: jest.fn((_evt: string, cb: typeof networkListener) => {
      networkListener = cb;
    })
  }
}));

const baseTask = (over: Partial<MobileTask> = {}): MobileTask => ({
  id: 'task-1',
  userId: 'user-a',
  title: 'Tarea',
  description: '',
  completed: false,
  createdAt: '2026-12-11T12:00:00Z',
  updatedAt: '2026-12-11T12:00:00Z',
  syncStatus: 'pending',
  ...over
});

describe('StorageService (integridad y aislamiento multiusuario)', () => {
  let storage: StorageService;

  beforeEach(() => {
    memoryStore.clear();
    storage = new StorageService(new CryptoService(), new DebugLoggerService());
  });

  it('debe devolver lista vacía si el usuario no tiene bóveda', async () => {
    expect(await storage.loadUserTasks('nadie', 'Clave2026x')).toEqual([]);
  });

  it('debe detectar manipulación del texto cifrado (etiqueta GCM)', async () => {
    await storage.saveUserTasks('user-a', 'Clave2026x', [baseTask()]);
    const key = 'EVU3_ENCRYPTED_TASKS_user-a';
    const raw = memoryStore.get(key)!;
    const tampered = raw.slice(0, -4) + (raw.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    memoryStore.set(key, tampered);
    await expect(storage.loadUserTasks('user-a', 'Clave2026x')).rejects.toThrow();
  });

  it('debe descartar tareas de otro usuario y rechazar hashes de integridad alterados', async () => {
    const cryptoService = new CryptoService();
    const key = await cryptoService.deriveUserKey('user-a', 'Clave2026x');
    const foreign = [{ ...baseTask({ userId: 'user-b' }) }];
    memoryStore.set('EVU3_ENCRYPTED_TASKS_user-a', await cryptoService.encryptPayload(JSON.stringify(foreign), key));
    expect(await storage.loadUserTasks('user-a', 'Clave2026x')).toEqual([]);

    const forged = [{ ...baseTask(), integrityHash: 'hash-falso' }];
    memoryStore.set('EVU3_ENCRYPTED_TASKS_user-a', await cryptoService.encryptPayload(JSON.stringify(forged), key));
    await expect(storage.loadUserTasks('user-a', 'Clave2026x')).rejects.toThrow('Integridad comprometida');
  });

  it('debe eliminar la bóveda del usuario', async () => {
    await storage.saveUserTasks('user-a', 'Clave2026x', [baseTask()]);
    await storage.clearUserVault('user-a');
    expect(memoryStore.has('EVU3_ENCRYPTED_TASKS_user-a')).toBe(false);
    expect(Preferences.remove).toHaveBeenCalled();
  });
});

describe('NetworkService (modo offline-first)', () => {
  beforeEach(() => {
    networkListener = undefined;
    jest.clearAllMocks();
  });

  it('debe reflejar los cambios de conectividad reportados por Capacitor', async () => {
    (Network.getStatus as jest.Mock).mockResolvedValue({ connected: true, connectionType: 'wifi' });
    const service = new NetworkService(new DebugLoggerService());
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(service.isCurrentlyOnline).toBe(true);

    networkListener?.({ connected: false, connectionType: 'none' });
    expect(service.isCurrentlyOnline).toBe(false);
    networkListener?.({ connected: true, connectionType: 'cellular' });
    expect(service.isCurrentlyOnline).toBe(true);
  });

  it('debe usar navigator.onLine como respaldo si el plugin falla (navegador)', async () => {
    (Network.getStatus as jest.Mock).mockRejectedValue(new Error('no plugin'));
    const service = new NetworkService(new DebugLoggerService());
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(typeof service.isCurrentlyOnline).toBe('boolean');
  });
});

describe('authGuard (protección de rutas)', () => {
  it('debe redirigir a /login cuando no hay sesión y permitir el paso con sesión válida', () => {
    const auth = { isAuthenticated: jest.fn().mockReturnValue(false) };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }]
    });

    const denied = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(denied instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(denied as UrlTree)).toBe('/login');

    auth.isAuthenticated.mockReturnValue(true);
    expect(TestBed.runInInjectionContext(() => authGuard({} as never, {} as never))).toBe(true);
  });
});

describe('ApiSyncService (casos de error y enriquecimiento)', () => {
  let service: ApiSyncService;
  let net: { isCurrentlyOnline: boolean };

  beforeEach(() => {
    net = { isCurrentlyOnline: true };
    service = new ApiSyncService(new CryptoService(), net as unknown as NetworkService, new DebugLoggerService());
    global.fetch = jest.fn();
  });

  it('debe marcar la tarea con error si la API responde con fallo HTTP', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false, status: 500 });
    const result = await service.syncPendingTasks([baseTask()], 'token');
    expect(result[0].syncStatus).toBe('error');
  });

  it('no debe reenviar tareas ya sincronizadas', async () => {
    const result = await service.syncPendingTasks([baseTask({ syncStatus: 'synced' })], 'token');
    expect(global.fetch).not.toHaveBeenCalled();
    expect(result[0].syncStatus).toBe('synced');
  });

  it('debe exigir conexión para importar y reportar errores HTTP', async () => {
    net.isCurrentlyOnline = false;
    await expect(service.importExternalTasks('u')).rejects.toThrow('Se requiere conexión');
    net.isCurrentlyOnline = true;
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false, status: 503 });
    await expect(service.importExternalTasks('u')).rejects.toThrow('HTTP 503');
  });

  it('debe enriquecer la ubicación con datos meteorológicos y degradar con elegancia', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ current_weather: { temperature: 21.5, windspeed: 9 } })
    });
    expect(await service.fetchLocationWeatherEnrichment(-33.5, -70.7)).toContain('21.5°C');

    (global.fetch as jest.Mock).mockResolvedValue({ ok: false });
    expect(await service.fetchLocationWeatherEnrichment(0, 0)).toContain('no disponibles');

    (global.fetch as jest.Mock).mockRejectedValue(new Error('red'));
    expect(await service.fetchLocationWeatherEnrichment(0, 0)).toContain('no disponibles');

    net.isCurrentlyOnline = false;
    expect(await service.fetchLocationWeatherEnrichment(0, 0)).toContain('Sin conexión');
  });
});

describe('DebugLoggerService (depuración y rendimiento)', () => {
  it('debe registrar trazas, medir tiempos y acotar el buffer a 200 entradas', () => {
    const logger = new DebugLoggerService();
    logger.startTimer('op');
    const ms = logger.endTimer('op', 'Test', 'operación medida');
    expect(ms).toBeGreaterThanOrEqual(0);
    expect(logger.endTimer('inexistente', 'Test', 'sin inicio')).toBe(0);

    for (let i = 0; i < 250; i++) logger.log('DEBUG', 'Test', `msg ${i}`);
    logger.log('ERROR', 'Test', 'falla');
    expect(logger.getRecentLogs().length).toBe(200);
    expect(logger.getRecentLogs()[0].level).toBe('ERROR');
    expect(logger.getMemorySnapshot()).toHaveProperty('usedJSHeapMB');
  });
});
