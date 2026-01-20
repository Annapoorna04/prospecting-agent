import { Router } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { validateEmailWithTwoDotsMax } from '../../../shared/validators/email-validators';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { SuperAdminServiceService } from '../super-admin-service.service';

@Component({
  selector: 'hb-support-management',
  templateUrl: './support-management.component.html',
  styleUrl: './support-management.component.scss'
})
export class SupportManagementComponent implements OnInit {

  searchForm!: FormGroup;
  supportData: any[] = [];
  filteredSupportData: any[] = []; // Filtered data for display
  dialogVisible: boolean = false;
  addUserPopup: boolean = false;
  selectedUser: any = null; // Store the user selected for deactivation
  updatingUsers: Set<number> = new Set(); // Track users being updated

   addUserForm = new FormGroup({
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email, Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'), validateEmailWithTwoDotsMax]
      }),
      firstName: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(3)]
      }),
      lastName: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(3)]
      }),
    })

  isUserUpdating(user: any): boolean {
    const userId = user.userID || user.userId;
    return this.updatingUsers.has(userId);
  }

  onStatusToggle(user: any, event: any) {
    // Prevent toggle if already updating
    if (this.isUserUpdating(user)) {
      event.checked = !event.checked; // Revert the toggle
      return;
    }

    const newStatus = event.checked;
    const isCurrentlyActive = user.status === 'Active' || user.isActive === true;

    // If the toggle matches current status, revert it (user clicked but status didn't change)
    if (newStatus === isCurrentlyActive) {
      // Revert the toggle
      event.checked = !newStatus;
      return;
    }

    // Show confirmation dialog
    this.selectedUser = { ...user }; // Create a copy to avoid reference issues
    this.dialogVisible = true;
    
    // Store the intended new status
    this.selectedUser.intendedStatus = newStatus;
  }

  constructor(
    private router: Router,
    private sanitizer: DomSanitizer,
    private toastService: MessageService,
    private http: HttpClient,
    private loadingService: LoadingSpinnerService,
    private superAdminService: SuperAdminServiceService,
  ) {

  }

  ngOnInit() {
    // Initialize search form
    this.searchForm = new FormGroup({
      searchStr: new FormControl('')
    });
    // Load support users on component init
    this.loadSupportUsers();
  }

  loadSupportUsers() {
    this.loadingService.showLoading();
    
    this.superAdminService.getSupportUsers().subscribe({
      next: (response) => {
        this.loadingService.hideLoading();
        console.log('Support Users API Response:', response); // Debug log
        
        // Handle different response structures
        let usersList: any[] = [];
        
        if (response?.statusCode === 200 && response?.data) {
          // Pattern: { statusCode: 200, data: { SupportUsers: [...] } or { supportUsers: [...] } }
          const data = response.data;
          usersList = data.SupportUsers || data.supportUsers || (Array.isArray(data) ? data : []);
        } else if (response?.statusCode === 200 && response?.Data) {
          // Pattern: { statusCode: 200, Data: { SupportUsers: [...] } or { supportUsers: [...] } }
          const data = response.Data;
          usersList = data.SupportUsers || data.supportUsers || (Array.isArray(data) ? data : []);
        } else if (response?.success && response?.data) {
          // Pattern: { success: true, data: { SupportUsers: [...] } or { supportUsers: [...] } }
          const data = response.data;
          usersList = data.SupportUsers || data.supportUsers || (Array.isArray(data) ? data : []);
        } else if (Array.isArray(response)) {
          // Pattern: Direct array response
          usersList = response;
        } else if (response?.data && Array.isArray(response.data)) {
          // Pattern: { data: [...] }
          usersList = response.data;
        } else {
          console.warn('Unexpected response structure:', response);
          this.toastService.add({
            severity: 'warn',
            summary: 'Warning',
            detail: 'No support users found',
            life: 3000
          });
        }
        
        this.supportData = usersList || [];
        this.filteredSupportData = [...this.supportData]; // Initialize filtered data
        console.log('Parsed Support Data:', this.supportData); // Debug log
        console.log('Support Data Length:', this.supportData.length); // Debug log
      },
      error: (error) => {
        this.loadingService.hideLoading();
        console.error('Support Users API Error:', error); // Debug log
        const errorMessage = error?.error?.message || error?.message || 'Failed to load support users';
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: errorMessage,
          life: 5000
        });
        this.supportData = [];
        this.filteredSupportData = [];
      }
    });
  }

  onSearch() {
    const searchTerm = this.searchForm.get('searchStr')?.value?.toLowerCase().trim() || '';
    
    if (!searchTerm) {
      // If search is empty, show all data
      this.filteredSupportData = [...this.supportData];
    } else {
      // Filter support data based on search term
      this.filteredSupportData = this.supportData.filter((user: any) => {
        const firstName = (user.firstName || '').toLowerCase();
        const lastName = (user.lastName || '').toLowerCase();
        const email = (user.email || '').toLowerCase();
        const employeeID = (user.employeeID || user.employeeId || '').toString().toLowerCase();
        const fullName = `${firstName} ${lastName}`.trim();
        
        return firstName.includes(searchTerm) ||
               lastName.includes(searchTerm) ||
               fullName.includes(searchTerm) ||
               email.includes(searchTerm) ||
               employeeID.includes(searchTerm);
      });
    }
  }

  onAddUserClick() {
    this.addUserPopup = true;
  }

  onAddUserDialogHide() {
    this.addUserForm.reset();
  }

  getSvg(svgContent: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(svgContent);
  }

  onCancel(){
    this.dialogVisible = false;
    this.addUserPopup = false;
    this.addUserForm.reset();
    this.selectedUser = null;
  }

  onConfirm(){
    if (this.dialogVisible && this.selectedUser) {
      // Handle deactivate/activate confirmation
      this.deactivateUser();
    } else if (this.addUserPopup) {
      // Handle Add User form submission
      this.addUser();
    }
  }

  deactivateUser() {
    if (!this.selectedUser) {
      return;
    }

    const userId = this.selectedUser.userID || this.selectedUser.userId;
    const isActive = this.selectedUser.status === 'Active' || this.selectedUser.isActive === true;
    const intendedStatus = this.selectedUser.intendedStatus !== undefined ? this.selectedUser.intendedStatus : !isActive;
    
    // Mark user as updating
    this.updatingUsers.add(userId);

    const payload = {
      status: intendedStatus ? 'Activate' : 'Deactivate',
      userID: userId,
      usersType: 'SUPER_ADMIN',
      deactivationReason: null
    };

    this.dialogVisible = false;
    
    this.superAdminService.activateDeactivateUser(payload).subscribe({
      next: (response) => {
        this.updatingUsers.delete(userId);
        if (response?.statusCode === 200 || response?.success) {
          // Update the user status in the local array
          const userIndex = this.supportData.findIndex(u => (u.userID || u.userId) === userId);
          if (userIndex !== -1) {
            this.supportData[userIndex].isActive = intendedStatus;
            this.supportData[userIndex].status = intendedStatus ? 'Active' : 'Inactive';
            // Update filtered data as well
            const filteredIndex = this.filteredSupportData.findIndex(u => (u.userID || u.userId) === userId);
            if (filteredIndex !== -1) {
              this.filteredSupportData[filteredIndex].isActive = intendedStatus;
              this.filteredSupportData[filteredIndex].status = intendedStatus ? 'Active' : 'Inactive';
            }
          }
          
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: intendedStatus ? 'User activated successfully' : 'User deactivated successfully',
            life: 5000
          });
          this.selectedUser = null;
        } else {
          // Revert the toggle on error - reload the list to get correct state
          this.loadSupportUsers();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: response?.message || 'Failed to update user status',
            life: 5000
          });
        }
      },
      error: (error) => {
        this.updatingUsers.delete(userId);
        // Revert the toggle on error - reload the list to get correct state
        this.loadSupportUsers();
        const errorMessage = error?.error?.message || error?.message || 'Failed to update user status';
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: errorMessage,
          life: 5000
        });
      }
    });
  }

  addUser() {
    // Mark all fields as touched to show validation errors
    this.addUserForm.markAllAsTouched();
    
    if (this.addUserForm.valid) {
      this.loadingService.showLoading();
      
      const payload = {
        email: this.addUserForm.value.email,
        firstName: this.addUserForm.value.firstName,
        lastName: this.addUserForm.value.lastName,
        password: this.generateTemporaryPassword() // Generate a temporary password
      };

      const url = `${environment.aggBaseUrl}/Account/superAdminRegister`;
      
      this.http.post<any>(url, payload).subscribe({
        next: (response) => {
          this.loadingService.hideLoading();
          if (response?.statusCode === 200) {
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: response?.message || 'Support user added successfully',
              life: 5000
            });
            this.addUserPopup = false;
            this.addUserForm.reset();
            // Refresh the support user list (this will also update filteredSupportData)
            this.loadSupportUsers();
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: response?.message || 'Failed to add support user',
              life: 5000
            });
          }
        },
        error: (error) => {
          this.loadingService.hideLoading();
          const errorMessage = error?.error?.message || error?.message || 'Failed to add support user';
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: errorMessage,
            life: 5000
          });
        }
      });
    } else {
      // Show validation errors
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill in all required fields correctly',
        life: 5000
      });
    }
  }

  private generateTemporaryPassword(): string {
    // Generate a temporary password (user will need to reset it)
    const length = 12;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
  }

  onBack() {
    window.history.back();
  }

}