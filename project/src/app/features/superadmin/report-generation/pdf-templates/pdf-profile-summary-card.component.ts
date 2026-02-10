import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonService } from '../../../../shared/services/common.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'hb-pdf-profile-summary-card',
  templateUrl: './pdf-profile-summary-card.component.html',
  styleUrls: ['./pdf-profile-summary-card.component.scss']
})
export class PdfProfileSummaryCardComponent implements OnInit, OnDestroy {
  @Input() company: any;
  
  companyLogoUrl: string = '../../../../assets/icons/logo-1 1.svg';
  private subscriptions: Subscription[] = [];

  constructor(private commonService: CommonService) {}

  ngOnInit(): void {
    this.loadCompanyLogo();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    // Clean up object URLs to prevent memory leaks
    if (this.companyLogoUrl && this.companyLogoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.companyLogoUrl);
    }
  }

  onImageError(event: any): void {
    // Fallback to default logo if image fails to load
    event.target.src = '../../../../assets/icons/logo-1 1.svg';
  }

  loadCompanyLogo(): void {
    // Check for companyLogo or companyLogoPath (handle both camelCase and PascalCase)
    const logoPath = this.company?.companyLogo || 
                     this.company?.companyLogoPath || 
                     this.company?.CompanyLogo || 
                     this.company?.CompanyLogoPath;
    
    if (logoPath) {
      // Fetch logo from blob storage and convert to data URL for PDF rendering
      const sub = this.commonService.getFiles(logoPath).subscribe({
        next: (blob: Blob) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            this.companyLogoUrl = reader.result as string;
          };
          reader.onerror = () => {
            // Keep default logo on error
            this.companyLogoUrl = '../../../../assets/icons/logo-1 1.svg';
          };
          reader.readAsDataURL(blob);
        },
        error: () => {
          // Keep default logo on error
          this.companyLogoUrl = '../../../../assets/icons/logo-1 1.svg';
        }
      });
      this.subscriptions.push(sub);
    } else {
      // Use default logo if no logo path is provided
      this.companyLogoUrl = '../../../../assets/icons/logo-1 1.svg';
    }
  }
}

