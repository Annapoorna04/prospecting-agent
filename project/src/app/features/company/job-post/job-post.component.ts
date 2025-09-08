import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import {
  take,
  forkJoin,
  map,
  Subject,
  Subscription,
  debounceTime,
  distinctUntilChanged,
} from 'rxjs';
import { JobPostService } from './job-post.service';
import { IMasterData } from '../../../shared/models/master-data.model';
import {
  IJobPostLocation,
  IJobPostSkill,
  ISkill,
} from './models/job-post.model';
import { skills } from './enum/job-masters-enum';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'hb-job-post',
  templateUrl: './job-post.component.html',
  styleUrls: ['./job-post.component.scss'],
})
export class JobPostComponent implements OnInit, OnDestroy {
  loginData:any = '';
  constructor(
    private jobPostService: JobPostService,
    private store: Store<IAppState>,
    private router: Router,
    private toastService: MessageService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object
    ) {
    //  if(isPlatformBrowser(this.platformId)){
    //    if(this.route?.snapshot?.queryParams['isCreditSufficient']) {
    //      this.isSufficientCreditJobModal = true;
    //     }
    //   }
     }
  items: any = [];
  gridColumns: any = [];
  activeJobPosts: any = [];
  closedJobPosts: any = [];
  gridActions: any = [];
  deleteJobPostModal: boolean = false;
  currentJobPostID = 0;
  displayActionModal: boolean = false;
  selectedJobsFilter: string = '';
  private readonly searchSubject = new Subject<string>();
  private searchSubscription!: Subscription;
  public searchData: string = '';
  isSufficientCreditJobModal = false;

  jobFilters: any = [
    { name: 'Active', code: 'active' },
    { name: 'Onhold', code: 'onhold' },
    { name: 'Fulfilled', code: 'fulfilled' },
    { name: 'Cancelled', code: 'cancelled' },
  ];
  ngOnInit() {
    if(isPlatformBrowser(this.platformId)){
      let data = localStorage.getItem('loginData');
      if(data){
        this.loginData = JSON.parse(data);
      }
    }

    this.searchSubscription = this.searchSubject
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe((results) => {
        this.searchData = results;
      });
    this.items = [
      { label: 'Bot interview', icon: 'pi pi-android', url: '' },
      {
        label: 'Virtual interview',
        icon: 'pi pi-desktop',
        routerLink: '/company/schedule-interview',
      },
      { label: 'In-peron interview', icon: 'pi pi-users', url: '' },
    ];

    this.gridColumns = [
      {
        title: 'JobCode',
        field: 'jobCode',
        sortable: true,
        filter: { type: 'text', display: null, matchMode: null },
      },
      {
        title: 'Job Title',
        field: 'title',
        sortable: true,
        filter: { type: 'text', display: null, matchMode: null },
      },
      {
        title: 'Point of Contact',
        field: 'pointOfContact',
        sortable: true,
        filter: { type: 'text', display: null, matchMode: null },
      },
      {
        title: 'Candidates in Pipeline',
        field: 'candidateInPipeline',
        sortable: true,
        filter: { type: 'text', display: null, matchMode: null },
      },
      {
        title: 'Days Opened',
        field: 'daysOpened',
        sortable: true,
        filter: { type: 'text', display: null, matchMode: null },
      },
      {
        title: 'Interviews',
        field: 'candidatesInterview',
        sortable: true,
        filter: { type: 'text', display: null, matchMode: null },
      },
      {
        title: 'Location',
        field: 'location',
        sortable: true,
        filter: { type: 'text', display: null, matchMode: null },
      },
      {
        title: 'Status',
        field: 'status',
        sortable: false,
        filter: { type: 'text', display: null, matchMode: null },
      },
    ];

    this.gridActions = [
      {
        text: 'View',
        action: 'VIEW',
        icon: 'pi pi-eye',
        classList:
          'schedule-action-eye hb-action-icon hb-view-action action-icon',
        imgSrc: '',
        tooltipMsg: 'View'
      },
      {
        text: 'Clone',
        action: 'CLONE',
        icon: 'pi pi-clone',
        classList: 'schedule-job-action-clone action-icon',
        imgSrc: './../../../../../assets/images/clone-icon.svg',
        tooltipMsg: 'Clone'
      },
      {
        text: 'Edit',
        action: 'EDIT',
        icon: 'pi pi-pencil',
        classList:
          'schedule-job-action-edit hb-action-icon-edit hb-edit-action action-icon',
        // imgSrc: './../../../../../assets/images/icon_edit.png',
        tooltipMsg: 'Edit'
      },
      {
        text: 'Delete',
        action: 'DELETE',
        icon: 'pi pi-trash',
        classList: 'schedule-action-trash hb-action-icon hb-danger-action action-icon',
        tooltipMsg: 'Delete'  
      },
    ];

    this.loadGridData();
  }


  public postJob():void {

    // this.router.navigate(['/company/jobs/post-job']);
    // const companyCode = this.loginData?.companyCode;
    // this.loadingService.showLoading();
    // this.jobPostService?.checkCreditSufficient(companyCode,'CREATEJOB')?.subscribe((res)=>{
    //   this.loadingService.hideLoading();
    //   if(res?.data)
    //   {
    //     this.router.navigate(['/company/jobs/post-job']);
    //   }
    //   else{
    //     this.isSufficientCreditJobModal = true;
    //     // this.toastService.add({
    //     //   summary: 'POST JOB',
    //     //   severity: 'error',
    //     //   detail: `You don't have sufficient balance for proceeding to post a Job. Please check your subscription or plan.`,
    //     // });
    //   }

    // },
    // (err)=>{
    //   this.loadingService.hideLoading();
    //   this.toastService.add({
    //     summary: 'Create Profile',
    //     severity: 'error',
    //     detail: `Error ${this.userService.getErrorMassage()}`,
    //   });
    // })
    this.router.navigate(['/company/jobs/post-job']);
  }

