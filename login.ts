import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatCard } from '@angular/material/card';
import { MatError, MatFormField, MatInput, MatLabel } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

interface LoginForm {
  login: string;
  password: string;
}

@Component({
  selector: 'login',
  imports: [
    MatCard,
    MatFormField,
    MatLabel,
    MatInput,
    MatError,
    MatButton,
    FormField,
    FormRoot,
    ButtonLoading,
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly credential = inject(Credential);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly loginModel = signal<LoginForm>({
    login: '',
    password: '',
  });

  protected readonly form = form(this.loginModel, (schemaPath) => {
    required(schemaPath.login);
    required(schemaPath.password);
  }, {
    submission: {
      action: async (fields) => {
        this.snackBar.dismiss();

        try {
          await firstValueFrom(this.credential.login(fields.login().value(), fields.password().value()));
          await this.router.navigate(['/']);
        } catch (response) {
          this.snackBar.open(getApiErrorMessage(response, 'Не удалось войти. Попробуйте еще раз'), 'Ок');
        }
      },
    },
  });
}
