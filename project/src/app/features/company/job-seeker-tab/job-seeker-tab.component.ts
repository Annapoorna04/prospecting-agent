import { Component, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';
import { CandidateProfileViewComponent } from '../candidate-profile/candidate-profile.component';

@Component({
  selector: 'hb-job-seeker-tab',
  templateUrl: './job-seeker-tab.component.html',
  styleUrl: './job-seeker-tab.component.scss'
})
export class JobSeekerTabComponent {
  @Input() fromInnerTab = false
  activeTabIndex = 0;
  candidateID: any;
  companyID: any;

  constructor(private router: Router,
    private route: ActivatedRoute,
    private userService: UserService
  ) {
    this.companyID = this.userService.getLoginData()
    this.companyID = this.companyID.companyID
    this.route.queryParams.subscribe((params: any) => {

      this.route.paramMap.subscribe((e: any) => {
        if (e.params) {
          this.candidateID = e.params.id
        }
      })

      // if (params?.candidateID) {
      //   this.candidateID = params?.candidateID
      //   console.log("this.candidateID param:::"+this.candidateID);
      // } else {
      //   // this.toastService.add({
      //   //   severity: 'error',
      //   //   summary: 'User Profile',
      //   //   detail: `Company user profile not available.`
      //   // });
      // }
    })
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const tabIndex = params['activeTab'];
      this.activeTabIndex = tabIndex ? +tabIndex : 0;
    });
  }

  changeIndex(index: any) {
    this.activeTabIndex = index.index
    this.router.navigateByUrl(`company/job-seeker-profile-tab/${this.candidateID}?activeTab=${index.index}`)
  }

}
