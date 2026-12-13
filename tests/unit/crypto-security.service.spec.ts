import { Preferences } from '@capacitor/preferences';
import { CryptoService } from '../../src/app/core/services/crypto.service';
import { StorageService } from '../../src/app/core/services/storage.service';
import { SecurityAuditService } from '../../src/app/core/services/security-audit.service';
import { DebugLoggerService } from '../../src/app/core/services/debug-logger.service';
import { MobileTask } from '../../src/app/core/models/task.model';

const memoryStore = new Map<string, string>();

jest.mock('@capacitor/preferences', () => ({
  Preferences: {
    set: jest.fn(async ({ key, value }: { key: string; value: string }) => {
      memoryStore.set(key, value);
    }),
    get: jest.fn(async ({ key }: { key: string }) => ({
      value: memoryStore.get(key) ?? null
    })),
    remove: jest.fn(async ({ key }: { key: string }) => {
      memoryStore.delete(key);
    })
  }
}));

describe('Seguridad, Cifrado AES-256-GCM y Auditoría OWASP (Pruebas Automatizadas)', () => {
  let cryptoService: CryptoService;
  let storageService: StorageService;
  let auditService: SecurityAuditService;

  beforeEach(() => {
    memoryStore.clear();
    cryptoService = new CryptoService();
    storageService = new StorageService(cryptoService, new DebugLoggerService());
    auditService = new SecurityAuditService(cryptoService);
  });

  it('debe cifrar tareas con AES-256-GCM sin exponer texto plano en Capacitor Preferences', async () => {
    const sampleTasks: MobileTask[] = [
      {
        id: 'sec-task-1',
        userId: 'user-alpha',
        title: 'Coordenadas confidenciales planta',
        description: 'Acceso restringido sector B',
        completed: false,
        createdAt: '2026-12-11T12:00:00Z',
        updatedAt: '2026-12-11T12:00:00Z',
        syncStatus: 'pending'
      }
    ];

    await storageService.saveUserTasks('user-alpha', 'ClaveSuperSecreta#2026', sampleTasks);
    const rawStored = memoryStore.get('EVU3_ENCRYPTED_TASKS_user-alpha') ?? '';

    expect(rawStored.length).toBeGreaterThan(30);
    expect(rawStored).not.toContain('Coordenadas confidenciales planta');

    const loaded = await storageService.loadUserTasks('user-alpha', 'ClaveSuperSecreta#2026');
    expect(loaded).toHaveLength(1);
    expect(loaded[0].title).toBe('Coordenadas confidenciales planta');
  });

  it('debe impedir que un usuario diferente descifre la bóveda de otro usuario', async () => {
    const sampleTasks: MobileTask[] = [
      {
        id: 'sec-task-2',
        userId: 'user-alpha',
        title: 'Datos privados Alpha',
        description: '',
        completed: false,
        createdAt: '2026-12-11T12:00:00Z',
        updatedAt: '2026-12-11T12:00:00Z',
        syncStatus: 'pending'
      }
    ];

    await storageService.saveUserTasks('user-alpha', 'ClaveAlpha#2026', sampleTasks);
    await expect(
      storageService.loadUserTasks('user-alpha', 'ClaveIncorrectaAtacante')
    ).rejects.toThrow();
  });

  it('debe superar todos los controles de la auditoría automatizada OWASP Mobile', async () => {
    const report = await auditService.runAutomatedSecurityAudit();
    expect(report.length).toBeGreaterThanOrEqual(4);
    expect(report.every(item => item.passed)).toBe(true);
  });
});
