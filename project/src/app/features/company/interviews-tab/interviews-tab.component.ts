import { Component, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';

@Component({
  selector: 'hb-interviews-tab',
  standalone: false,
  templateUrl: './interviews-tab.component.html',
  styleUrl: './interviews-tab.component.scss'
})
export class InterviewsTabComponent {
  @Input() fromInnerTab = false
  activeTabIndex = 0;
  companyID: any;
  constructor(private router: Router,
     private route: ActivatedRoute,
     private userService: UserService
    ) { 
      this.companyID = this.userService.getLoginData()
      this.companyID = this.companyID.companyID
    }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const tabIndex = params['activeTab'];
      this.activeTabIndex = tabIndex ? +tabIndex : 0;
    });
  }

  changeIndex(index: any) {
    this.activeTabIndex = index.index
    this.router.navigateByUrl(`company/interviews?activeTab=${index.index}`)
  }
}
