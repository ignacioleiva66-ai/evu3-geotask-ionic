import { Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { MobileTask } from '../models/task.model';
import { CryptoService } from './crypto.service';
import { DebugLoggerService } from './debug-logger.service';
import { NetworkService } from './network.service';

@Injectable({ providedIn: 'root' })
export class ApiSyncService {
  constructor(
    private readonly cryptoService: CryptoService,
    private readonly networkService: NetworkService,
    private readonly logger: DebugLoggerService
  ) {}

  /**
   * Sincroniza tareas pendientes hacia el servicio web externo (REST API).
   * Si el dispositivo está offline, mantiene las tareas marcadas como 'pending' en cola.
   */
  async syncPendingTasks(tasks: MobileTask[], authToken: string): Promise<MobileTask[]> {
    if (!this.networkService.isCurrentlyOnline) {
      this.logger.log('WARN', 'ApiSyncService', 'Dispositivo sin conexión: sincronización diferida en cola offline');
      return tasks;
    }

    this.logger.startTimer('api_sync');
    const updatedTasks: MobileTask[] = [];

    for (const task of tasks) {
      if (task.syncStatus === 'synced') {
        updatedTasks.push(task);
        continue;
      }

      try {
        const response = await fetch(`${environment.apiBaseUrl}/todos`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
          },
          body: JSON.stringify({
            title: task.title,
            completed: task.completed,
            userId: 1,
            geo: task.location ? `${task.location.latitude},${task.location.longitude}` : null,
            hasAttachment: Boolean(task.photo)
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status} al sincronizar tarea ${task.id}`);
        }

        const remoteData = await response.json();
        updatedTasks.push({
          ...task,
          syncStatus: 'synced',
          remoteId: remoteData.id ?? Math.floor(Math.random() * 10000),
          updatedAt: new Date().toISOString()
        });
      } catch (error) {
        this.logger.log('ERROR', 'ApiSyncService', 'Fallo al sincronizar tarea con API externa', {
          taskId: task.id,
          error: String(error)
        });
        updatedTasks.push({ ...task, syncStatus: 'error' });
      }
    }

    this.logger.endTimer('api_sync', 'ApiSyncService', 'Ciclo de sincronización remota completado', {
      total: updatedTasks.length
    });
    return updatedTasks;
  }

  /**
   * Importa tareas desde una API externa y sanitiza los campos recibidos antes de incorporarlos.
   */
  async importExternalTasks(userId: string, limit = 5): Promise<MobileTask[]> {
    if (!this.networkService.isCurrentlyOnline) {
      throw new Error('Se requiere conexión a internet para importar tareas externas');
    }

    this.logger.startTimer('api_import');
    const response = await fetch(`${environment.apiBaseUrl}/todos?_limit=${limit}`);
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al importar tareas`);
    }

    const externalItems: Array<{ id: number; title: string; completed: boolean }> = await response.json();
    const now = new Date().toISOString();

    const imported: MobileTask[] = externalItems.map(item => ({
      id: `ext-${item.id}-${Date.now()}`,
      userId,
      title: this.cryptoService.sanitizeInput(item.title),
      description: `Tarea importada desde API externa (ID remoto #${item.id})`,
      completed: Boolean(item.completed),
      createdAt: now,
      updatedAt: now,
      syncStatus: 'imported',
      remoteId: item.id
    }));

    this.logger.endTimer('api_import', 'ApiSyncService', 'Tareas importadas desde API externa', {
      importedCount: imported.length
    });
    return imported;
  }

  /**
   * Obtiene datos meteorológicos adicionales para enriquecer una tarea geolocalizada.
   */
  async fetchLocationWeatherEnrichment(latitude: number, longitude: number): Promise<string> {
    if (!this.networkService.isCurrentlyOnline) {
      return 'Sin conexión (datos climáticos diferidos)';
    }
    try {
      const url = `${environment.weatherEnrichmentUrl}?latitude=${latitude}&longitude=${longitude}&current_weather=true`;
      const res = await fetch(url);
      if (!res.ok) return 'Metadatos externos no disponibles';
      const data = await res.json();
      const temp = data?.current_weather?.temperature;
      const wind = data?.current_weather?.windspeed;
      return temp !== undefined ? `${temp}°C, Viento ${wind} km/h` : 'Clima registrado';
    } catch {
      return 'Metadatos externos no disponibles';
    }
  }
}
