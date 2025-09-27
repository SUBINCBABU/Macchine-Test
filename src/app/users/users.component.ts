
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../api.service';

export interface User {
  id: number;
  first_name: string;
  email: string;
  initials: string;
  phone: string;
  role: object;
  status: 'Active' | 'Inactive';
  title: string;
}

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css']
})
export class UsersComponent implements OnInit {

  users: User[] = [];
  filteredUsers: User[] = [];
  paginatedUsers: User[] = [];


  searchTerm: string = '';
  statusFilter: string = '';
  isLoading: boolean = false;
  apiError: string = '';

 
  currentPage: number = 1;
  itemsPerPage: number = 10;
  totalPages: number = 1;

 
  showDeleteModal: boolean = false;
  userToDelete: User | null = null;
  showToast: boolean = false;
  toastMessage: string = '';
  toastType: 'success' | 'error' = 'success';

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

 
  loadUsers(): void {
    this.isLoading = true;
    this.apiError = '';
    const companyId = localStorage.getItem('company_id');

    if (!companyId) {
      this.apiError = 'Company ID not found. Please login again.';
      this.isLoading = false;
      return;
    }

    this.apiService.getUsers(companyId).subscribe({
      next: (response) => {
        console.log('Users loaded:', response);
       
        this.users = this.transformApiUsers(response.data || response.users || response);
        this.applyFilters();
        this.isLoading = false;
        
        if (this.users.length === 0) {
          this.showToast = true;
          this.toastMessage = 'No users found for this company';
          this.toastType = 'success';
          this.autoCloseToast();
        }
      },
      error: (error) => {
        console.error('Error loading users:', error);
        this.apiError = error.error?.message || 'Failed to load users. Please try again.';
        this.isLoading = false;
        
        this.showToast = true;
        this.toastMessage = 'Failed to load users';
        this.toastType = 'error';
        this.autoCloseToast();
      }
    });
  }

  private transformApiUsers(apiUsers: any[]): User[] {
    if (!Array.isArray(apiUsers)) {
      return [];
    }

    return apiUsers.map(user => ({
      id: user.id || user.user_id || 0,
      first_name: user.name || user.full_name || user.first_name || 'N/A',
      email: user.email || user.email_address || 'N/A',
      initials: user.initials || this.getInitials(user.name || user.full_name || user.username || 'NA'),
      phone: user.phone || user.phone_number || user.mobile || 'NIL',
       role:
      typeof user.role.title === 'object' && user.role !== null
        ? user.role
        : { title: user.role_name || user.user_role || 'N/A' },
      status: this.mapStatus(user.status || user.is_active || user.active),
      title: user.title || user.designation || user.job_title || 'NIL'
    }));
  }

 
  private mapStatus(status: any): 'Active' | 'Inactive' {
    if (typeof status === 'boolean') {
      return status ? 'Active' : 'Inactive';
    }
    if (typeof status === 'string') {
      const statusLower = status.toLowerCase();
      if (['active', 'enabled', '1', 'true', 'yes'].includes(statusLower)) {
        return 'Active';
      }
      if (['inactive', 'disabled', '0', 'false', 'no'].includes(statusLower)) {
        return 'Inactive';
      }
    }
    if (typeof status === 'number') {
      return status === 1 ? 'Active' : 'Inactive';
    }
    return 'Active'; 
  }


  onSearch(): void {
    this.currentPage = 1;
    this.applyFilters();
  }

  
  onStatusFilter(): void {
    this.currentPage = 1;
    this.applyFilters();
  }

