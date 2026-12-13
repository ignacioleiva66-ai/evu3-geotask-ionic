export interface GeoLocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  mapUrl: string;
  weatherSummary?: string;
}

export interface TaskAttachment {
  dataUrl: string;
  format: 'jpeg' | 'png' | 'webp';
  capturedAt: number;
  sizeBytes: number;
}

export type SyncStatus = 'synced' | 'pending' | 'error' | 'imported';

export interface MobileTask {
  id: string;
  userId: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
  photo?: TaskAttachment;
  location?: GeoLocationData;
  syncStatus: SyncStatus;
  remoteId?: number;
  integrityHash?: string;
}
