import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { CameraService } from '../../src/app/core/services/camera.service';
import { DebugLoggerService } from '../../src/app/core/services/debug-logger.service';

jest.mock('@capacitor/camera', () => ({
  Camera: {
    checkPermissions: jest.fn(),
    requestPermissions: jest.fn(),
    getPhoto: jest.fn()
  },
  CameraResultType: { DataUrl: 'dataUrl' },
  CameraSource: { Camera: 'CAMERA' }
}));

describe('CameraService (Pruebas Automatizadas de Periférico Cámara)', () => {
  let service: CameraService;
  let logger: DebugLoggerService;

  beforeEach(() => {
    jest.clearAllMocks();
    logger = new DebugLoggerService();
    service = new CameraService(logger);
  });

  it('debe capturar y optimizar una fotografía cuando los permisos están concedidos', async () => {
    (Camera.checkPermissions as jest.Mock).mockResolvedValue({ camera: 'granted', photos: 'granted' });
    (Camera.getPhoto as jest.Mock).mockResolvedValue({
      dataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/',
      format: 'jpeg'
    });

    const result = await service.captureTaskPhoto(CameraSource.Camera);

    expect(Camera.getPhoto).toHaveBeenCalledWith(
      expect.objectContaining({
        quality: 80,
        width: 1024,
        resultType: CameraResultType.DataUrl
      })
    );
    expect(result.format).toBe('jpeg');
    expect(result.dataUrl).toContain('data:image/jpeg;base64');
    expect(result.sizeBytes).toBeGreaterThan(0);
  });

  it('debe solicitar permisos si inicialmente están en estado prompt y capturar la foto', async () => {
    (Camera.checkPermissions as jest.Mock).mockResolvedValue({ camera: 'prompt', photos: 'prompt' });
    (Camera.requestPermissions as jest.Mock).mockResolvedValue({ camera: 'granted', photos: 'granted' });
    (Camera.getPhoto as jest.Mock).mockResolvedValue({
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      format: 'png'
    });

    const result = await service.captureTaskPhoto();
    expect(Camera.requestPermissions).toHaveBeenCalledTimes(1);
    expect(result.format).toBe('png');
  });

  it('debe lanzar error controlado si el usuario deniega los permisos de cámara', async () => {
    (Camera.checkPermissions as jest.Mock).mockResolvedValue({ camera: 'denied', photos: 'denied' });
    (Camera.requestPermissions as jest.Mock).mockResolvedValue({ camera: 'denied', photos: 'denied' });

    await expect(service.captureTaskPhoto()).rejects.toThrow('Permiso de cámara denegado');
    expect(Camera.getPhoto).not.toHaveBeenCalled();
  });
});
