import { Component } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { take, forkJoin, map, switchMap } from 'rxjs';
import { JobPostService } from './job-post.service';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { IJobPost, IJobPostLocation, IJobPostSkill, ISkill } from './models/job-post.model';
import { skills } from './enum/job-masters-enum';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { ICompany } from 'src/app/core/interfaces/company';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-job-post',
  templateUrl: './job-post.component.html',
  styleUrls: ['./job-post.component.scss']
})
export class JobPostComponent {

  constructor(private jobPostService: JobPostService, private store: Store<IAppState>, private router: Router) { }

  items: any = [];
  gridColumns: any = [];
  activeJobPosts: any = [];
  closedJobPosts: any = [];

  displayActionModal: boolean = false;

  ngOnInit() {

    this.items = [
      { label: 'Bot interview', icon: 'pi pi-android', url: '' },
      { label: 'Virtual interview', icon: 'pi pi-desktop', url: '' },
      { label: 'In-peron interview', icon: 'pi pi-users', url: '' },
    ];
    this.gridColumns = [
      { title: 'Job ID', field: 'jobPostID', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Job title', field: 'title', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Job type', field: 'jobTypeID', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Skills', field: 'jobPostSkills', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Location', field: 'jobPostLocations', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
    ];
    this.loadGridData();
  }

  loadGridData() {
    this.store.pipe(select(selectCurrentCompany), take(1), switchMap((companyData: ICompany | null) => {
      return forkJoin({
        jobPosts: this.jobPostService.getJobPostByCompanyId(companyData?.companyID ?? 0),
        masterData: this.store.pipe(select(selectMasterData), take(1))
      }).pipe(map((response: { masterData: IMasterData; jobPosts: IJobPost[]; }) => {
        const jobPostList = response.jobPosts?.map(resp => {
          return {
            jobPostID: resp.jobPostID,
            title: resp.title,
            jobTypeID: response.masterData.jobTypes ? response.masterData.jobTypes.find(f => f.jobTypeID === resp.jobTypeID)?.jobTypeName : '',
            jobPostSkills: resp.jobPostSkills ? this.getSkillString(resp.jobPostSkills) : '',
            jobPostLocations: resp.jobPostLocations ? this.getCountryString(response.masterData, resp.jobPostLocations) : '',
            isActive: resp.isActive
          };
        });
        this.activeJobPosts = jobPostList.filter(f => f.isActive).sort((a,b)=> a.jobPostID > b.jobPostID ? 1 : -1);
        this.closedJobPosts = jobPostList.filter(f => !f.isActive).sort((a,b)=> a.jobPostID > b.jobPostID ? 1 : -1);
      }));
    })).subscribe();
  }

  getCountryString(masterData: IMasterData, locations: IJobPostLocation[]): string {
    var locString = '';
    locations.forEach(loc => {
      const city = masterData?.cities?.find(d => d.cityID === loc.cityID)?.cityName ?? '';
      const state = masterData.states.find(f => f.stateID === loc.stateID)?.stateName ?? '';
      const country = masterData.countries.find(f => f.countryID === loc.countryID)?.countryName ?? '';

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
    console.log('Action Event from grid:', event);
    if (event.action === 'REJECT') {
      this.displayActionModal = true;
    } else if (event.action.toLowerCase() === 'view') {
      this.router.navigate(['company', 'jobs', 'view-jobs', event.data.jobPostID]);
    }
  }

}
