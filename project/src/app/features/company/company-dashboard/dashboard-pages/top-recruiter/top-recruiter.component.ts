import { Component, OnInit } from '@angular/core';
import { CompanyService } from '../../../services/company.service';
import { UserService } from '../../../../../shared/services/user.service';
import { ITopRecruiterItem } from '../../../models/company.model';

@Component({
  selector: 'hb-top-recruiter',
  templateUrl: './top-recruiter.component.html',
  styleUrl: './top-recruiter.component.scss'
})
export class TopRecruiterComponent implements OnInit {
  recruiters: ITopRecruiterItem[] = [];

  constructor(private companyService: CompanyService, private userService: UserService) {}

  ngOnInit(): void {
    const loginData: any = this.userService.getLoginData();
    const companyID = loginData?.companyID;
    if (companyID) {
      this.companyService.getTopRecruiters(companyID).subscribe({
        next: (res) => {
          if (res?.success && res?.data) {
            this.recruiters = res.data;
          }
        },
        error: (err) => {
          // Optionally handle error
        }
      });
    }
  }
}
