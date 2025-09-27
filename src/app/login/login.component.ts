import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ApiService } from '../api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  showPassword = false;
  isLoading = false;
  loginError = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private apiService: ApiService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],   
      rememberMe: [false]
    });
  }

  ngOnInit(): void {
    this.loginForm.valueChanges.subscribe(() => {
      if (this.loginError) {
        this.loginError = '';
      }
    });
  }

  isEmailInvalid(): boolean {
    const emailControl = this.loginForm.get('email');
    return !!(emailControl && emailControl.invalid && (emailControl.dirty || emailControl.touched));
  }

  isPasswordInvalid(): boolean {
    const passwordControl = this.loginForm.get('password');
    return !!(passwordControl && passwordControl.invalid && (passwordControl.dirty || passwordControl.touched));
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (this.loginForm.valid && !this.isLoading) {
      this.isLoading = true;
      this.loginError = '';

      const { email, password, rememberMe } = this.loginForm.value;

  
      const formData = new FormData();
      formData.append('email', email);
      formData.append('password', password);
      formData.append('ip_address', '127.0.0.1'); // optional

      this.apiService.login(formData).subscribe({
        next: (res) => {
          console.log('Login success:', res);

          if (res.access_token) {
            localStorage.setItem('token', res.access_token);
          }

          if (rememberMe) {
            localStorage.setItem('rememberMe', 'true');
          }

          
           if (res.companies && Array.isArray(res.companies) && res.companies.length > 0) {
            localStorage.setItem('company_id', res.companies[1].id);
          } else {
            localStorage.setItem('company_id', '01k1wb9vm3kxzc90p92d95ttps'); // fallback
          }

          this.router.navigate(['/users']);
        }
        ,
        error: (err) => {
          this.loginError = err.error?.message || 'Invalid email or password';
          console.error('Login error:', err);
        },
        complete: () => {
          this.isLoading = false;
        }
      });
    } else {
      this.markFormGroupTouched();
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.loginForm.controls).forEach(key => {
      const control = this.loginForm.get(key);
      if (control) {
        control.markAsTouched();
      }
    });
  }
}