  applyFilters(): void {
    this.filteredUsers = this.users.filter(user => {
      const matchesSearch =
        !this.searchTerm ||
        user.first_name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(this.searchTerm.toLowerCase());

      const matchesStatus = !this.statusFilter || user.status === this.statusFilter;

      return matchesSearch && matchesStatus;
    });

    this.updatePagination();
  }

  
  updatePagination(): void {
    this.totalPages = Math.ceil(this.filteredUsers.length / this.itemsPerPage);

    if (this.currentPage > this.totalPages) {
      this.currentPage = Math.max(1, this.totalPages);
    }

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    this.paginatedUsers = this.filteredUsers.slice(startIndex, endIndex);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePagination();
    }
  }

  onItemsPerPageChange(): void {
    this.currentPage = 1;
    this.updatePagination();
  }

  getPageInfo(): string {
    if (this.filteredUsers.length === 0) {
      return '0-0 of 0';
    }

    const startItem = (this.currentPage - 1) * this.itemsPerPage + 1;
    const endItem = Math.min(this.currentPage * this.itemsPerPage, this.filteredUsers.length);
    return `${startItem}-${endItem} of ${this.filteredUsers.length}`;
  }

  getVisiblePages(): number[] {
    const delta = 2;
    const range: number[] = [];
    const rangeWithDots: number[] = [];

    for (
      let i = Math.max(2, this.currentPage - delta);
      i <= Math.min(this.totalPages - 1, this.currentPage + delta);
      i++
    ) {
      range.push(i);
    }

    if (this.currentPage - delta > 2) {
      rangeWithDots.push(1, -1);
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (this.currentPage + delta < this.totalPages - 1) {
      rangeWithDots.push(-1, this.totalPages);
    } else if (this.totalPages > 1) {
      rangeWithDots.push(this.totalPages);
    }

    return rangeWithDots.filter(page => page > 0);
  }

  
  editUser(user: User): void {
    this.router.navigate(['/users/edit', user.id]);
  }

  
  confirmDelete(user: User): void {
    this.userToDelete = user;
    this.showDeleteModal = true;
  }

  deleteUser(): void {
    if (this.userToDelete) {
      this.users = this.users.filter(u => u.id !== this.userToDelete!.id);

      this.simulateApiCall(
        () => {
          this.showToast = true;
          this.toastMessage = 'User deleted successfully!';
          this.toastType = 'success';
          this.autoCloseToast();
          this.applyFilters();
        },
        () => {
          this.users.push(this.userToDelete!);
          this.showToast = true;
          this.toastMessage = 'Failed to delete user. Please try again.';
          this.toastType = 'error';
          this.autoCloseToast();
        }
      );
    }
    this.cancelDelete();
  }

  cancelDelete(): void {
    this.showDeleteModal = false;
    this.userToDelete = null;
  }


  toggleUserStatus(user: User): void {
    const oldStatus = user.status;
    user.status = user.status === 'Active' ? 'Inactive' : 'Active';

    this.simulateApiCall(
      () => {
        this.showToast = true;
        this.toastMessage = `User status updated to ${user.status}`;
        this.toastType = 'success';
        this.autoCloseToast();
      },
      () => {
        user.status = oldStatus;
        this.showToast = true;
        this.toastMessage = 'Failed to update user status. Please try again.';
        this.toastType = 'error';
        this.autoCloseToast();
      }
    );
  }

  
  addNewUser(): void {
    this.router.navigate(['/adduser']);
  }

 
  exportUsers(): void {
    const headers = ['S.No', 'Name', 'Email', 'Initials', 'Phone', 'Role', 'Status', 'Title'];
    const csvContent = [
      headers.join(','),
      ...this.filteredUsers.map((user, index) =>
        [
          index + 1,
          `"${user.first_name}"`,
          `"${user.email}"`,
          `"${user.initials}"`,
          `"${user.phone}"`,
          `"${user.role}"`,
          user.status,
          `"${user.title}"`
        ].join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `users_export_${new Date().toISOString().split('T')[0]}.csv`
    );
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.showToast = true;
    this.toastMessage = 'Users exported successfully!';
    this.toastType = 'success';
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


  private simulateApiCall(onSuccess: () => void, onError: () => void): void {
    setTimeout(() => {
      if (Math.random() > 0.1) {
        onSuccess();
      } else {
        onError();
      }
    }, 500);
  }


  getInitials(name: string): string {
    return name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  }

  formatPhoneNumber(phone: string): string {
    if (phone === 'NIL' || !phone) return 'NIL';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
  }

  refreshUsers(): void {
    this.loadUsers();
    this.showToast = true;
    this.toastMessage = 'Users list refreshed!';
    this.toastType = 'success';
    this.autoCloseToast();
  }

  
  retryLoadUsers(): void {
    this.apiError = '';
    this.loadUsers();
  }

  // Bulk ops
  bulkDelete(userIds: number[]): void {
    if (userIds.length === 0) return;

    const usersToDelete = this.users.filter(user => userIds.includes(user.id));
    this.users = this.users.filter(user => !userIds.includes(user.id));

    this.simulateApiCall(
      () => {
        this.showToast = true;
        this.toastMessage = `${userIds.length} users deleted successfully!`;
        this.toastType = 'success';
        this.autoCloseToast();
        this.applyFilters();
      },
      () => {
        this.users.push(...usersToDelete);
        this.showToast = true;
        this.toastMessage = 'Failed to delete users. Please try again.';
        this.toastType = 'error';
        this.autoCloseToast();
        this.applyFilters();
      }
    );
  }

  bulkUpdateStatus(userIds: number[], newStatus: 'Active' | 'Inactive'): void {
    if (userIds.length === 0) return;

    const originalStatuses: { [key: number]: 'Active' | 'Inactive' } = {};

    this.users.forEach(user => {
      if (userIds.includes(user.id)) {
        originalStatuses[user.id] = user.status;
        user.status = newStatus;
      }
    });

    this.simulateApiCall(
      () => {
        this.showToast = true;
        this.toastMessage = `${userIds.length} users updated to ${newStatus}!`;
        this.toastType = 'success';
        this.autoCloseToast();
        this.applyFilters();
      },
      () => {
        this.users.forEach(user => {
          if (userIds.includes(user.id)) {
            user.status = originalStatuses[user.id];
          }
        });
        this.showToast = true;
        this.toastMessage = 'Failed to update users. Please try again.';
        this.toastType = 'error';
        this.autoCloseToast();
        this.applyFilters();
      }
    );
  }

  // 🔽 Sorting
  sortBy(column: keyof User, direction: 'asc' | 'desc' = 'asc'): void {
    this.users.sort((a, b) => {
      const aValue = a[column];
      const bValue = b[column];

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue);
        return direction === 'asc' ? comparison : -comparison;
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return direction === 'asc' ? aValue - bValue : bValue - aValue;
      }

      return 0;
    });

    this.applyFilters();
  }

  // 🔎 Advanced search
  advancedSearch(criteria: Partial<User>): void {
    this.filteredUsers = this.users.filter(user => {
      return Object.entries(criteria).every(([key, value]) => {
        if (!value) return true;
        const userValue = user[key as keyof User];
        if (typeof userValue === 'string' && typeof value === 'string') {
          return userValue.toLowerCase().includes(value.toLowerCase());
        }
        return userValue === value;
      });
    });

    this.currentPage = 1;
    this.updatePagination();
  }
}

