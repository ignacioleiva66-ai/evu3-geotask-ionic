import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import { BehaviorSubject } from 'rxjs';
import { environment } from '@env/environment';
import { AuthUser } from '../models/user.model';
import { CryptoService } from './crypto.service';
import { DebugLoggerService } from './debug-logger.service';

interface LocalUserRecord {
  uid: string;
  salt: string;
  hash: string;
}

/**
 * Autenticación de usuarios.
 *  - Con Firebase configurado (environment.firebase.apiKey y projectId) usa Firebase Authentication real
 *    (correo/contraseña) y el ID Token que emite Firebase.
 *  - Sin configuración de Firebase, cuando allowLocalFallback está habilitado, usa un registro local
 *    con contraseñas protegidas con PBKDF2-SHA256 + sal aleatoria y comparación en tiempo constante.
 * En ambos casos la contraseña solo vive en memoria y deriva la clave AES-256-GCM de la bóveda local.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly sessionKey = 'EVU3_ACTIVE_SESSION';
  private readonly localUsersKey = 'EVU3_LOCAL_USERS';
  private readonly currentUserSubject = new BehaviorSubject<AuthUser | null>(null);
  public readonly currentUser$ = this.currentUserSubject.asObservable();
  private sessionPassphrase = '';
  private firebaseAuth: Auth | null = null;

  constructor(
    private readonly cryptoService: CryptoService,
    private readonly logger: DebugLoggerService
  ) {}

  get isFirebaseConfigured(): boolean {
    return Boolean(environment.firebase.apiKey && environment.firebase.projectId);
  }

  get providerName(): 'firebase' | 'local-emulator' {
    return this.isFirebaseConfigured ? 'firebase' : 'local-emulator';
  }

  /** Valida correo y política de contraseña (mín. 8 caracteres, letras y números). */
  validateCredentials(email: string, password: string): string | null {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return 'Correo electrónico inválido. Ejemplo: usuario@ipss.cl';
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return 'La contraseña debe tener mínimo 8 caracteres e incluir letras y números.';
    }
    return null;
  }

  async register(email: string, password: string): Promise<AuthUser> {
    return this.authenticate(email, password, true);
  }

  async login(email: string, password: string): Promise<AuthUser> {
    return this.authenticate(email, password, false);
  }

  private async authenticate(rawEmail: string, password: string, createAccount: boolean): Promise<AuthUser> {
    const email = String(rawEmail ?? '').trim().toLowerCase();
    const pass = String(password ?? '');
    const validationError = this.validateCredentials(email, pass);
    if (validationError) {
      this.logger.log('WARN', 'AuthService', 'Intento de autenticación rechazado por política de credenciales');
      throw new Error(validationError);
    }

    if (environment.production && !this.isFirebaseConfigured && !environment.allowLocalFallback) {
      throw new Error('Firebase Authentication no está configurado en el entorno de producción.');
    }

    const base = this.isFirebaseConfigured
      ? await this.authenticateWithFirebase(email, pass, createAccount)
      : await this.authenticateLocal(email, pass, createAccount);

    const user: AuthUser = {
      ...base,
      expiresAt: Date.now() + environment.security.sessionTimeoutMinutes * 60 * 1000
    };

    this.sessionPassphrase = pass;
    this.currentUserSubject.next(user);
    this.logger.log('INFO', 'AuthService', 'Sesión autenticada correctamente', {
      uid: user.uid,
      provider: user.provider
    });
    return user;
  }

  private getFirebaseAuth(): Auth {
    if (!this.firebaseAuth) {
      const app: FirebaseApp = getApps().length ? getApp() : initializeApp(environment.firebase);
      this.firebaseAuth = getAuth(app);
    }
    return this.firebaseAuth;
  }

  private async authenticateWithFirebase(
    email: string,
    password: string,
    createAccount: boolean
  ): Promise<Omit<AuthUser, 'expiresAt'>> {
    const auth = this.getFirebaseAuth();
    try {
      const credential = createAccount
        ? await createUserWithEmailAndPassword(auth, email, password)
        : await signInWithEmailAndPassword(auth, email, password);
      const token = await credential.user.getIdToken();
      return {
        uid: credential.user.uid,
        email: credential.user.email ?? email,
        displayName: credential.user.displayName ?? email.split('@')[0],
        provider: 'firebase',
        token
      };
    } catch (error) {
      this.logger.log('ERROR', 'AuthService', 'Firebase Authentication rechazó la operación', {
        code: (error as { code?: string }).code ?? 'unknown'
      });
      throw new Error(this.mapFirebaseError((error as { code?: string }).code));
    }
  }

  private mapFirebaseError(code?: string): string {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Correo o contraseña incorrectos. Si aún no tienes cuenta, presiona "Crear cuenta".';
      case 'auth/email-already-in-use':
        return 'Ya existe una cuenta con ese correo. Presiona "Iniciar sesión".';
      case 'auth/too-many-requests':
        return 'Demasiados intentos fallidos. Intenta más tarde.';
      case 'auth/network-request-failed':
        return 'Sin conexión: no se pudo contactar a Firebase.';
      default:
        return 'No fue posible autenticar. Intenta nuevamente.';
    }
  }

  private async readLocalUsers(): Promise<Record<string, LocalUserRecord>> {
    const { value } = await Preferences.get({ key: this.localUsersKey });
    if (!value) return {};
    try {
      return JSON.parse(value);
    } catch {
      return {};
    }
  }

  private async authenticateLocal(
    email: string,
    password: string,
    createAccount: boolean
  ): Promise<Omit<AuthUser, 'expiresAt'>> {
    const users = await this.readLocalUsers();
    let record = users[email];

    if (createAccount) {
      if (record) {
        throw new Error('Ya existe una cuenta registrada con ese correo. Presiona "Iniciar sesión".');
      }
      const salt = this.cryptoService.randomBase64(16);
      record = {
        uid: `local-${this.cryptoService.randomBase64(9).replace(/[^A-Za-z0-9]/g, 'x')}`,
        salt,
        hash: await this.cryptoService.hashPassword(password, salt)
      };
      users[email] = record;
      await Preferences.set({ key: this.localUsersKey, value: JSON.stringify(users) });
    } else {
      if (!record) {
        throw new Error('No existe una cuenta registrada con ese correo. Presiona "Crear cuenta" para registrarte.');
      }
      const candidate = await this.cryptoService.hashPassword(password, record.salt);
      if (!this.cryptoService.timingSafeEqual(candidate, record.hash)) {
        throw new Error('Correo o contraseña incorrectos.');
      }
    }

    return {
      uid: record.uid,
      email,
      displayName: email.split('@')[0],
      provider: 'local-emulator',
      token: this.cryptoService.randomBase64(32)
    };
  }

  async restoreSession(): Promise<AuthUser | null> {
    await Preferences.remove({ key: this.sessionKey });
    if (this.isFirebaseConfigured) {
      try {
        await signOut(this.getFirebaseAuth());
      } catch {
        // sin sesión previa: nada que cerrar
      }
    }
    this.logger.log('INFO', 'AuthService', 'Bóveda bloqueada al iniciar: se requiere autenticación');
    return null;
  }

  async logout(): Promise<void> {
    this.sessionPassphrase = '';
    this.currentUserSubject.next(null);
    await Preferences.remove({ key: this.sessionKey });
    if (this.isFirebaseConfigured) {
      try {
        await signOut(this.getFirebaseAuth());
      } catch (error) {
        this.logger.log('WARN', 'AuthService', 'No se pudo cerrar sesión en Firebase', { error: String(error) });
      }
    }
    this.logger.log('INFO', 'AuthService', 'Sesión cerrada y credenciales purgadas de memoria');
  }

  get activeUser(): AuthUser | null {
    return this.currentUserSubject.value;
  }

  get encryptionPassphrase(): string {
    if (!this.sessionPassphrase) {
      throw new Error('Bóveda bloqueada: inicia sesión para descifrar tus tareas.');
    }
    return this.sessionPassphrase;
  }

  isAuthenticated(): boolean {
    const user = this.currentUserSubject.value;
    return Boolean(user && Date.now() < user.expiresAt);
  }
}
