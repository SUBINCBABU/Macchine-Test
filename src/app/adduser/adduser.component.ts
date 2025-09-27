
import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ApiService } from '../api.service';

export interface User {
  id?: number;
  name: string;
  email: string;
  phone?: string;
  title?: string;
  initials?: string;
  role: string;
  responsibilities: string[];
  profileImage?: string;
  status: 'Active' | 'Inactive';
}

export interface Responsibility {
  value: string;
  label: string;
}

@Component({
  selector: 'app-adduser',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './adduser.component.html',
  styleUrl: './adduser.component.css'
})
export class AdduserComponent implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  userForm!: FormGroup;
  isEditMode = false;
  userId?: number;
  isLoading = false;
  
  
  companyId: string = ''; 
  
  
  profileImageUrl: string = '';
  selectedFile: File | null = null;
  
  
  availableResponsibilities: Responsibility[] = [
    { value: 'sales_rep', label: 'Sales Rep' },
    { value: 'production_manager', label: 'Production Manager' },
    { value: 'project_manager', label: 'Project Manager' },
    { value: 'designer', label: 'Designer' }
  ];
  
  selectedResponsibilities: string[] = [];
  responsibilityError = false;
  
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private apiService: ApiService 
  ) {
    this.initializeForm();
  }

  ngOnInit(): void {
    
    this.companyId = localStorage.getItem('company_id') || '';
    
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.userId = +params['id'];
        this.loadUserData(this.userId);
      }
    });
  }

  private initializeForm(): void {
    this.userForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.pattern('^[0-9]+$'), Validators.minLength(10), Validators.maxLength(15)]],
      title: [''],
      initials: ['', [Validators.maxLength(3)]],
      role: ['', [Validators.required]]
    });

    this.userForm.get('name')?.valueChanges.subscribe(name => {
      if (name && !this.userForm.get('initials')?.dirty) {
        const initials = this.generateInitials(name);
        this.userForm.patchValue({ initials }, { emitEvent: false });
      }
    });
  }

  private loadUserData(id: number): void {
    this.isLoading = true;
  
    this.apiService.getUserById(id.toString(), this.companyId).subscribe({
      next: (response) => {
        const userData: User = {
          id: response.id,
          name: response.name,
          email: response.email,
          phone: response.phone || '',
          title: response.title || '',
          initials: response.initials || '',
          role: response.role,
          responsibilities: response.responsibilities || [],
          profileImage: response.profileImage || '',
          status: response.status || 'Active'
        };

        this.populateForm(userData);
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading user data:', error);
        this.showToastMessage('Failed to load user data', 'error');
        this.isLoading = false;
      }
    });
  }

  private populateForm(user: User): void {
    this.userForm.patchValue({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      title: user.title || '',
      initials: user.initials || '',
      role: user.role
    });

    this.selectedResponsibilities = user.responsibilities || [];
    this.profileImageUrl = user.profileImage || '';
  }

 
  isFieldInvalid(fieldName: string): boolean {
    const field = this.userForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  
  onPhoneInput(event: any): void {
    const input = event.target;
    const value = input.value.replace(/\D/g, ''); 
    input.value = value;
    this.userForm.patchValue({ phone: value });
  }

  triggerFileInput(): void {
    this.fileInput.nativeElement.click();
  }

  onImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
     
      if (!file.type.startsWith('image/')) {
        this.showToastMessage('Please select a valid image file', 'error');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        this.showToastMessage('Image size should be less than 5MB', 'error');
        return;
      }

      this.selectedFile = file;
      
      
      const reader = new FileReader();
      reader.onload = (e) => {
        this.profileImageUrl = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeImage(): void {
    this.profileImageUrl = '';
    this.selectedFile = null;
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

  onResponsibilityChange(event: any): void {
    const value = event.target.value;
    const isChecked = event.target.checked;

    if (isChecked) {
      this.selectedResponsibilities.push(value);
    } else {
      this.selectedResponsibilities = this.selectedResponsibilities.filter(r => r !== value);
    }

    this.responsibilityError = false;
  }

  
  onSubmit(): void {
    
    if (this.selectedResponsibilities.length === 0) {
      this.responsibilityError = true;
      return;
    }

    Object.keys(this.userForm.controls).forEach(key => {
      this.userForm.get(key)?.markAsTouched();
    });

    if (this.userForm.invalid) {
      this.showToastMessage('Please fix all validation errors before submitting', 'error');
      return;
    }

    this.isLoading = true;
    const userData: User = {
      ...this.userForm.value,
      role:"01k1wd5cqzn22xqz2fjrsa9skh",
      responsibilities: this.selectedResponsibilities,
      profileImage: this.profileImageUrl,
      status: 'Active' as const
    };

    if (this.isEditMode && this.userId) {
      userData.id = this.userId;
      this.updateUser(userData);
    } else {
      this.createUser(userData);
    }
  }

  private createUser(userData: User): void {
    
    const formDataForApi = this.prepareFormDataForApi(userData);
    console.log("form data",formDataForApi);
    
    this.apiService.createUser(formDataForApi, this.companyId).subscribe({
      next: (response) => {
        console.log("response",response);
        
        this.showToastMessage('User created successfully!', 'success');
        setTimeout(() => {
          this.router.navigate(['/users']);
        }, 1500);
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error creating user:', error);
        this.showToastMessage('Failed to create user. Please try again.', 'error');
        this.isLoading = false;
      }
    });
  }

  private updateUser(userData: User): void {
    
    const formData = new FormData();
    
    
    formData.append('name', userData.name);
    formData.append('email', userData.email);
    formData.append('role', userData.role);
    formData.append('status', userData.status);
    
    if (userData.phone) formData.append('phone', userData.phone);
    if (userData.title) formData.append('title', userData.title);
    if (userData.initials) formData.append('initials', userData.initials);
    
    formData.append('responsibilities', JSON.stringify(userData.responsibilities));
    
    
    if (this.selectedFile) {
      formData.append('profileImage', this.selectedFile);
    }
    
    formData.append('_method', 'PUT');

    this.apiService.updateUser(this.userId!.toString(), formData, this.companyId).subscribe({
      next: (response) => {
        this.showToastMessage('User updated successfully!', 'success');
        setTimeout(() => {
          this.router.navigate(['/users']);
        }, 1500);
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error updating user:', error);
        this.showToastMessage('Failed to update user. Please try again.', 'error');
        this.isLoading = false;
      }
    });
  }

  private prepareFormDataForApi(userData: User): any {
    
    return {
      name: userData.name,
      email: userData.email,
      phone: userData.phone || '',
      title: userData.title || '',
      initials: userData.initials || '',
      role: userData.role,
      responsibilities: userData.responsibilities,
      profileImage: userData.profileImage || '',
      status: userData.status
    };
  }

  onCancel(): void {
    if (this.hasUnsavedChanges()) {
      const confirmLeave = confirm('You have unsaved changes. Are you sure you want to leave?');
      if (!confirmLeave) {
        return;
      }
    }
    this.router.navigate(['/users']);
  }

  private hasUnsavedChanges(): boolean {
    if (this.selectedFile || this.profileImageUrl) {
      return true;
    }
    
    if (this.selectedResponsibilities.length > 0) {
      return true;
    }

    return Object.keys(this.userForm.controls).some(key => {
      const control = this.userForm.get(key);
      return control && control.dirty && control.value;
    });
  }

  private generateInitials(name: string): string {
    return name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .slice(0, 3)
      .join('');
  }

  private simulateApiCall(onSuccess: () => void, onError: () => void): void {
   
    setTimeout(() => {
      
      if (Math.random() > 0.1) {
        onSuccess();
      } else {
        onError();
      }
    }, 1000);
  }


  private showToastMessage(message: string, type: 'success' | 'error'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    this.autoCloseToast();
  }

  closeToast(): void {
    this.showToast = false;
  }

  private autoCloseToast(): void {
    setTimeout(() => {
      this.showToast = false;
    }, 4000);
  }

  
  getFieldError(fieldName: string): string {
    const field = this.userForm.get(fieldName);
    if (field && field.errors && (field.dirty || field.touched)) {
      const errors = field.errors;
      
      if (errors['required']) {
        return `${this.getFieldDisplayName(fieldName)} is required.`;
      }
      
      if (errors['email']) {
        return 'Please enter a valid email address.';
      }
      
      if (errors['minlength']) {
        const requiredLength = errors['minlength'].requiredLength;
        return `${this.getFieldDisplayName(fieldName)} must be at least ${requiredLength} characters long.`;
      }
      
      if (errors['maxlength']) {
        const maxLength = errors['maxlength'].requiredLength;
        return `${this.getFieldDisplayName(fieldName)} cannot exceed ${maxLength} characters.`;
      }
      
      if (errors['pattern']) {
        if (fieldName === 'phone') {
          return 'Phone number must contain only digits.';
        }
      }
    }
    
    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      name: 'Name',
      email: 'Email',
      phone: 'Phone',
      title: 'Title',
      initials: 'Initials',
      role: 'Role'
    };
    
    return displayNames[fieldName] || fieldName;
  }

  validateForm(): boolean {
    let isValid = true;
    
    
    if (!this.userForm.get('name')?.value?.trim()) {
      this.userForm.get('name')?.setErrors({ required: true });
      isValid = false;
    }
    
    if (!this.userForm.get('email')?.value?.trim()) {
      this.userForm.get('email')?.setErrors({ required: true });
      isValid = false;
    }
    
    if (!this.userForm.get('role')?.value) {
      this.userForm.get('role')?.setErrors({ required: true });
      isValid = false;
    }
    
    
    if (this.selectedResponsibilities.length === 0) {
      this.responsibilityError = true;
      isValid = false;
    }
    
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const email = this.userForm.get('email')?.value;
    if (email && !emailRegex.test(email)) {
      this.userForm.get('email')?.setErrors({ email: true });
      isValid = false;
    }
    
    
    const phone = this.userForm.get('phone')?.value;
    if (phone) {
      const phoneRegex = /^[0-9]+$/;
      if (!phoneRegex.test(phone)) {
        this.userForm.get('phone')?.setErrors({ pattern: true });
        isValid = false;
      } else if (phone.length < 10) {
        this.userForm.get('phone')?.setErrors({ minlength: { requiredLength: 10, actualLength: phone.length } });
        isValid = false;
      } else if (phone.length > 15) {
        this.userForm.get('phone')?.setErrors({ maxlength: { requiredLength: 15, actualLength: phone.length } });
        isValid = false;
      }
    }
    
    return isValid;
  }

  
  async onSubmitWithImageUpload(): Promise<void> {
    if (!this.validateForm()) {
      this.showToastMessage('Please fix all validation errors before submitting', 'error');
      return;
    }

    this.isLoading = true;

    const userData: User = {
      ...this.userForm.value,
      responsibilities: this.selectedResponsibilities,
      profileImage: this.profileImageUrl,
      status: 'Active' as const
    };

    if (this.isEditMode && this.userId) {
      userData.id = this.userId;
      this.updateUser(userData);
    } else {
      this.createUser(userData);
    }
  }


  resetForm(): void {
    this.userForm.reset();
    this.selectedResponsibilities = [];
    this.responsibilityError = false;
    this.removeImage();
    this.showToastMessage('Form has been reset', 'success');
  }

  
  get formTitle(): string {
    return this.isEditMode ? 'Edit User' : 'Add New User';
  }

  get submitButtonText(): string {
    if (this.isLoading) {
      return this.isEditMode ? 'Updating...' : 'Creating...';
    }
    return this.isEditMode ? 'Update' : 'Save';
  }

  
  onKeyDown(event: KeyboardEvent): void {
   
    if ((event.ctrlKey || event.metaKey) && event.key === 's') {
      event.preventDefault();
      this.onSubmit();
    }
    
   
    if (event.key === 'Escape') {
      this.onCancel();
    }
  }
}