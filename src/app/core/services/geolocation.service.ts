import { Injectable } from '@angular/core';
import { Geolocation, Position } from '@capacitor/geolocation';
import { GeoLocationData } from '../models/task.model';
import { DebugLoggerService } from './debug-logger.service';

@Injectable({ providedIn: 'root' })
export class GeolocationService {
  constructor(private readonly logger: DebugLoggerService) {}

  async ensureLocationPermissions(): Promise<boolean> {
    try {
      const current = await Geolocation.checkPermissions();
      if (current.location === 'granted' || current.coarseLocation === 'granted') {
        return true;
      }
      const requested = await Geolocation.requestPermissions();
      return requested.location === 'granted' || requested.coarseLocation === 'granted';
    } catch (error) {
      this.logger.log('WARN', 'GeolocationService', 'Fallback permisos GPS en entorno navegador', { error: String(error) });
      return true;
    }
  }

  /**
   * Obtiene coordenadas GPS de alta precisión con timeout controlado (10s)
   * y respaldo de baja precisión para entornos de emulador sin señal satelital simulada.
   */
  async getCurrentTaskLocation(): Promise<GeoLocationData> {
    this.logger.startTimer('gps_fix');
    const permitted = await this.ensureLocationPermissions();
    if (!permitted) {
      this.logger.log('ERROR', 'GeolocationService', 'Permiso de geolocalización denegado');
      throw new Error('Permiso de ubicación GPS denegado');
    }

    let position: Position;
    try {
      position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      });
    } catch (highAccError) {
      this.logger.log('WARN', 'GeolocationService', 'Reintentando GPS en modo balanceado tras timeout', {
        error: String(highAccError)
      });
      position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 30000
      });
    }

    const lat = +position.coords.latitude.toFixed(6);
    const lon = +position.coords.longitude.toFixed(6);
    const locationData: GeoLocationData = {
      latitude: lat,
      longitude: lon,
      accuracy: Math.round(position.coords.accuracy),
      timestamp: position.timestamp,
      mapUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`
    };

    this.logger.endTimer('gps_fix', 'GeolocationService', 'Coordenadas GPS registradas', {
      lat,
      lon,
      accuracy: locationData.accuracy
    });
    return locationData;
  }
}
