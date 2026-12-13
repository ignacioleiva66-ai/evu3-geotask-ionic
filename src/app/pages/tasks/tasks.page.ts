import { Component, DestroyRef, OnDestroy, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CameraSource } from '@capacitor/camera';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonTextarea,
  IonTitle,
  IonToolbar
} from '@ionic/angular/standalone';
import { environment } from '@env/environment';
import { MobileTask, TaskAttachment, GeoLocationData } from '../../core/models/task.model';
import { AuthService } from '../../core/services/auth.service';
import { CameraService } from '../../core/services/camera.service';
import { GeolocationService } from '../../core/services/geolocation.service';
import { StorageService } from '../../core/services/storage.service';
import { ApiSyncService } from '../../core/services/api-sync.service';
import { NetworkService } from '../../core/services/network.service';
import { CryptoService } from '../../core/services/crypto.service';
import { DebugLoggerService, TelemetryEntry } from '../../core/services/debug-logger.service';
import { SecurityAuditService, SecurityCheckResult } from '../../core/services/security-audit.service';

@Component({
    selector: 'app-tasks',
    imports: [
        NgIf,
        NgFor,
        FormsModule,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonButtons,
        IonBadge,
        IonButton,
        IonContent,
        IonCard,
        IonCardHeader,
        IonCardTitle,
        IonCardContent,
        IonItem,
        IonInput,
        IonTextarea,
        IonList,
        IonLabel
    ],
    templateUrl: './tasks.page.html',
    styleUrls: ['./tasks.page.scss']
})
export class TasksPage implements OnInit, OnDestroy {
  private readonly destroyRef = inject(DestroyRef);
  private realtimeTimer?: ReturnType<typeof setInterval>;

  tasks: MobileTask[] = [];
  newTitle = '';
  newDescription = '';
  pendingPhoto?: TaskAttachment;
  pendingLocation?: GeoLocationData;
  isOnline = true;
  statusBanner = '';
  errorBanner = '';
  auditResults: SecurityCheckResult[] = [];
  showDebugPanel = false;
  recentLogs: TelemetryEntry[] = [];
  memorySnapshot: { usedJSHeapMB: number | null; totalJSHeapMB: number | null } = {
    usedJSHeapMB: null,
    totalJSHeapMB: null
  };

  constructor(
    private readonly authService: AuthService,
    private readonly cameraService: CameraService,
    private readonly geolocationService: GeolocationService,
    private readonly storageService: StorageService,
    private readonly apiSyncService: ApiSyncService,
    private readonly networkService: NetworkService,
    private readonly cryptoService: CryptoService,
    private readonly securityAuditService: SecurityAuditService,
    private readonly logger: DebugLoggerService,
    private readonly router: Router
  ) {}

  get activeUserEmail(): string {
    return this.authService.activeUser?.email ?? '';
  }

  onTitleInput(event: Event): void {
    const detail = (event as CustomEvent<{ value?: string | null }>).detail;
    this.newTitle = String(detail?.value ?? '');
  }

  onDescInput(event: Event): void {
    const detail = (event as CustomEvent<{ value?: string | null }>).detail;
    this.newDescription = String(detail?.value ?? '');
  }

  async ngOnInit(): Promise<void> {
    this.networkService.isOnline$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(async online => {
        const wasOffline = !this.isOnline;
        this.isOnline = online;
        if (online && wasOffline && this.tasks.some(t => t.syncStatus === 'pending')) {
          await this.safely(() => this.syncAllTasks());
        }
      });

    await this.safely(() => this.loadTasks());

    this.realtimeTimer = setInterval(() => {
      if (this.isOnline && this.tasks.some(t => t.syncStatus === 'pending' || t.syncStatus === 'error')) {
        void this.safely(() => this.syncAllTasks());
      }
    }, environment.realtimeSyncSeconds * 1000);
  }

  ngOnDestroy(): void {
    if (this.realtimeTimer) {
      clearInterval(this.realtimeTimer);
    }
  }

  private refreshDebugTelemetry(): void {
    if (this.showDebugPanel) {
      this.recentLogs = this.logger.getRecentLogs().slice(0, 15);
      this.memorySnapshot = this.logger.getMemorySnapshot();
    }
  }

  toggleDebugPanel(): void {
    this.showDebugPanel = !this.showDebugPanel;
    this.refreshDebugTelemetry();
  }

  private async safely(action: () => Promise<void>): Promise<void> {
    try {
      this.errorBanner = '';
      await action();
    } catch (error) {
      this.errorBanner = error instanceof Error ? error.message : 'Ocurrió un error inesperado';
    } finally {
      this.refreshDebugTelemetry();
    }
  }

