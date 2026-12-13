import { Injectable } from '@angular/core';
import { Camera, CameraResultType, CameraSource, PermissionStatus } from '@capacitor/camera';
import { TaskAttachment } from '../models/task.model';
import { DebugLoggerService } from './debug-logger.service';

@Injectable({ providedIn: 'root' })
export class CameraService {
  constructor(private readonly logger: DebugLoggerService) {}

  async ensureCameraPermissions(): Promise<boolean> {
    try {
      const status: PermissionStatus = await Camera.checkPermissions();
      if (status.camera === 'granted') {
        return true;
      }
      const requested = await Camera.requestPermissions({ permissions: ['camera', 'photos'] });
      return requested.camera === 'granted' || requested.photos === 'granted';
    } catch (error) {
      this.logger.log('WARN', 'CameraService', 'Fallback permisos cámara en entorno web/emulador', { error: String(error) });
      return true;
    }
  }

  /**
   * Captura una fotografía desde la cámara del dispositivo/emulador con control de resolución
   * y calidad (80%, max 1024px) para evitar desbordamientos de memoria (OOM) en emuladores.
   */
  async captureTaskPhoto(source: CameraSource = CameraSource.Camera): Promise<TaskAttachment> {
    this.logger.startTimer('camera_capture');
    const permitted = await this.ensureCameraPermissions();
    if (!permitted) {
      this.logger.log('ERROR', 'CameraService', 'Permiso de cámara denegado por el usuario');
      throw new Error('Permiso de cámara denegado');
    }

    try {
      const image = await Camera.getPhoto({
        quality: 80,
        width: 1024,
        height: 1024,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source,
        correctOrientation: true
      });

      if (!image.dataUrl) {
        throw new Error('No se obtuvo imagen válida desde el periférico de cámara');
      }

      const attachment: TaskAttachment = {
        dataUrl: image.dataUrl,
        format: (image.format as 'jpeg' | 'png' | 'webp') || 'jpeg',
        capturedAt: Date.now(),
        sizeBytes: Math.round((image.dataUrl.length * 3) / 4)
      };

      this.logger.endTimer('camera_capture', 'CameraService', 'Fotografía capturada y optimizada', {
        format: attachment.format,
        sizeKB: +(attachment.sizeBytes / 1024).toFixed(1)
      });
      return attachment;
    } catch (error) {
      this.logger.log('ERROR', 'CameraService', 'Error al capturar imagen con cámara', { error: String(error) });
      throw error;
    }
  }
}
