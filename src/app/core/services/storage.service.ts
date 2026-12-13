import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { MobileTask } from '../models/task.model';
import { CryptoService } from './crypto.service';
import { DebugLoggerService } from './debug-logger.service';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly storagePrefix = 'EVU3_ENCRYPTED_TASKS_';

  constructor(
    private readonly cryptoService: CryptoService,
    private readonly logger: DebugLoggerService
  ) {}

  /**
   * Guarda la lista de tareas de un usuario de forma cifrada (AES-256-GCM) en Capacitor Preferences
   * garantizando persistencia Offline-First y aislamiento estricto multiusuario.
   */
  async saveUserTasks(userId: string, passphrase: string, tasks: MobileTask[]): Promise<void> {
    this.logger.startTimer('storage_save');
    const key = await this.cryptoService.deriveUserKey(userId, passphrase);

    const tasksWithHashes = await Promise.all(
      tasks.map(async t => ({
        ...t,
        userId,
        integrityHash: await this.cryptoService.computeIntegrityHash(`${t.id}|${t.title}|${t.createdAt}|${userId}`)
      }))
    );

    const serialized = JSON.stringify(tasksWithHashes);
    const encrypted = await this.cryptoService.encryptPayload(serialized, key);

    await Preferences.set({
      key: `${this.storagePrefix}${userId}`,
      value: encrypted
    });
    this.logger.endTimer('storage_save', 'StorageService', 'Tareas persistidas y cifradas localmente', {
      userId,
      count: tasks.length
    });
  }

  /**
   * Recupera, descifra y verifica la integridad SHA-256 de las tareas almacenadas localmente.
   */
  async loadUserTasks(userId: string, passphrase: string): Promise<MobileTask[]> {
    const { value } = await Preferences.get({ key: `${this.storagePrefix}${userId}` });
    if (!value) {
      return [];
    }

    try {
      const key = await this.cryptoService.deriveUserKey(userId, passphrase);
      const decryptedJson = await this.cryptoService.decryptPayload(value, key);
      const parsed: MobileTask[] = JSON.parse(decryptedJson);

      const verified: MobileTask[] = [];
      for (const task of parsed) {
        if (task.userId !== userId) {
          this.logger.log('ERROR', 'StorageService', 'Violación de aislamiento multiusuario detectada', { taskId: task.id });
          continue;
        }
        const expectedHash = await this.cryptoService.computeIntegrityHash(
          `${task.id}|${task.title}|${task.createdAt}|${userId}`
        );
        if (task.integrityHash && task.integrityHash !== expectedHash) {
          this.logger.log('ERROR', 'StorageService', 'Fallo de integridad SHA-256 en tarea almacenada', { taskId: task.id });
          throw new Error(`Integridad comprometida en tarea ${task.id}`);
        }
        verified.push(task);
      }
      return verified;
    } catch (error) {
      this.logger.log('ERROR', 'StorageService', 'Error al descifrar o validar tareas locales', { error: String(error) });
      throw error;
    }
  }

  async clearUserVault(userId: string): Promise<void> {
    await Preferences.remove({ key: `${this.storagePrefix}${userId}` });
  }
}
