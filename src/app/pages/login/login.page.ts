import { Component } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonInput,
  IonTitle,
  IonToolbar
} from '@ionic/angular/standalone';
import { AuthService } from '../../core/services/auth.service';

@Component({
    selector: 'app-login',
    imports: [
        NgIf,
        FormsModule,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonContent,
        IonCard,
        IonCardHeader,
        IonCardSubtitle,
        IonCardTitle,
        IonCardContent,
        IonInput,
        IonButton
    ],
    templateUrl: './login.page.html',
    styleUrls: ['./login.page.scss']
})
export class LoginPage {
  email = '';
  password = '';
  errorMessage = '';
  infoMessage = '';
  loading = false;
  showPassword = false;

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {}

  get providerLabel(): string {
    return this.authService.providerName === 'firebase'
      ? 'Firebase Authentication'
      : 'Modo local cifrado (PBKDF2 + AES-256-GCM)';
  }

  onEmailInput(event: Event): void {
    const detail = (event as CustomEvent<{ value?: string | null }>).detail;
    this.email = String(detail?.value ?? '');
  }

  onPasswordInput(event: Event): void {
    const detail = (event as CustomEvent<{ value?: string | null }>).detail;
    this.password = String(detail?.value ?? '');
  }

  fillDemoCredentials(): void {
    this.email = 'ignacio@ipss.cl';
    this.password = 'Ignacio2026';
    this.errorMessage = '';
    this.infoMessage = 'Datos cargados. Presiona "Crear cuenta" la primera vez o "Iniciar sesión" si ya la creaste.';
  }

  async onLogin(): Promise<void> {
    await this.run(() => this.authService.login(this.email, this.password));
  }

  async onRegister(): Promise<void> {
    await this.run(() => this.authService.register(this.email, this.password));
  }

  private async run(action: () => Promise<unknown>): Promise<void> {
    this.errorMessage = '';
    this.infoMessage = '';
    this.loading = true;
    try {
      await action();
      this.password = '';
      await this.router.navigateByUrl('/tasks', { replaceUrl: true });
    } catch (error) {
      if (error instanceof Error) {
        this.errorMessage = error.message;
      } else if (typeof error === 'object' && error !== null && 'message' in error) {
        this.errorMessage = String((error as { message: unknown }).message);
      } else {
        this.errorMessage = 'Error inesperado al autenticar.';
      }
    } finally {
      this.loading = false;
    }
  }
}