  public onSearchQueryInput(event: Event): void {
    const searchQuery = (event.target as HTMLInputElement).value;
    this.searchSubject.next(searchQuery?.trim());
  }

  loadGridData() {
    let companyId = this.jobPostService.getCompanyId();
    this.loadingService.showLoading();
    forkJoin({
      jobPosts: this.jobPostService.getJobPostByCompanyId(companyId),
      masterData: this.store.pipe(select(selectMasterData), take(1)),
    })
      .pipe(
        map(
          (response: {
            masterData: IMasterData;
            jobPosts: any;
          }) => {
            this.loadingService.hideLoading();
            const jobPostList = response?.jobPosts?.data?.map((resp: any) => {
              return {
                jobCode: resp.jobPostID,
                title: resp.title,
                pointOfContact: resp.hiringManagerFullName,
                candidateInPipeline: resp.candidateInPipeline,
                daysOpened: resp.daysOpened,
                candidatesInterview: resp.candidatesInterviewed,
                location: this.getCountryString(response.masterData, resp.jobPostLocations),
                cityNames: this.getCityNames(response.masterData, resp.jobPostLocations),
                jobPostStatus: resp.status,
                jobPostLocations: resp.jobPostLocations,
                status: resp.status,
              };
            });
            this.activeJobPosts = jobPostList;
          }
        )
      )
      .subscribe({
        next: (value: void) => {
          this.loadingService.hideLoading();
        },
        error: (error: any) => {
          const errorMessage = this.userService.getErrorMassage();
          const result = errorMessage === "undefined" ? 'occurred.' : errorMessage;
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'List Jobs',
            severity: 'error',
            detail: `Error ${result}`,
          });
          this.loadingService.hideLoading();
        }
      });
      
  }

  onFilterChange(selectedJobsFilter: string) {
    // if(selectedJobsFilter==='Hiring Manager')
    // this.activeJobPosts.filter((f:any)=>)
  }

  getCountryString(
    masterData: IMasterData,
    locations: IJobPostLocation[]
  ): string {
    let locString = '';
    locations.forEach((loc) => {
      const city =
        masterData?.cities?.find((d) => d.cityID === loc.cityID)?.cityName ??
        '';
      const state =
        masterData?.states?.find((f) => f.stateID === loc.stateID)?.stateName ??
        '';
      const country =
        masterData?.countries?.find((f) => f.countryID === loc.countryID)
          ?.countryName ?? '';

      locString += `${city}-${state}-${country},`;
    });
    return locString.substring(0, locString.length - 1);
  }

  getCityNames(
    masterData: IMasterData,
    locations: IJobPostLocation[]
  ): string {
    if (!locations || locations.length === 0) {
      return '—';
    }
    
    const cityNames = locations.map((loc) => {
      const city = masterData?.cities?.find((d) => d.cityID === loc.cityID)?.cityName ?? 'Unknown City';
      return city;
    });
    
    return cityNames.join(', ');
  }

  getSkillString(jobPostSkills: IJobPostSkill[]): string {
    const lstSkill = Object.keys(skills)
      .filter((f) => Number(f) || f === '0')
      .map((index: any) => {
        return {
          skillName: skills[index],
          skillID: index,
        } as ISkill;
      });
    let skillString = '';
    jobPostSkills.forEach((js) => {
      const name =
        lstSkill.find((f) => Number(f.skillID) === js.skillID)?.skillName ?? '';
      skillString += `${name},`;
    });
    return skillString.substring(0, skillString.length - 1);
  }

  handleActionEvents(event: any) {
    if (event.action === 'REJECT') {
      this.displayActionModal = true;
    } else if (event.action.toLowerCase() === 'View') {
      this.router.navigate([
        'company',
        'jobs',
        'view-jobs',
        event.data.jobCode,
      ]);
      
    }
    else if (event.action.toLowerCase() === 'edit') {
      this.router.navigate([
        'company',
        'jobs',
        'view-jobs',
        event.data.jobCode,
      ], {
        queryParams: { showEditJobs: 'true' }
      });
    }
    else if (event.action.toLowerCase() === 'clone') {
      this.router.navigate([
        'company',
        'jobs',
        'clone-jobs',
        event.data.jobCode,
      ]);
    }
    else if (event.action.toLowerCase() === 'delete') {
      this.currentJobPostID = event.data.jobCode;  // Here jobCode -> jobPostID
      this.deleteJobPostModal = true;
    }
  }

  onJobPostDelete(): void {
    this.loadingService.showLoading();
    this.deleteJobPostModal = false;
    this.jobPostService.deleteJobPost(this.currentJobPostID)
      .subscribe({
        next: (response: any) => {
          if (response.statusCode === 200) {
            this.loadGridData();
            this.toastService.add({
              summary: 'Delete JobPost',
              severity: 'success',
              detail: 'Jobpost deleted successfully..'
            });
          } else {
            this.toastService.add({
              summary: 'Delete JobPost',
              severity: 'error',
              detail: 'Jobpost deletion failed..'
            });
          }
          this.deleteJobPostModal = false;
        },
        error: (error) => {
          this.toastService.add({
            summary: 'Delete JobPost',
            severity: 'error',
            detail: 'Jobpost deletion failed..'
          });
          this.deleteJobPostModal = false;
        },
        complete: () => {
          this.loadingService.hideLoading();
        }
      });
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }
}
