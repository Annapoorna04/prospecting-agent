import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { isPlatformBrowser } from '@angular/common';
import { MessageService } from 'primeng/api';
import { CommonService } from '../../shared/services/common.service';
import { UserService } from '../../shared/services/user.service';
import { LoadingSpinnerService } from '../../shared/services/loading-spinner.service';
import { CandidateSharedService } from '../../shared/services/candidate.service';
import { InterviewerService } from '../interviewer/interviewer.service';

@Component({
  selector: 'hb-user-idverification',
  templateUrl: './user-idverification.component.html',
  styleUrls: ['./user-idverification.component.scss']
})
export class UserIdverificationComponent implements OnInit, OnDestroy {
  loginData: any;
  kycForm: FormGroup;
  verificationFromGroup: FormGroup;
  userType: string = '';
  isKYCVerified: boolean = false;
  kycDetails: any = null;
  isSubmitting: boolean = false;
  
  // Camera related properties
  isCameraModalOpen: boolean = false;
  capturedImage: string | null = null;
  videoElement: HTMLVideoElement | null = null;
  canvasElement: HTMLCanvasElement | null = null;
  mediaStream: MediaStream | null = null;
  isCapturing: boolean = false;
  showCapturedImage: boolean = false;
  isProcessingProceed: boolean = false;
  shouldPreserveImage: boolean = false;
  
  // Reference verification
  references: any[] = [];
  supervisorOptions: any[] = [
    { label: 'John Smith', value: 'John Smith' },
    { label: 'Sarah Johnson', value: 'Sarah Johnson' },
    { label: 'Mike Wilson', value: 'Mike Wilson' },
    { label: 'Emily Davis', value: 'Emily Davis' },
    { label: 'David Brown', value: 'David Brown' }
  ];

