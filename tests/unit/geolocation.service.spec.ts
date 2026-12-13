import { Geolocation } from '@capacitor/geolocation';
import { GeolocationService } from '../../src/app/core/services/geolocation.service';
import { DebugLoggerService } from '../../src/app/core/services/debug-logger.service';

jest.mock('@capacitor/geolocation', () => ({
  Geolocation: {
    checkPermissions: jest.fn(),
    requestPermissions: jest.fn(),
    getCurrentPosition: jest.fn()
  }
}));

describe('GeolocationService (Pruebas Automatizadas de Periférico GPS)', () => {
  let service: GeolocationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new GeolocationService(new DebugLoggerService());
  });

  it('debe obtener coordenadas GPS precisas y construir enlace OpenStreetMap', async () => {
    (Geolocation.checkPermissions as jest.Mock).mockResolvedValue({ location: 'granted' });
    (Geolocation.getCurrentPosition as jest.Mock).mockResolvedValue({
      coords: { latitude: -33.5106123, longitude: -70.7573456, accuracy: 12.4 },
      timestamp: 1733950000000
    });

    const location = await service.getCurrentTaskLocation();

    expect(location.latitude).toBe(-33.510612);
    expect(location.longitude).toBe(-70.757346);
    expect(location.accuracy).toBe(12);
    expect(location.mapUrl).toContain('openstreetmap.org');
  });

  it('debe aplicar fallback de baja precisión ante timeout del GPS de alta precisión', async () => {
    (Geolocation.checkPermissions as jest.Mock).mockResolvedValue({ location: 'granted' });
    (Geolocation.getCurrentPosition as jest.Mock)
      .mockRejectedValueOnce(new Error('Location timeout'))
      .mockResolvedValueOnce({
        coords: { latitude: -33.45, longitude: -70.66, accuracy: 85 },
        timestamp: 1733950005000
      });

    const location = await service.getCurrentTaskLocation();

    expect(Geolocation.getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(location.accuracy).toBe(85);
  });

  it('debe rechazar la operación cuando el permiso GPS es denegado', async () => {
    (Geolocation.checkPermissions as jest.Mock).mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });
    (Geolocation.requestPermissions as jest.Mock).mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });

    await expect(service.getCurrentTaskLocation()).rejects.toThrow('Permiso de ubicación GPS denegado');
  });
});
