import { Component, EventEmitter, Input, Output, OnInit, OnChanges, ViewChild, ElementRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';

export interface CertificateData {
  certificateId?: number;
  name: string;
  issuingOrganization: string;
  issueDate?: string;
  expirationDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  media?: File;
  mediaURL?: string;
  profileId: string;
  userId: string;
}

@Component({
  selector: 'hb-user-certificate',
  templateUrl: './user-certificate.component.html',
  styleUrls: ['./user-certificate.component.scss']
})
export class UserCertificateComponent implements OnInit, OnChanges {
  @Input() visible: boolean = false;
  @Input() profileId: string = '';
  @Input() userId: string = '';
  @Input() certificateToEdit: any = null;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() certificateSubmitted = new EventEmitter<CertificateData>();

  certificateForm: FormGroup;
  selectedFile: File | null = null;
  isEditMode: boolean = false;
  today: string = new Date().toISOString().split('T')[0];

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  constructor(
    private fb: FormBuilder,
    private messageService: MessageService,
    private loadingService: LoadingSpinnerService
  ) {
    this.certificateForm = this.fb.group({
      name: ['', [Validators.required]],
      issuingOrganization: ['', [Validators.required]],
      issueDate: [''],
      expirationDate: [''],
      credentialId: [''],
      credentialUrl: ['']
    });
  }

  ngOnInit(): void {
    // Component initialization
  }

  ngOnChanges(): void {
    if (this.certificateToEdit) {
      this.isEditMode = true;
      this.populateForm();
    } else {
      this.isEditMode = false;
      this.resetForm();
    }
  }

  populateForm(): void {
    if (this.certificateToEdit) {
      this.certificateForm.patchValue({
        name: this.certificateToEdit.certificateName || this.certificateToEdit.name,
        issuingOrganization: this.certificateToEdit.issuingOrganization,
        issueDate: this.certificateToEdit.issueDate ? this.formatDateForInput(this.certificateToEdit.issueDate) : '',
        expirationDate: this.certificateToEdit.expirationDate ? this.formatDateForInput(this.certificateToEdit.expirationDate) : '',
        credentialId: this.certificateToEdit.credentialID || this.certificateToEdit.credentialId || '',
        credentialUrl: this.certificateToEdit.credentialURL || this.certificateToEdit.credentialUrl || ''
      });
    }
  }

  formatDateForInput(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        this.messageService.add({
          severity: 'error',
          summary: 'Invalid File Type',
          detail: 'Please upload an image (JPEG, PNG, JPG) or PDF file.'
        });
        return;
      }

      // Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        this.messageService.add({
          severity: 'error',
          summary: 'File Too Large',
          detail: 'Please upload a file smaller than 10MB.'
        });
        return;
      }

      this.selectedFile = file;
      this.messageService.add({
        severity: 'success',
        summary: 'File Selected',
        detail: `${file.name} has been selected.`
      });
    }
  }


  closeModal(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.resetForm();
    this.certificateToEdit = null;
    this.isEditMode = false;
  }

  resetForm(): void {
    this.certificateForm.reset();
    this.selectedFile = null;
  }

  onSubmit(): void {
    if (this.certificateForm.valid) {
      if (!this.profileId || !this.userId) {
        this.messageService.add({
          severity: 'error',
          summary: 'Missing Information',
          detail: 'Profile ID and User ID are required.'
        });
        return;
      }

      const certificateData: CertificateData = {
        name: this.certificateForm.value.name,
        issuingOrganization: this.certificateForm.value.issuingOrganization,
        issueDate: this.certificateForm.value.issueDate,
        expirationDate: this.certificateForm.value.expirationDate,
        credentialId: this.certificateForm.value.credentialId,
        credentialUrl: this.certificateForm.value.credentialUrl,
        media: this.selectedFile || undefined,
        profileId: this.profileId,
        userId: this.userId
      };

      // Add certificate ID if in edit mode
      if (this.isEditMode && this.certificateToEdit) {
        certificateData.certificateId = this.certificateToEdit.userCertificateID || this.certificateToEdit.certificateID;
        certificateData.mediaURL = this.certificateToEdit.mediaURL;
      }

      this.certificateSubmitted.emit(certificateData);
      this.closeModal();
    } else {
      this.messageService.add({
        severity: 'error',
        summary: 'Form Invalid',
        detail: 'Please fill in all required fields.'
      });
    }
  }

  onOverlayClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  triggerFileInput(): void {
    this.fileInput.nativeElement.click();
  }

}
