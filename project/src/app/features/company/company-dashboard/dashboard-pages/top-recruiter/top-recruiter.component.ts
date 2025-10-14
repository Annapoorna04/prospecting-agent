import { Component, Input, OnInit, OnChanges, SimpleChanges, Output, EventEmitter } from '@angular/core';
import { CompanyService } from '../../../services/company.service';
import { UserService } from '../../../../../shared/services/user.service';
import { ITopRecruiterItem } from '../../../models/company.model';

@Component({
  selector: 'hb-top-recruiter',
  templateUrl: './top-recruiter.component.html',
  styleUrl: './top-recruiter.component.scss'
})
export class TopRecruiterComponent implements OnInit, OnChanges {
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  @Output() onStartLoading = new EventEmitter<void>();
  @Output() onFinishLoading = new EventEmitter<void>();
  recruiters: ITopRecruiterItem[] = [];

  constructor(private companyService: CompanyService, private userService: UserService) {}

  ngOnInit(): void {
    this.loadTopRecruiters();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['dateFilterParams'] || changes['selectedUser']) {
      this.loadTopRecruiters();
    }
  }

  loadTopRecruiters(): void {
    this.onStartLoading.emit();
    const loginData: any = this.userService.getLoginData();
    const companyID = loginData?.companyID;
    if (companyID) {
      // Add date filtering parameters if available
      const params: any = { companyID };
      if (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) {
        params.startDate = this.dateFilterParams.startDate;
        params.endDate = this.dateFilterParams.endDate;
      }
      if (this.selectedUser?.userID) {
        params.selectedUserID = this.selectedUser.userID;
      }
      
      this.companyService.getTopRecruiters(companyID).subscribe({
        next: (res) => {
          if (res?.success && res?.data) {
            this.recruiters = res.data;
          }
          this.onFinishLoading.emit();
        },
        error: (err) => {
          // Optionally handle error
          this.onFinishLoading.emit();
        }
      });
    } else {
      this.onFinishLoading.emit();
    }
  }

  // Get initials from name (e.g., "Proton test" -> "PT")
  getInitials(name: string): string {
    if (!name || name.trim() === '') return '?';
    
    const words = name.trim().split(' ');
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    } else {
      return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
    }
  }

  // Get color for initials circle based on name
  getInitialsColor(recruiter: ITopRecruiterItem): string {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ];
    
    const name = recruiter.name || 'Unknown';
    const hash = name.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    return colors[Math.abs(hash) % colors.length];
  }
}
