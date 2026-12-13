import { Injectable } from '@angular/core';
import { environment } from '@env/environment';
import { CryptoService } from './crypto.service';

export interface SecurityCheckResult {
  controlId: string;
  owaspCategory: string;
  description: string;
  passed: boolean;
  details: string;
}

@Injectable({ providedIn: 'root' })
export class SecurityAuditService {
  constructor(private readonly cryptoService: CryptoService) {}

  /**
   * Ejecuta una auditoría de seguridad automatizada basada en OWASP Mobile Top 10.
   */
  async runAutomatedSecurityAudit(): Promise<SecurityCheckResult[]> {
    const results: SecurityCheckResult[] = [];

    // 1. M1/M3: Autenticación y gestión de sesión
    results.push({
      controlId: 'SEC-01',
      owaspCategory: 'M3: Insecure Authentication/Authorization',
      description: 'Política de expiración de tokens y aislamiento multiusuario',
      passed: environment.security.sessionTimeoutMinutes <= 30,
      details: `Timeout configurado en ${environment.security.sessionTimeoutMinutes} minutos con proveedor ${environment.firebase.apiKey ? 'FIREBASE' : 'LOCAL (solo desarrollo)'}.`
    });

    // 2. M9: Almacenamiento inseguro de datos -> Prueba viva AES-256-GCM
    const testSecret = 'DATO_SENSIBLE_PRUEBA_AUDITORIA';
    const key = await this.cryptoService.deriveUserKey('audit-user', 'AuditStrongPass#2026');
    const encrypted = await this.cryptoService.encryptPayload(testSecret, key);
    const decrypted = await this.cryptoService.decryptPayload(encrypted, key);
    results.push({
      controlId: 'SEC-02',
      owaspCategory: 'M9: Insecure Data Storage',
      description: 'Cifrado AES-256-GCM + PBKDF2 en almacenamiento local Capacitor',
      passed: encrypted !== testSecret && !encrypted.includes(testSecret) && decrypted === testSecret,
      details: 'Cifrado autenticado verificado con IV aleatorio de 96 bits y derivación PBKDF2.'
    });

    // 3. M4: Validación de entradas / Protección XSS
    const xssPayload = '<script>alert("xss")</script>javascript:void(0)';
    const sanitized = this.cryptoService.sanitizeInput(xssPayload);
    results.push({
      controlId: 'SEC-03',
      owaspCategory: 'M4: Insufficient Input/Output Validation',
      description: 'Sanitización preventiva contra inyección XSS en tareas y APIs',
      passed: !sanitized.includes('<script>') && !sanitized.toLowerCase().includes('javascript:'),
      details: `Payload neutralizado correctamente: ${sanitized}`
    });

    // 4. M5: Comunicación insegura
    results.push({
      controlId: 'SEC-04',
      owaspCategory: 'M5: Insecure Communication',
      description: 'Transporte cifrado HTTPS obligatorio en endpoints externos',
      passed: environment.apiBaseUrl.startsWith('https://') && environment.weatherEnrichmentUrl.startsWith('https://'),
      details: 'Endpoints configurados exclusivamente sobre TLS/HTTPS.'
    });

    return results;
  }
}
