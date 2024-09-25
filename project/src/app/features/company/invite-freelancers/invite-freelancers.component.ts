import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { CommonService } from '../../../shared/services/common.service';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CompanyService } from '../services/company.service';
import { UserService } from '../../../shared/services/user.service';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';

@Component({
  selector: 'hb-invite-freelancers',
  templateUrl: './invite-freelancers.component.html',
  styleUrl: './invite-freelancers.component.scss'
})
export class InviteFreelancersComponent {

  inviteFreelancersForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  })


  constructor(
    private commonService: CommonService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private companyService: CompanyService,
    private userService: UserService,
    private store: Store<IAppState>
  ){

  }

  inviteFreelancers(){

  }

}
