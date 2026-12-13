import { ApiSyncService } from '../../src/app/core/services/api-sync.service';
import { CryptoService } from '../../src/app/core/services/crypto.service';
import { DebugLoggerService } from '../../src/app/core/services/debug-logger.service';
import { NetworkService } from '../../src/app/core/services/network.service';
import { MobileTask } from '../../src/app/core/models/task.model';

describe('ApiSyncService (Sincronización Remota, Cola Offline e Importación API)', () => {
  let service: ApiSyncService;
  let mockNetwork: { isCurrentlyOnline: boolean };

  beforeEach(() => {
    mockNetwork = { isCurrentlyOnline: true };
    service = new ApiSyncService(
      new CryptoService(),
      mockNetwork as unknown as NetworkService,
      new DebugLoggerService()
    );
    global.fetch = jest.fn();
  });

  it('debe sincronizar tareas pendientes con la API externa cuando hay conexión', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ id: 201 })
    });

    const pendingTask: MobileTask = {
      id: 't-1',
      userId: 'u-1',
      title: 'Inspección en terreno',
      description: 'Registro con GPS',
      completed: false,
      createdAt: '2026-12-10T10:00:00Z',
      updatedAt: '2026-12-10T10:00:00Z',
      syncStatus: 'pending'
    };

    const result = await service.syncPendingTasks([pendingTask], 'jwt-token-demo');
    expect(result[0].syncStatus).toBe('synced');
    expect(result[0].remoteId).toBe(201);
  });

  it('debe mantener las tareas en cola pending si el emulador está en modo offline', async () => {
    mockNetwork.isCurrentlyOnline = false;
    const pendingTask: MobileTask = {
      id: 't-2',
      userId: 'u-1',
      title: 'Tarea sin red',
      description: '',
      completed: false,
      createdAt: '2026-12-10T10:05:00Z',
      updatedAt: '2026-12-10T10:05:00Z',
      syncStatus: 'pending'
    };

    const result = await service.syncPendingTasks([pendingTask], 'jwt-token-demo');
    expect(global.fetch).not.toHaveBeenCalled();
    expect(result[0].syncStatus).toBe('pending');
  });

  it('debe importar tareas desde API externa y sanitizar payloads maliciosos', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => [
        { id: 1, title: 'Revisar servidor <script>alert(1)</script>', completed: false }
      ]
    });

    const imported = await service.importExternalTasks('user-123', 1);
    expect(imported).toHaveLength(1);
    expect(imported[0].syncStatus).toBe('imported');
    expect(imported[0].title).not.toContain('<script>');
  });
});
