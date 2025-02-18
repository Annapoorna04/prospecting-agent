import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormGroup, FormControl, Validators, ValidatorFn, AbstractControl } from '@angular/forms';
import { Store, select } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, take } from 'rxjs';
import { ICompany } from '../../../../core/interfaces/company';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import { selectCurrentCompany } from '../../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../../core/store/core.selectors';
import { IAppState } from '../../../../core/store/core.state';
import { userRoleConstants } from '../../../../shared/constants/shared.constants';
import { ISignUpFormGroup } from '../../../../shared/models/signup-model';
import { CandidateSharedService } from '../../../../shared/services/candidate.service';
import { CommonService } from '../../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-add-edit-cupon',
  templateUrl: './add-edit-cupon.component.html',
  styleUrl: './add-edit-cupon.component.scss'
})
export class AddEditCuponComponent implements OnInit {
  reusableIntervalList = [
    { name: '15 days', value: 15 },
    { name: '1 month', value: 30 },
    { name: '3 months', value: 90 },
    { name: '1 year', value: 365 },
  ]
  currentCompany!: ICompany | null;
  currentUser!: any

  inviteUserForm = new FormGroup({
    couponCode: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    couponID: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required]
    }),
    expirationDate: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    limit: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    reuseIntervalDays: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    reuseLimit: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    points: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    createdBy: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })

  })
  // 
  minimumDate = new Date()
  mailFormat: any = ''
  constructor(private commonService: CommonService,
    private toastService: MessageService,
    private router: Router,
    private route: ActivatedRoute,
    private loadingService: LoadingSpinnerService,
    private candidateservice: CandidateSharedService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private store: Store<IAppState>) { }
  fetchedCupon: any
  ngOnInit() {
    let temp: any
    if (isPlatformBrowser(this.platformId)) {
      temp = localStorage.getItem('loginData')
      if(temp) temp = JSON.parse(temp)
      //console.log(temp);
      this.currentUser = temp
      this.inviteUserForm.get('createdBy')?.setValue(this.currentUser.email)

      this.route.queryParamMap.subscribe((params: any) => {
        if (params?.params?.data) {
          this.fetchedCupon = params?.params?.data
          if(this.fetchedCupon)
          this.fetchedCupon = JSON.parse(this.fetchedCupon)
          //console.log(this.fetchedCupon);
          this.fetchedCupon.expirationDate = new Date(this.fetchedCupon.expirationDate)
          this.inviteUserForm.patchValue(this.fetchedCupon)
        }

      })

    }
  }

  addUser(): void {
    this.inviteUserForm.markAllAsTouched()
    if (this.inviteUserForm.invalid) return
    this.loadingService.showLoading();

    this.candidateservice.createCupon(this.inviteUserForm.value).subscribe({
      next: (response) => {
        if (response?.statusCode === 200) {
          this.toastService.add({
            severity: 'success',
            summary: 'Cupon creation',
            detail: response?.message,
            life: 3000
          });
          this.loadingService.hideLoading();
          this.router.navigateByUrl('/company/cupon')
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Cupon creation Error',
            detail: response.message
          });
          this.loadingService.hideLoading();
        }
      },
      error: (error) => {
        //console.log(error);
        let errMessage = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Cupon creation Error',
          detail: errMessage ? errMessage : 'Cupon creation failed.'
        });
        this.loadingService.hideLoading();
      }
    });
  }

}