  async loadTasks(): Promise<void> {
    const user = this.authService.activeUser;
    if (!user) return;
    this.tasks = await this.storageService.loadUserTasks(user.uid, this.authService.encryptionPassphrase);
  }

  async attachPhoto(): Promise<void> {
    await this.safely(async () => {
      this.pendingPhoto = await this.cameraService.captureTaskPhoto(CameraSource.Prompt);
      this.statusBanner = 'Fotografía capturada y optimizada para la tarea.';
    });
  }

  async attachLocation(): Promise<void> {
    await this.safely(async () => {
      const loc = await this.geolocationService.getCurrentTaskLocation();
      loc.weatherSummary = await this.apiSyncService.fetchLocationWeatherEnrichment(loc.latitude, loc.longitude);
      this.pendingLocation = loc;
      this.statusBanner = `Ubicación GPS adjunta (${loc.latitude}, ${loc.longitude}).`;
    });
  }

  async createTask(): Promise<void> {
    const user = this.authService.activeUser;
    if (!user) return;
    if (!this.newTitle.trim()) {
      this.errorBanner = 'Ingresa un título para la tarea antes de guardar.';
      return;
    }

    await this.safely(async () => {
      const now = new Date().toISOString();
      const task: MobileTask = {
        id: `task-${Date.now()}`,
        userId: user.uid,
        title: this.cryptoService.sanitizeInput(this.newTitle),
        description: this.cryptoService.sanitizeInput(this.newDescription),
        completed: false,
        createdAt: now,
        updatedAt: now,
        photo: this.pendingPhoto,
        location: this.pendingLocation,
        syncStatus: 'pending'
      };

      this.tasks = [task, ...this.tasks];
      this.newTitle = '';
      this.newDescription = '';
      this.pendingPhoto = undefined;
      this.pendingLocation = undefined;

      await this.storageService.saveUserTasks(user.uid, this.authService.encryptionPassphrase, this.tasks);
      this.statusBanner = this.isOnline
        ? 'Tarea guardada y cifrada. Sincronizando con API...'
        : 'Tarea guardada en bóveda cifrada (en cola offline).';

      if (this.isOnline) {
        await this.syncAllTasks();
      }
    });
  }

  async toggleComplete(task: MobileTask): Promise<void> {
    const user = this.authService.activeUser;
    if (!user) return;
    await this.safely(async () => {
      this.tasks = this.tasks.map(t =>
        t.id === task.id
          ? { ...t, completed: !t.completed, updatedAt: new Date().toISOString() }
          : t
      );
      await this.storageService.saveUserTasks(user.uid, this.authService.encryptionPassphrase, this.tasks);
      this.statusBanner = 'Estado de tarea actualizado en bóveda cifrada.';
    });
  }

  async deleteTask(taskId: string): Promise<void> {
    const user = this.authService.activeUser;
    if (!user) return;
    await this.safely(async () => {
      this.tasks = this.tasks.filter(t => t.id !== taskId);
      await this.storageService.saveUserTasks(user.uid, this.authService.encryptionPassphrase, this.tasks);
      this.statusBanner = 'Tarea eliminada de la bóveda cifrada.';
    });
  }

  async syncAllTasks(): Promise<void> {
    const user = this.authService.activeUser;
    if (!user) return;
    this.tasks = await this.apiSyncService.syncPendingTasks(this.tasks, user.token);
    await this.storageService.saveUserTasks(user.uid, this.authService.encryptionPassphrase, this.tasks);
    this.statusBanner = this.isOnline
      ? 'Sincronización con API remota completada.'
      : 'Sin conexión: tareas pendientes conservadas en cola offline.';
  }

  async syncNow(): Promise<void> {
    await this.safely(() => this.syncAllTasks());
  }

  async importFromApi(): Promise<void> {
    const user = this.authService.activeUser;
    if (!user) return;
    await this.safely(async () => {
      const imported = await this.apiSyncService.importExternalTasks(user.uid, 3);
      this.tasks = [...imported, ...this.tasks];
      await this.storageService.saveUserTasks(user.uid, this.authService.encryptionPassphrase, this.tasks);
      this.statusBanner = `${imported.length} tareas importadas desde API externa.`;
    });
  }

  async runSecurityAudit(): Promise<void> {
    await this.safely(async () => {
      this.auditResults = await this.securityAuditService.runAutomatedSecurityAudit();
      this.statusBanner = `Auditoría OWASP completada: ${this.auditResults.filter(r => r.passed).length}/${this.auditResults.length} controles OK.`;
    });
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    this.tasks = [];
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