  constructor(
    public router: Router,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private commonService: CommonService,
    private userService: UserService,
    private spinnerService: LoadingSpinnerService,
    private toastService: MessageService,
    private candidateService: CandidateSharedService,
    private interviewerService: InterviewerService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.kycForm = this.fb.group({
      selfieImage: ['', Validators.required]
    });
    
    // Create verification form group like the previous code
    this.verificationFromGroup = this.fb.group({
      kycDetailID: [0],
      status: ['pending'],
      photo: [null, Validators.required],
      userProfileID: [null]
    });
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loginData = this.userService.getLoginData();
      console.log('Full login data structure:', JSON.stringify(this.loginData, null, 2));
      this.userType = this.loginData?.userType?.[0] || '';
      
      // Set userProfileID in verification form
      const userProfileID = this.loginData?.userDetail?.userProfileID || 
                           this.loginData?.user?.userProfileID || 
                           this.loginData?.userProfileID;
      this.verificationFromGroup.patchValue({
        userProfileID: userProfileID
      });
      
      // Check if KYC is already verified
      this.checkKYCStatus();
    }
  }

  checkKYCStatus(): void {
    this.spinnerService.showLoading();
    console.log('Login data:', this.loginData);
    console.log('User Detail:', this.loginData?.userDetail);
    console.log('User:', this.loginData?.user);
    console.log('User Profile ID from userDetail:', this.loginData?.userDetail?.userProfileID);
    console.log('User Profile ID from user:', this.loginData?.user?.userProfileID);
    console.log('User Profile ID direct:', this.loginData?.userProfileID);
    
    // Try different possible paths for userProfileID
    const userProfileID = this.loginData?.userDetail?.userProfileID || 
                         this.loginData?.user?.userProfileID || 
                         this.loginData?.userProfileID;
    
    console.log('Final userProfileID to use:', userProfileID);
    
    this.commonService.checkKYCVerification(userProfileID).subscribe({
      next: (data: any) => {
        this.spinnerService.hideLoading();
        if (data.data && data.data.kycDetails) {
          this.isKYCVerified = true;
          this.kycDetails = data.data.kycDetails;
          this.populateFormWithExistingData();
        } else {
          this.isKYCVerified = false;
          this.kycDetails = null;
        }
      },
      error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }

  populateFormWithExistingData(): void {
    // No form data to populate since we only have selfie image
  }


  onSelfieImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.toastService.add({
          severity: 'error',
          summary: 'Invalid File Type',
          detail: 'Please select an image file',
          life: 3000
        });
        return;
      }
      
      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        this.toastService.add({
          severity: 'error',
          summary: 'File Too Large',
          detail: 'Please select an image smaller than 5MB',
          life: 3000
        });
        return;
      }
      
      this.kycForm.patchValue({
        selfieImage: file
      });
      
      this.toastService.add({
        severity: 'success',
        summary: 'Selfie Uploaded',
        detail: 'Selfie image uploaded successfully',
        life: 2000
      });
    }
  }

  submitKYCForm(): void {
    // Check if user is authenticated
    if (!this.userService.isAuthenticated()) {
      this.toastService.add({
        severity: 'error',
        summary: 'Authentication Required',
        detail: 'Please login to continue with KYC verification.',
        life: 5000
      });
      this.router.navigate(['/home']);
      return;
    }

    // Check if we have a captured image but it's not set in the form
    if (this.capturedImage && !this.kycForm.get('selfieImage')?.value) {
      this.convertBase64ToFile(this.capturedImage).then((file: File) => {
        this.kycForm.patchValue({
          selfieImage: file
        });
        this.kycForm.get('selfieImage')?.markAsTouched();
        // Retry submission after setting the image
        this.submitKYCForm();
      }).catch((error) => {
        console.error('Error converting image:', error);
        this.toastService.add({
          severity: 'error',
          summary: 'Image Processing Error',
          detail: 'Failed to process the captured image',
          life: 3000
        });
      });
      return;
    }

    if (this.kycForm.invalid) {
      this.kycForm.markAllAsTouched();
      this.toastService.add({
        severity: 'warn',
        summary: 'Validation Error',
        detail: 'Please upload your selfie image',
        life: 3000
      });
      return;
    }

    this.isSubmitting = true;
    
    console.log('Submitting KYC form for user type:', this.userType);
    console.log('Form value:', this.kycForm.value);
    console.log('References:', this.references);
    
    const formValue = this.kycForm.value;
    const userID = this.loginData?.user?.userID || this.loginData?.userID;
    
    // Create formObject like the previous code
    const formObject = {
      kycDetailID: 0,
      status: 'pending',
      photo: null,
      userProfileID: this.verificationFromGroup.get('userProfileID')?.value,
      references: this.references
    };
    
    try {
      if (formValue.selfieImage) {
        const formData1 = new FormData();
        formData1.append('file', formValue.selfieImage);

        // Debug FormData contents
        console.log('FormData being sent:');
        console.log('File details:', {
          name: formValue.selfieImage.name,
          size: formValue.selfieImage.size,
          type: formValue.selfieImage.type,
          lastModified: formValue.selfieImage.lastModified
        });

        this.candidateService.uploadCandidatePhoto(formData1, userID).subscribe((response: any) => {
          this.verificationFromGroup.get('photo')?.setValue(response?.data);
          formObject.photo = response.data;

          this.submitKycForm(formObject);
        }, (error) => {
          console.error('Photo upload error:', error);
          this.isSubmitting = false;
          
          // Handle authentication errors specifically
          if (error.status === 401) {
            this.toastService.add({
              summary: 'Authentication Error',
              severity: 'error',
              detail: 'Your session has expired. Please login again.',
              life: 5000
            });
            // The error interceptor should handle redirecting to home
          } else {
            this.toastService.add({
              summary: 'KYC Verification error',
              severity: 'error',
              detail: `Error ${this.userService.getErrorMassage()}`,
            });
          }
          this.spinnerService.hideLoading();
        });
      } else {
        this.submitKycForm(formObject);
      }
    } catch (err) {
      let error: any = sessionStorage.getItem('errorMassage')
      this.toastService.add({
        severity: 'error',
        summary: 'Error uploading photo',
        detail: error,
        life: 3000
      });
      return
    }
  }

  // This method matches the previous code's submitKycForm
  submitKycForm(formObject: any) {
    this.candidateService.candidateKycDetailsSubmit(formObject).subscribe({
      next: (response: any) => {
        this.isSubmitting = false;
        this.toastService.add({
          severity: 'success',
          summary: 'KYC verification',
          detail: response?.message,
          life: 3000
        });
        let userDetailObject = { ...this.loginData, isKYC: true };
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
        this.router.navigate(['/id-verification']);
      },
      error: (err: any) => {
        this.isSubmitting = false;
        let error: any = sessionStorage.getItem('errorMassage');
        this.toastService.add({
          severity: 'error',
          summary: 'KYC verification error',
          detail: error,
          life: 3000
        });
      }
    });
  }

  skipVerification(): void {
    // Update login data to indicate KYC is not completed
    let userDetailObject = { ...this.loginData, isKYC: false };
    localStorage.setItem('loginData', JSON.stringify(userDetailObject));
    this.loginData = userDetailObject;
    
    // Navigate back to profile
    this.goBack();
  }

  // Navigation methods
  goBack(): void {
    if (this.userType === 'CANDIDATE') {
      this.router.navigate(['/jobseeker/view-profile']);
    } else {
      this.router.navigate(['/interviewer/view-profile']);
    }
  }

  // Reference management methods
  addReference(): void {
    this.references.push({ supervisor: '', email: '' });
  }

  removeReference(index: number): void {
    if (this.references.length > 0) {
      this.references.splice(index, 1);
    }
  }

  // Camera functionality
  async openCamera(): Promise<void> {
    try {
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.toastService.add({
          severity: 'error',
          summary: 'Camera Not Supported',
          detail: 'Your browser does not support camera access',
          life: 3000
        });
        return;
      }

      // Open modal first
      this.isCameraModalOpen = true;
      this.showCapturedImage = false;
      
      // Force change detection immediately
      this.cdr.detectChanges();
      
      // Wait for modal to open, then request camera access
      setTimeout(async () => {
        try {
          // Request camera access
          this.mediaStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: 'user', // Front camera
              width: { ideal: 640 },
              height: { ideal: 480 }
            }
          });
          
          // Start video preview
          this.startVideoPreview();
        } catch (error: any) {
          console.error('Error accessing camera:', error);
          this.handleCameraError(error);
        }
      }, 500);

    } catch (error: any) {
      console.error('Error opening camera modal:', error);
      this.handleCameraError(error);
    }
  }

  capturePhoto(): void {
    if (!this.videoElement || !this.canvasElement) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Camera elements not found',
        life: 3000
      });
      return;
    }

    this.isCapturing = true;
    
    // Set canvas dimensions to match video
    this.canvasElement.width = this.videoElement.videoWidth;
    this.canvasElement.height = this.videoElement.videoHeight;
    
    // Draw video frame to canvas
    const context = this.canvasElement.getContext('2d');
    if (context) {
      context.drawImage(this.videoElement, 0, 0);
      
      console.log('Canvas dimensions:', this.canvasElement.width, 'x', this.canvasElement.height);
      console.log('Video dimensions:', this.videoElement.videoWidth, 'x', this.videoElement.videoHeight);
      
      // Convert canvas to blob and create file
      console.log('Calling toBlob...');
      this.canvasElement.toBlob((blob) => {
        console.log('toBlob callback called with:', blob);
        if (blob) {
          this.handleSuccessfulCapture(blob);
        } else {
          console.error('Failed to create blob from canvas, trying alternative method...');
          // Fallback: use toDataURL
          const dataURL = this.canvasElement?.toDataURL('image/png', 1.0);
          if (dataURL) {
            console.log('DataURL created:', dataURL.substring(0, 50) + '...');
            this.capturedImage = dataURL;
          } else {
            console.error('Failed to create dataURL from canvas');
            this.toastService.add({
              severity: 'error',
              summary: 'Capture Error',
              detail: 'Failed to capture photo. Please try again.',
              life: 3000
            });
            this.isCapturing = false;
            return;
          }
          this.stopVideoStream();
          this.showCapturedImage = true;
          
          console.log('Fallback: Show captured image set to:', this.showCapturedImage);
          console.log('Fallback: Captured image exists:', !!this.capturedImage);
          
          // Manually trigger change detection
          this.cdr.detectChanges();
          console.log('Fallback: Change detection triggered');
          
          this.toastService.add({
            severity: 'success',
            summary: 'Photo Captured',
            detail: 'Selfie captured successfully (fallback method)',
            life: 2000
          });
        }
        this.isCapturing = false;
        console.log('isCapturing set to false');
      }, 'image/png', 1.0);
    }
  }

  handleSuccessfulCapture(blob: Blob): void {
    // Create a file from the blob
    const file = new File([blob], 'selfie.png', { type: 'image/png' });
    
    // Update form with captured image
    this.kycForm.patchValue({
      selfieImage: file
    });
    
    // Create preview URL
    this.capturedImage = URL.createObjectURL(blob);
    
    // Stop video stream and show captured image immediately
    this.stopVideoStream();
    this.showCapturedImage = true;
    
    // Manually trigger change detection
    this.cdr.detectChanges();
    
    this.toastService.add({
      severity: 'success',
      summary: 'Photo Captured',
      detail: 'Selfie captured successfully',
      life: 2000
    });
  }

  closeCamera(): void {
    this.isCameraModalOpen = false;
    this.showCapturedImage = false;
    this.stopVideoStream();
  }

  closeCameraAndClearImage(): void {
    this.isCameraModalOpen = false;
    this.showCapturedImage = false;
    
    // Only clear image if we're not preserving it
    if (!this.shouldPreserveImage) {
      this.capturedImage = null;
    } else {
      this.shouldPreserveImage = false; // Reset flag
    }
    
    this.stopVideoStream();
  }

  closeCameraPreserveImage(): void {
    this.isCameraModalOpen = false;
    this.showCapturedImage = false;
    this.stopVideoStream();
  }

  stopVideoStream(): void {
    // Stop all tracks in the media stream
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    
    // Clear video element and hide it
    if (this.videoElement) {
      this.videoElement.srcObject = null;
      this.videoElement.style.display = 'none';
      this.videoElement = null;
    }
  }

  retakePhoto(): void {
    console.log('Retake photo clicked');
    
    // Reset state
    this.showCapturedImage = false;
    this.capturedImage = null;
    this.kycForm.patchValue({
      selfieImage: null
    });
    
    // Trigger change detection to update UI
    this.cdr.detectChanges();
    
    // Restart camera
    setTimeout(async () => {
      try {
        this.mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 }
          }
        });
        this.startVideoPreview();
      } catch (error: any) {
        console.error('Error restarting camera:', error);
        this.handleCameraError(error);
      }
    }, 100);
  }

  startVideoPreview(): void {
    this.videoElement = document.getElementById('camera-video') as HTMLVideoElement;
    this.canvasElement = document.getElementById('camera-canvas') as HTMLCanvasElement;
    
    if (this.videoElement && this.mediaStream) {
      this.videoElement.style.display = 'block';
      this.videoElement.srcObject = this.mediaStream;
      this.videoElement.play();
    }
  }

  // Convert base64 string to File object with compression
  convertBase64ToFile(base64String: string): Promise<File> {
    return new Promise((resolve, reject) => {
      try {
        // Always convert to JPEG using canvas for better backend compatibility
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        img.onload = () => {
          // Set canvas dimensions
          canvas.width = img.width;
          canvas.height = img.height;
          
          // Draw image to canvas
          if (ctx) {
            ctx.drawImage(img, 0, 0);
          }
          
          // Convert to JPEG blob
          canvas.toBlob((blob) => {
            if (blob) {
              console.log(`Converted blob size: ${blob.size} bytes, type: image/jpeg`);
              
              // Check file size and compress if needed
              const maxSize = 2 * 1024 * 1024; // 2MB limit
              if (blob.size > maxSize) {
                console.log(`File size exceeds limit, compressing...`);
                this.compressImage(blob, maxSize).then(compressedFile => {
                  resolve(compressedFile);
                }).catch(error => {
                  console.error('Compression failed, using original file:', error);
                  // Fallback to original file even if it's large
                  const fileName = `selfie_fallback_${Date.now()}.jpg`;
                  const file = new File([blob], fileName, { 
                    type: 'image/jpeg',
                    lastModified: Date.now()
                  });
                  console.log(`Fallback file created:`, {
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    lastModified: file.lastModified
                  });
                  resolve(file);
                });
              } else {
                // Create File object with proper properties for IFormFile
                const fileName = `selfie_${Date.now()}.jpg`;
                const file = new File([blob], fileName, { 
                  type: 'image/jpeg',
                  lastModified: Date.now()
                });
                console.log(`File created:`, {
                  name: file.name,
                  size: file.size,
                  type: file.type,
                  lastModified: file.lastModified
                });
                resolve(file);
              }
            } else {
              reject(new Error('Failed to convert image to JPEG'));
            }
          }, 'image/jpeg', 0.8); // 80% quality
        };
        
        img.onerror = () => {
          reject(new Error('Failed to load image for conversion'));
        };
        
        img.src = base64String;
      } catch (error) {
        console.error('Error converting base64 to file:', error);
        reject(error);
      }
    });
  }

  // Compress image to meet size requirements
  compressImage(blob: Blob, maxSize: number): Promise<File> {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions (reduce by 50% each time)
        let width = img.width;
        let height = img.height;
        let quality = 0.8;
        
        // Keep reducing size until it's under the limit
        while (true) {
          canvas.width = width;
          canvas.height = height;
          
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
          }
          
          canvas.toBlob((compressedBlob) => {
            if (compressedBlob) {
              if (compressedBlob.size <= maxSize || quality <= 0.1) {
                const fileName = `selfie_compressed_${Date.now()}.jpg`;
                const file = new File([compressedBlob], fileName, { 
                  type: 'image/jpeg',
                  lastModified: Date.now()
                });
                console.log(`Compressed file created:`, {
                  name: file.name,
                  size: file.size,
                  type: file.type,
                  lastModified: file.lastModified
                });
                resolve(file);
              } else {
                // Reduce quality and try again
                quality -= 0.1;
                width = Math.floor(width * 0.9);
                height = Math.floor(height * 0.9);
              }
            } else {
              reject(new Error('Failed to compress image'));
            }
          }, 'image/jpeg', quality);
          
          if (quality <= 0.1) break;
        }
      };
      
      img.onerror = () => {
        reject(new Error('Failed to load image for compression'));
      };
      
      img.src = URL.createObjectURL(blob);
    });
  }

  // Retry mechanism for photo upload
  uploadPhotoWithRetry(photoFormData: FormData, userID: any, maxRetries: number): Promise<any> {
    return new Promise((resolve, reject) => {
      let attempt = 0;
      
      const tryUpload = () => {
        attempt++;
        console.log(`Photo upload attempt ${attempt}/${maxRetries}`);
        
        this.candidateService.uploadCandidatePhoto(photoFormData, userID).subscribe({
          next: (response: any) => {
            resolve(response);
          },
          error: (error: any) => {
            console.error(`Photo upload attempt ${attempt} failed:`, error);
            
            if (attempt < maxRetries) {
              console.log(`Retrying photo upload in 2 seconds...`);
              setTimeout(() => {
                tryUpload();
              }, 2000);
            } else {
              reject(error);
            }
          }
        });
      };
      
      tryUpload();
    });
  }

  proceedWithPhoto(): void {
    
    // Prevent multiple clicks
    if (this.isProcessingProceed) {
      return;
    }
    
    this.isProcessingProceed = true;
    this.shouldPreserveImage = true; // Set flag to preserve image
    
    if (this.capturedImage) {
      
      // Convert base64 to File object and set in form
      this.convertBase64ToFile(this.capturedImage).then((file: File) => {
        this.kycForm.patchValue({
          selfieImage: file
        });
        this.kycForm.get('selfieImage')?.markAsTouched();
      });
      
      // Close the camera modal but preserve the image
      this.closeCameraPreserveImage();
      
      // Force change detection
      this.cdr.detectChanges();
      
      // Use setTimeout to ensure modal closes properly
      setTimeout(() => {
        this.cdr.detectChanges();
        this.isProcessingProceed = false;
      }, 100);
      
      
      // Show success message
      this.toastService.add({
        severity: 'success',
        summary: 'Photo Selected',
        detail: 'Photo has been added to your verification',
        life: 2000
      });
      
    } else {
      console.error('No captured image available');
      this.toastService.add({
        severity: 'error',
        summary: 'No Photo',
        detail: 'Please capture a photo first',
        life: 3000
      });
      this.isProcessingProceed = false;
    }
  }

  onImageLoad(): void {
  }

  onImageError(): void {
    console.error('Failed to load captured image');
    this.toastService.add({
      severity: 'error',
      summary: 'Image Error',
      detail: 'Failed to display captured image',
      life: 3000
    });
  }

  handleCameraError(error: any): void {
    let errorMessage = 'Unable to access camera';
    
    switch (error.name) {
      case 'NotAllowedError':
        errorMessage = 'Camera access denied. Please allow camera permissions and try again.';
        break;
      case 'NotFoundError':
        errorMessage = 'No camera found on this device.';
        break;
      case 'NotSupportedError':
        errorMessage = 'Camera not supported by this browser.';
        break;
      case 'NotReadableError':
        errorMessage = 'Camera is being used by another application.';
        break;
      default:
        errorMessage = 'Camera access failed. Please try again.';
    }
    
    this.toastService.add({
      severity: 'error',
      summary: 'Camera Error',
      detail: errorMessage,
      life: 5000
    });
  }

  // Cleanup on component destroy
  deleteCapturedImage(): void {
    // Clear the captured image
    this.capturedImage = null;
    
    // Clear the form value
    this.kycForm.patchValue({
      selfieImage: null
    });
    
    // Reset all camera-related state
    this.isCameraModalOpen = false;
    this.showCapturedImage = false;
    this.isCapturing = false;
    this.isProcessingProceed = false;
    this.shouldPreserveImage = false;
    
    // Stop any existing video stream
    this.stopVideoStream();
    
    // Force change detection
    this.cdr.detectChanges();
    
    // Show success message
    this.toastService.add({
      severity: 'success',
      summary: 'Image Deleted',
      detail: 'Captured image has been removed',
      life: 2000
    });
  }

  ngOnDestroy(): void {
    this.closeCamera();
  }
}
