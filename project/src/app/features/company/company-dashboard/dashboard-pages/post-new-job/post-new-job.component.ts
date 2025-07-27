import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-post-new-job',
  templateUrl: './post-new-job.component.html',
  styleUrl: './post-new-job.component.scss'
})
export class PostNewJobComponent {
  constructor(private router: Router) {}
  navigateToPostNewJob() {
    this.router.navigate(['company/jobs/post-job']);
  }
  navigateToInviteCompanyMember() {
    this.router.navigate(['/company/users/add-user']);
  }
  navigateToInviteJobseekers() {
    this.router.navigate(['/company/jobseekers/add']);
  }
  navigateToInviteFreelanceInterviewers() {
    this.router.navigate(['/company/freelancers/add']);
  }
}
