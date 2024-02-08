import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  Inject,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { Panel } from 'primeng/panel';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { JobPostService } from '../job-post.service';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../../shared/services/user.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-job-post-dashboard',
  templateUrl: './job-post-dashboard.component.html',
  styleUrl: './job-post-dashboard.component.scss',
})
export class JobPostDashboardComponent implements OnInit {
  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel1') toggleablePanel1: Panel | any;
  @ViewChild('toggleablePanel2') toggleablePanel2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;

  pageSizeOption: any[] = [
    { name: 20, value: 20 },
    { name: 30, value: 30 },
    { name: 40, value: 40 },
  ];

  sortByOption: any[] = [
    { name: 'Posted Date', value: 'posted_date' },
    { name: 'Active', value: 'active' },
    { name: 'Inactive', value: 'inactive' },
  ];

  isSufficientCreditJobModal = false;
  filterFormGroup: any;
  loginData: any = '';

  jobStatus: any[] = [
    {
      title: 'Draft',
      value: 30,
    },
    {
      title: 'Open',
      value: 30,
    },
    {
      title: 'Onhold',
      value: 30,
    },
    {
      title: 'Closed',
      value: 30,
    },
    {
      title: 'Cancelled',
      value: 30,
    },
  ];

  jobType: any[] = [
    {
      title: 'Full Time',
      value: 30,
    },
    {
      title: 'Part Time',
      value: 30,
    },
  ];

  jobPostedBy: any[] = [
    {
      title: 'Me',
      value: 30,
    },
    {
      title: 'rathiba@scadea.com',
      value: 30,
    },
    {
      title: 'narendra@scadea.com',
      value: 30,
    },
    {
      title: 'ashish@scadea.com',
      value: 30,
    },
    {
      title: 'suresh@scadea.com',
      value: 30,
    },
  ];

  sampleJd = {
    name: 'Web Developer',
    job_code: 'HBJ001',
    candidates_Applied: 200,
    open_position: 3,
    status: 'open',
    location: 'Hyderabad, India',
    posted_by: 'Rathibha',
    postedOn: '19-01-2024',
    jobStatus: 'Reopen',
  };

  jobDescription = [
    {
      name: 'Web Developer',
      job_code: 'HBJ001',
      candidates_Applied: 200,
      open_position: 3,
      status: 'open',
      location: 'Hyderabad, India',
      posted_by: 'Rathibha',
      postedOn: '19-01-2024',
      jobStatus: 'Reopen',
    },
    {
      name: 'Software Engineer',
      job_code: 'SE002',
      candidates_Applied: 150,
      open_position: 2,
      status: 'closed',
      location: 'Bangalore, India',
      posted_by: 'Karthik',
      postedOn: '21-01-2024',
      jobStatus: 'Repost',
    },
    {
      name: 'Data Analyst',
      job_code: 'DA003',
      candidates_Applied: 180,
      open_position: 5,
      status: 'cancelled',
      location: 'Mumbai, India',
      posted_by: 'Shreya',
      postedOn: '22-01-2024',
      jobStatus: 'New',
    },
    {
      name: 'UI/UX Designer',
      job_code: 'UXD004',
      candidates_Applied: 120,
      open_position: 4,
      status: 'onhold',
      location: 'Chennai, India',
      posted_by: 'Nandini',
      postedOn: '23-01-2024',
      jobStatus: 'Reopen',
    },
    {
      name: 'Network Administrator',
      job_code: 'NA005',
      candidates_Applied: 220,
      open_position: 1,
      status: 'open',
      location: 'Delhi, India',
      posted_by: 'Vikram',
      postedOn: '24-01-2024',
      jobStatus: 'Repost',
    },
    {
      name: 'Java Developer',
      job_code: 'JD006',
      candidates_Applied: 170,
      open_position: 2,
      status: 'closed',
      location: 'Pune, India',
      posted_by: 'Arun',
      postedOn: '25-01-2024',
      jobStatus: 'New',
    },
    {
      name: 'Mobile App Developer',
      job_code: 'MAD007',
      candidates_Applied: 130,
      open_position: 3,
      status: 'open',
      location: 'Jaipur, India',
      posted_by: 'Meera',
      postedOn: '26-01-2024',
      jobStatus: 'Reopen',
    },
    {
      name: 'Database Administrator',
      job_code: 'DBA008',
      candidates_Applied: 190,
      open_position: 1,
      status: 'cancelled',
      location: 'Kolkata, India',
      posted_by: 'Sujit',
      postedOn: '27-01-2024',
      jobStatus: 'Repost',
    },
    {
      name: 'Frontend Developer',
      job_code: 'FED009',
      candidates_Applied: 110,
      open_position: 4,
      status: 'onhold',
      location: 'Ahmedabad, India',
      posted_by: 'Preeti',
      postedOn: '28-01-2024',
      jobStatus: 'New',
    },
    {
      name: 'System Analyst',
      job_code: 'SA010',
      candidates_Applied: 250,
      open_position: 2,
      status: 'open',
      location: 'Lucknow, India',
      posted_by: 'Rajat',
      postedOn: '29-01-2024',
      jobStatus: 'Reopen',
    },
  ];

  items = [
    {
      label: 'Edit',
      command: () => {},
    },
    {
      label: 'On Hold',
      command: () => {},
    },
    {
      label: 'Close',
      command: () => {},
    },
    {
      label: 'Cancel',
      command: () => {},
    },
  ];

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private loadingService: LoadingSpinnerService,
    private router: Router,
    private route: ActivatedRoute,
    private jobPostService: JobPostService,
    private toastService: MessageService,
    private userService: UserService
  ) {
    if (isPlatformBrowser(this.platformId)) {
      if (this.route?.snapshot?.queryParams['isCreditSufficient']) {
        this.isSufficientCreditJobModal = true;
      }
    }
  }

  ngOnInit(): void {
    this.filterFormGroup = new FormGroup({
      pageSize: new FormControl(20),
      sortBy: new FormControl('posted_date'),
    });

    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }
    }
  }

  ngAfterViewInit(): void {
    this.toggleablePanel.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel1.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel1.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel2.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel2.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel3.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel3.expandIcon = 'pi pi-chevron-up';
  }

  getColorBasedOnStatus(value: any): string {
    switch (value) {
      case 'open':
        return 'green';
      case 'closed':
        return 'red';
      case 'cancelled':
        return 'orange';
      case 'onhold':
        return 'blue';
      default:
        return 'black'; // Default color if status doesn't match any condition
    }
  }

  getColorBasedOnJobStatus(value: any): string {
    switch (value) {
      case 'Reopen':
        return '#1BA80F';
      case 'New':
        return '';
      case 'Repost':
        return '#17A1FA';
      default:
        return ''; // Default color if status doesn't match any condition
    }
  }

  public postJob(): void {
    // this.router.navigate(['/company/jobs/post-job']);
    const companyCode = this.loginData?.companyCode;
    this.loadingService.showLoading();
    this.jobPostService
      ?.checkCreditSufficient(companyCode, 'CREATEJOB')
      ?.subscribe(
        (res) => {
          this.loadingService.hideLoading();
          if (res?.data) {
            this.router.navigate(['/company/jobs/post-job']);
          } else {
            this.isSufficientCreditJobModal = true;
            // this.toastService.add({
            //   summary: 'POST JOB',
            //   severity: 'error',
            //   detail: `You don't have sufficient balance for proceeding to post a Job. Please check your subscription or plan.`,
            // });
          }
        },
        (err) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Create Profile',
            severity: 'error',
            detail: `Error ${this.userService.getErrorMassage()}`,
          });
        }
      );
  }
}
