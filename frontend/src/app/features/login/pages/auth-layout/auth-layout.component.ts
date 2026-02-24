import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LottieComponent, AnimationOptions } from 'ngx-lottie';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, LottieComponent],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss'
})
export class AuthLayoutComponent {
  lottieOptions: AnimationOptions = {
    path: 'assets/animations/login-animation.json',
  };
}
