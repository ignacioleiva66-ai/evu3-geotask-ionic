import { Injectable } from '@angular/core';
import { environment } from '@env/environment';

@Injectable({ providedIn: 'root' })
export class CryptoService {
  private readonly encoder = new TextEncoder();
  private readonly decoder = new TextDecoder();

  /**
   * Deriva una clave criptográfica AES-GCM de 256 bits por usuario utilizando PBKDF2-SHA256.
   */
  async deriveUserKey(userId: string, secretPassphrase: string): Promise<CryptoKey> {
    const baseKey = await crypto.subtle.importKey(
      'raw',
      this.encoder.encode(`${userId}:${secretPassphrase}`),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    const salt = this.encoder.encode(`IPSS-EVU3-SALT-${userId}`);
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: environment.security.pbkdf2Iterations,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Cifra datos sensibles en formato JSON usando AES-256-GCM con IV aleatorio de 96 bits.
   */
  async encryptPayload(plainText: string, key: CryptoKey): Promise<string> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipherBuffer = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      this.encoder.encode(plainText)
    );

    const combined = new Uint8Array(iv.length + cipherBuffer.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(cipherBuffer), iv.length);
    return this.bytesToBase64(combined);
  }

  /**
   * Descifra un payload AES-256-GCM y valida autenticidad del tag GCM.
   */
  async decryptPayload(cipherBase64: string, key: CryptoKey): Promise<string> {
    const combined = this.base64ToBytes(cipherBase64);
    if (combined.length < 13) {
      throw new Error('Payload cifrado corrupto o truncado');
    }
    const iv = combined.slice(0, 12);
    const ciphertext = combined.slice(12);

    const plainBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );
    return this.decoder.decode(plainBuffer);
  }

  /**
   * Calcula hash SHA-256 para verificación de integridad de registros.
   */
  async computeIntegrityHash(data: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', this.encoder.encode(data));
    return Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /**
   * Sanitiza cadenas de entrada: elimina etiquetas HTML y esquemas peligrosos (javascript:, data:text/html)
   * y recorta espacios. Angular además escapa la salida en las plantillas, por lo que no se
   * duplica el escape de caracteres como & o comillas.
   */
  sanitizeInput(input: string): string {
    let clean = String(input ?? '');
    let previous: string;
    do {
      previous = clean;
      clean = clean
        .replace(/<[^>]*>/g, '')
        .replace(/javascript\s*:/gi, '')
        .replace(/data\s*:\s*text\/html/gi, '');
    } while (clean !== previous);
    return clean.replace(/[<>]/g, '').trim();
  }

  /**
   * Genera bytes aleatorios criptográficamente seguros codificados en Base64.
   */
  randomBase64(byteLength = 16): string {
    return this.bytesToBase64(crypto.getRandomValues(new Uint8Array(byteLength)));
  }

  /**
   * Hash de contraseña con PBKDF2-SHA256 y sal aleatoria (para el modo local de pruebas).
   */
  async hashPassword(password: string, saltBase64: string): Promise<string> {
    const baseKey = await crypto.subtle.importKey('raw', this.encoder.encode(password), { name: 'PBKDF2' }, false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: this.base64ToBytes(saltBase64), iterations: environment.security.pbkdf2Iterations, hash: 'SHA-256' },
      baseKey,
      256
    );
    return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Comparación en tiempo constante para evitar ataques de temporización.
   */
  timingSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  private bytesToBase64(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
}
