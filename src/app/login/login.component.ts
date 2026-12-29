import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { LoginService } from '../services/login.service';
import { UntypedFormBuilder, Validators } from '@angular/forms';
import { ToastService } from '../services/toast.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: false,
 
})
export class LoginComponent implements OnInit {
  loginForm: any;
  isLoading = false;
  showPassword = false;
  constructor(private router: Router,
    private apiLogin: LoginService,
    private fb: UntypedFormBuilder,
    private toastService: ToastService
  ) { }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      Username: [null, [Validators.required]],
      Password: [null, [Validators.required]],
      companyId: [-1, [Validators.required]],
      Rememberme: [false],
    });
  }

  goToChangePassword() {
    this.router.navigate(['/login/passwordchange']);
  }

  onLogin(): void {
    if (this.loginForm.invalid || this.isLoading) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.apiLogin.loginRequest(this.loginForm.value).subscribe({
      next: response => {
        this.isLoading = false;
        if (this.apiLogin.isSuccessfulLogin(response)) {
          void this.router.navigate(['/home']);
          void this.toastService.presentToast(response.message?.trim() || 'Signed in successfully.');
        } else {
          void this.toastService.presentToastErrror(this.getResponseErrorMessage(response));
        }
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        const apiMessage = typeof error.error?.message === 'string' ? error.error.message.trim() : '';
        void this.toastService.presentToastErrror(
          apiMessage || (error.error?.exception != null
            ? 'The server could not complete sign-in. Please contact your HR team.'
            : 'Unable to sign in right now. Please try again.')
        );
      }
    });
  }

  private getResponseErrorMessage(response: { message: string | null; exception: unknown | null }): string {
    if (response.message?.trim()) {
      return response.message.trim();
    }
    return response.exception != null
      ? 'The server could not complete sign-in. Please contact your HR team.'
      : 'We could not verify your account. Please check your details and try again.';
  }
}
