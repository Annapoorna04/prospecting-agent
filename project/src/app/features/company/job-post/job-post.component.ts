import { Component } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { take, forkJoin, map, switchMap } from 'rxjs';
import { JobPostService } from './job-post.service';
import { IMasterData } from '../../../shared/models/master-data.model';
import { IJobPost, IJobPostLocation, IJobPostNewResponse, IJobPostSkill, ISkill } from './models/job-post.model';
import { skills } from './enum/job-masters-enum';
import { selectCurrentCompany } from '../../../core/store/company/company.selectors';
import { ICompany } from '../../../core/interfaces/company';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-job-post',
  templateUrl: './job-post.component.html',
  styleUrls: ['./job-post.component.scss']
})
export class JobPostComponent {

  constructor(private jobPostService: JobPostService, private store: Store<IAppState>, private router: Router, private toastService: MessageService) { }
  items: any = [];
  gridColumns: any = [];
  activeJobPosts: any = [];
  closedJobPosts: any = [];
  gridActions: any = [];
  deleteJobPostModal: boolean = false;
  currentJobPostID = 0;
  displayActionModal: boolean = false;
  selectedJobsFilter: string = '';
  jobFilters: any = [ 
    { name: 'Active', code: 'active' },
    { name: 'Onhold', code: 'onhold' },
    { name: 'Fulfilled', code: 'fulfilled' },
    { name: 'Cancelled', code: 'cancelled' },
  ];
//   jobSort: any =  [ { name: 'Job Title', code: 'JT' },
//   { name: 'Hiring Manager', code: 'HM' },
//   { name: 'Candidates Interview', code: 'CI' },
// ];
  
  ngOnInit() {
    this.items = [
      { label: 'Bot interview', icon: 'pi pi-android', url: '' },
      { label: 'Virtual interview', icon: 'pi pi-desktop', routerLink: '/company/schedule-interview' },
      { label: 'In-peron interview', icon: 'pi pi-users', url: '' },
    ];
    this.gridColumns = [
      { title: 'Job Code', field: 'jobCode', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Job Title', field: 'title', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Point of Contact', field: 'pointOfContact', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Candidates in Pipeline', field: 'candidateInPipeline', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Days Opened', field: 'payScalePeriod', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Candidates Interview', field: 'jobPostSkills', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Location', field: 'jobPostLocations', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Status', field: 'status', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
    ];

    this.gridActions = [
      { text: 'View', action: 'VIEW', icon: 'pi pi-eye', classList: 'schedule-action-eye hb-action-icon hb-view-action', imgSrc: ''},
      { text: 'Clone', action: 'CLONE', icon: '', classList: 'hb-action-clone-icon', imgSrc: './../../../../../assets/images/addsquare.png'},
      { text: 'Edit', action: 'EDIT', icon: '', classList: 'schedule-action-edit hb-action-icon-edit hb-edit-action', imgSrc: './../../../../../assets/images/icon_edit.png'},
      { text: 'Delete', action: 'DELETE', icon: 'pi pi-trash', classList: 'schedule-action-trash hb-action-icon hb-danger-action' }
    ];

    this.loadGridData();
  }

  loadGridData() {
    this.store.pipe(select(selectCurrentCompany), take(1), switchMap((companyData: ICompany | null) => {
      return forkJoin({
        jobPosts: this.jobPostService.getJobPostByCompanyId(companyData?.companyID ?? 0),
        masterData: this.store.pipe(select(selectMasterData), take(1))
      }).pipe(map((response: { masterData: IMasterData; jobPosts: IJobPostNewResponse[]; }) => {
        console.log("Job Posts:",response.jobPosts);
        const jobPostList = response.jobPosts?.map(resp => {
          return {
            jobCode: resp.jobPostCode,
            title: resp.title,
            pointOfContact: resp.description,
            payScalePeriod: resp.payScalePeriod,
            candidateInPipeline: resp.modeOfWork,
            hiringManager: resp.description,
            jobPostID: resp.jobPostID,
            jobPostStatus: resp.status,
            jobPostSkills: resp.jobPostSkills ? this.getSkillString(resp.jobPostSkills) : '',
            jobPostLocations: resp.jobPostLocations ? this.getCountryString(response.masterData, resp.jobPostLocations) : '',
            status: resp.status,
            // isActive: resp.isActive
          };
        });
        this.activeJobPosts = jobPostList;
        // this.activeJobPosts = jobPostList.filter(f => f.isActive).sort((a, b) => a.jobPostID > b.jobPostID ? 1 : -1);
        // this.closedJobPosts = jobPostList.filter(f => !f.isActive).sort((a, b) => a.jobPostID > b.jobPostID ? 1 : -1);
      }));
    })).subscribe();
    // this.activeJobPosts = this.jobpostFakeData;
  }

  

  onFilterChange(selectedJobsFilter: string) {
    // if(selectedJobsFilter==='Hiring Manager')
    // this.activeJobPosts.filter((f:any)=>)
  }

  getCountryString(masterData: IMasterData, locations: IJobPostLocation[]): string {
    console.log({ masterData:masterData, locations:locations})
    var locString = '';
    locations.forEach(loc => {
      const city = masterData?.cities?.find(d => d.cityID === loc.cityID)?.cityName ?? '';
      const state = masterData?.states?.find(f => f.stateID === loc.stateID)?.stateName ?? '';
      const country = masterData?.countries?.find(f => f.countryID === loc.countryID)?.countryName ?? '';

      locString += `${city}-${state}-${country},`;
    });
    return locString.substring(0, locString.length - 1);
  };

  getSkillString(jobPostSkills: IJobPostSkill[]): string {
    const lstSkill = Object.keys(skills).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          skillName: skills[index],
          skillID: index
        } as ISkill
      });
    var skillString = '';
    jobPostSkills.forEach(js => {
      const name = lstSkill.find(f => Number(f.skillID) === js.skillID)?.skillName ?? ''
      skillString += `${name},`
    });
    return skillString.substring(0, skillString.length - 1);
  }

  handleActionEvents(event: any) {
    if (event.action === 'REJECT') {
      this.displayActionModal = true;
    } else if (event.action.toLowerCase() === 'view') {
      this.router.navigate(['company', 'jobs', 'view-jobs', event.data.jobPostID]);
    } else if (event.action.toLowerCase() === 'delete') {
      this.currentJobPostID = event.data.jobPostID;
      this.deleteJobPostModal = true;
    }
  }

  onJobPostDelete():void {
    // this.jobPostService.deleteJobPost(this.currentJobPostID)
    //   .subscribe({
    //     next: (response: any) => {
    //       if (response.statusCode === 200) {
    //         this.loadGridData();
    //         this.toastService.add({
    //           summary: 'Delete JobPost',
    //           severity: 'success',
    //           detail: 'Jobpost deleted successfully..'
    //         });
    //       } else {
    //         this.toastService.add({
    //           summary: 'Delete JobPost',
    //           severity: 'error',
    //           detail: 'Jobpost deletion failed..'
    //         });
    //       }
    //       this.deleteJobPostModal = false;
    //     },
    //     error: (error) => {
    //       this.toastService.add({
    //         summary: 'Delete JobPost',
    //         severity: 'error',
    //         detail: 'Jobpost deletion failed..'
    //       });
    //       this.deleteJobPostModal = false;
    //     }
    //   });
  }
}
