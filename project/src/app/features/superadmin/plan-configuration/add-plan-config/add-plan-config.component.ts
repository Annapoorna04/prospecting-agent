import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { selectCountries } from '../../../../core/store/master-data/master-data.selectors';
import { IAppState } from '../../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { ICountry } from '../../../../shared/models/master-data.model';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { UserService } from '../../../../shared/services/user.service';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'hb-add-plan-config',
  templateUrl: './add-plan-config.component.html',
  styleUrl: './add-plan-config.component.scss'
})
export class AddPlanConfigComponent {

   planFormGroup = new FormGroup({
    name: new FormControl('', [Validators.required,Validators.maxLength(25)]),
    discount: new FormControl('', Validators.required),
    startDate: new FormControl('', Validators.required),
    endDate: new FormControl('', Validators.required),
    description: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(350)]),
    countryID: new FormControl('', Validators.required),
    providedServiceIDs: new FormControl([], Validators.required),
    // subscriptionCategoryID: new FormControl('', Validators.required),
    isActive: new FormControl(false, Validators.required),
    createdBy: new FormControl('', Validators.required),
    subscriptionID: new FormControl(''),
    topupDiscount :new FormControl ('',Validators.required),
    amount: new FormControl ('',Validators.required),
    // pointAllocated: new FormControl('', Validators.required),
    type: new FormControl('',Validators.required),
    yearlyAmount: new FormControl('',Validators.required),
    monthlyAmount: new FormControl('',Validators.required),
    yearlyPoints: new FormControl('',Validators.required),
    monthlyPoints: new FormControl('',Validators.required),
  }) as any;

  countryTypes: ICountry[] | any = [];
  type = {

  }
  planTypes = [
    { label: 'Monthly', value: 'MONTHLY' },
    { label: 'Yearly', value: 'YEARLY' }
  ];
  subCatList: any[] = [];
  providedServiceList: any[] = [];
  loginData: any;
  isPlanActive: boolean = false;
  editPage: boolean = false;
  currentDate = new Date();
  

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private store: Store<IAppState>,
    private userService: UserService,
    private toastService: MessageService,
    private activatedRoute: ActivatedRoute,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private superAdminService: SuperAdminServiceService,
  ) {

  }


  ngOnInit(): void {
    this.store.select(selectCountries).subscribe(countries => {
      this.countryTypes = countries;
    })
    this.loginData = this.userService.getLoginData();
    this.getSubscribtionCategory();
    this.getServices();
    this.planFormGroup.patchValue({
      createdBy: this.loginData?.email

    })
    this.activatedRoute.paramMap.subscribe((e: any) => {
      if (e.params.id) {
        this.editPage = true;
        this.getDataForEdit(e.params.id)
      } else {
        this.editPage = false;
      }
    })
  }

  getDataForEdit(id: number){
    this.loadingService.showLoading();
    this.superAdminService.getsuscriptionbyid(id).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading()
        this.planFormGroup.patchValue({
          name: res.data.name,
          discount: res.data.discount,
          startDate: res.data.startDate ? new Date(res.data.startDate) : '',
          endDate: res.data.endDate ? new Date(res.data.endDate) : '',
          description: res.data.description,
          countryID: res.data.countryID,
          providedServiceIDs: res.data.providedServiceIDs,
          // subscriptionCategoryID: res.data.subscriptionCategoryID,
          isActive: res.data.isActive,
          createdBy: res.data.createdBy ? res.data.createdBy : this.loginData?.email,
          subscriptionID: res.data.subscriptionID,
          topupDiscount:res.data.topupDiscount,
          amount: res.data.amount,
          // pointAllocated:res.data.pointAllocated,
          yearlyAmount: res.data.yearlyAmount,
          monthlyAmount: res.data.monthlyAmount,
          yearlyPoints: res.data.yearlyPoints,
          monthlyPoints: res.data.monthlyPoints
        })
        this.isPlanActive = res.data.isActive;
      }, error: (err) => {
        this.loadingService.hideLoading();
        if(isPlatformBrowser(this.platformId)) {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: err.error.message,
            life: 5000
          });
        }
      }
    })
  }

  limitDescriptionLength() {
    const control = this.planFormGroup.get('description');
    if (control && control.value.length > 350) {
      control.setValue(control.value.substring(0, 350)); 
    }
  }
  limitPlanNameLength(){
    const control =this.planFormGroup.get('name');
      if(control && control.value.length > 25) {
        control.setValue(control.value.substring(0, 25))
      }
  }

  getSubscribtionCategory() {
    this.superAdminService.getsucscriptioncategory().subscribe({
      next: (res) => {
        this.subCatList = res.data;
      }
    })
  }

  getServices() {
    this.superAdminService.getprovidedservicesforplans().subscribe({
      next: (res) => {
        this.providedServiceList = res.data;
      }
    })
  }

  onBack() {
    window.history.back();
  }

  onSubmit() {
    console.log(this.planFormGroup.value);
    this.loadingService.showLoading();
    if (this.editPage) {
      this.editPlan();
    } else {
      this.addNewPlan();
    }
  }

  editPlan() {
    this.superAdminService.updateplanconfigurationsa(this.planFormGroup.value).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.router.navigate(['/superAdmin/plan-configuration']);
        setTimeout(() => {
          this.toastService.add({ 
            severity: 'success', 
            summary: 'Success', 
            detail: res.message,
            life: 5000
          });
        })
      }, error: (err) => {
        this.loadingService.hideLoading();
        this.toastService.add({ 
          severity: 'error', 
          summary: 'Error', 
          detail: err.error.message,
          life: 5000
        });
      }
    })
  }

  addNewPlan() {
    this.superAdminService.addplanconfiguration({...this.planFormGroup.value,type:this.planFormGroup.value.type }).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        setTimeout(() => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: res.message,
            life: 5000
          });
        })
        this.router.navigateByUrl('/superAdmin/plan-configuration');
      }, error: (err) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: err.error.message,
          life: 5000
        });
      }
    })
  }

  onStatusChange(event: boolean) {
    this.planFormGroup.patchValue({
      isActive: event
    })
  }

  minDateValidation(){
    if(this.planFormGroup.value?.startDate){
      return this.planFormGroup.value?.startDate
    } else return this.currentDate
  }

  disableSubmit(){
    return this.planFormGroup.invalid
  }

  get minDateValue(): Date {
    return this.editPage ? new Date(0) : this.currentDate;
  }
}
