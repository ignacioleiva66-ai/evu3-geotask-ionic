import { Injectable } from '@angular/core';
import { Network } from '@capacitor/network';
import { BehaviorSubject, Observable } from 'rxjs';
import { DebugLoggerService } from './debug-logger.service';

@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly onlineSubject = new BehaviorSubject<boolean>(true);
  public readonly isOnline$: Observable<boolean> = this.onlineSubject.asObservable();

  constructor(private readonly logger: DebugLoggerService) {
    this.initNetworkListener();
  }

  private async initNetworkListener(): Promise<void> {
    try {
      const status = await Network.getStatus();
      this.onlineSubject.next(status.connected);
      Network.addListener('networkStatusChange', nextStatus => {
        this.logger.log('INFO', 'NetworkService', `Cambio de estado de red: ${nextStatus.connected ? 'ONLINE' : 'OFFLINE'}`, {
          connectionType: nextStatus.connectionType
        });
        this.onlineSubject.next(nextStatus.connected);
      });
    } catch {
      this.onlineSubject.next(typeof navigator !== 'undefined' ? navigator.onLine : true);
    }
  }

  get isCurrentlyOnline(): boolean {
    return this.onlineSubject.value;
  }
}
