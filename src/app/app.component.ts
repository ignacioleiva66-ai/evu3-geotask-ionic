import { Component, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { AuthService } from './core/services/auth.service';

@Component({
    selector: 'app-root',
    imports: [IonApp, IonRouterOutlet],
    template: '<ion-app><ion-router-outlet></ion-router-outlet></ion-app>'
})
export class AppComponent implements OnInit {
  constructor(private readonly authService: AuthService) {}

  async ngOnInit(): Promise<void> {
    await this.authService.restoreSession();
  }
}
