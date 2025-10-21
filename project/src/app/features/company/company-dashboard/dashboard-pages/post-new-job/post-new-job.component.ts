import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-post-new-job',
  templateUrl: './post-new-job.component.html',
  styleUrl: './post-new-job.component.scss'
})
export class PostNewJobComponent {
  @Input() isEmptyState: boolean = false;
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  constructor(private router: Router) {}

  // Dialog visibility flags for invite actions
  showInviteDialog: boolean = false;
  inviteType: 'company' | 'jobseeker' | 'freelancer' = 'company';
  navigateToPostNewJob() {
    this.router.navigate(['company/jobs/post-job']);
  }

  showAiHiringPopup(): void {
    this.router.navigate(['/company/jobs'], { 
      queryParams: { showAiHiringPopup: 'true' } 
    });
  }
  navigateToInviteCompanyMember() {
    this.inviteType = 'company';
    this.showInviteDialog = true;
  }
  navigateToInviteJobseekers() {
    this.inviteType = 'jobseeker';
    this.showInviteDialog = true;
  }
  navigateToInviteFreelanceInterviewers() {
    this.inviteType = 'freelancer';
    this.showInviteDialog = true;
  }

  // Optional close helpers (can also be handled by onHide in template)
  closeInviteDialog() { this.showInviteDialog = false; }
}
