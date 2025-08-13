import { Component, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';

@Component({
  selector: 'hb-job-seeker-tab',
  templateUrl: './job-seeker-tab.component.html',
  styleUrl: './job-seeker-tab.component.scss'
})
export class JobSeekerTabComponent {
  @Input() fromInnerTab = false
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
    })
  }

  ngOnInit(): void {
    // Tab management is now handled in the candidate profile component
  }
}
