import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { Store, select } from '@ngrx/store';
import { MenuItem, MessageService, PrimeNGConfig } from 'primeng/api';
import { combineLatest, take } from 'rxjs';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { selectCurrentCompany } from '../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import { userRoleConstants } from '../../../shared/constants/shared.constants';
import { ISignUpFormGroup } from '../../../shared/models/signup-model';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { ICity, IMasterData, IState } from '../../../shared/models/master-data.model';
import { IMasterDataState, getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { CandidateSharedService } from '../../../shared/services/candidate.service';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';

@Component({
  selector: 'hb-candidate-details',
  templateUrl: './candidate-details.component.html',
  styleUrl: './candidate-details.component.scss',
  styles: [
    ` 
    :host ::ng-deep .custom-ms  
        .p-multiselect-label { 
        width: 100% !important; 
    } 
    :host ::ng-deep .languageAutoComplete.p-autocomplete.p-inputtext,textarea{
    padding : 0px 10px !important
}
    `
  ]
})
export class CandidateDetailsComponent implements OnInit {
  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  currentCompany: ICompany | null = getDefaultCompany();
  items: MenuItem[] | undefined;

  candidateFormGroup: any
  professionalDetailsFormGroup: any
  keySkillsFormGroup: any
  experienceFormGroup: any
  careerBreakFormGroup: any
  ProjectFormGroup: any
  workPermitFromGroup: any
  educationalQualificationFormGroup: any;
  verificationFromGroup: any
  faceProgressBar = 60
  idProgressBar = 60

  isMobileValid = false
  isTelValid = false
  loginData: any
  states?: IState[] = [];
  cities?: ICity[] = [];
  filter = true
  activeSection = 1

  gender: any[] = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' },
  ]

  maritialArray: any[] = [
    { name: 'Single', value: 'single' },
    { name: 'Married', value: 'married' },
    { name: 'Divorced', value: 'divorced' },
  ]

  languages: any[] = [
    { name: 'Hindi' },
    { name: 'Marathi' },
    { name: 'English' },
    { name: 'Kanadda' },
    { name: 'Telugu' },
  ]
  RefrenceVerificationFromGroup: any




  constructor(private userService: UserService,
    private commonService: CommonService,
    private candidateservice: CandidateSharedService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private primengConfig: PrimeNGConfig,
    private store: Store<IAppState>) {
    this.items = [{
      label: 'Add Experience',
      icon: 'pi pi-fw pi-plus',
      command: () => {
        this.addexperience();
      }
    },
    {
      label: 'Add Career break',
      icon: 'pi pi-fw pi-plus',
      command: () => {
        this.addcareerBreakForm();
      }
    }]
  }
  selectedCountry: any

  ngOnInit() {
    this.primengConfig.ripple = true;
    this.loginData = this.userService.getLoginData()
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData
    });

    ///////////////////////////////////////////// Basic Details Form Group  //////////////////////////////////////////////////////////
    this.candidateFormGroup = new FormGroup({

      userID: new FormControl(this.loginData?.user.userID),
      phone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      userProfileID: new FormControl(0),
      detailID: new FormControl(0),
      address: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      cityID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      stateID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      postalCode: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      professionalSummary: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      executiveSummary: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      email: new FormControl(this.loginData?.user?.email),
      countryID: new FormControl(this.loginData?.user.countryID),
      mobile: new FormControl(this.loginData?.user.mobile.startsWith('+') ? this.loginData?.user.mobile.split('-')[1] : this.loginData?.user.mobile),
      phoneISDCode: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    })
    console.log(this.candidateFormGroup.value);

    this.setStates(this.candidateFormGroup.value.countryID)

    this.masterData?.countries?.forEach((e: any) => {
      if (e.countryID == this.loginData?.user.countryID) {
        this.selectedCountry = e.isdCode
      }
    })

    ///////////////////////////////////////////// Basic Details Form Group  //////////////////////////////////////////////////////////


    ///////////////////////////////////////////// Profesisonal Summary Form Group  //////////////////////////////////////////////////////////
    this.professionalDetailsFormGroup = new FormGroup({
      gender: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      maritalStatus: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      dateOfBirth: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      language: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    })
    ///////////////////////////////////////////// Profesisonal Summary Form Group  //////////////////////////////////////////////////////////


    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////
    this.keySkillsFormGroup = new FormGroup({
      keySkillData: new FormArray([this.createKeySkillFormArray()])
    })
    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////


    ///////////////////////////////////////////// Employment Form Group  //////////////////////////////////////////////////////////
    this.experienceFormGroup = new FormGroup({
      experienceData: new FormArray([this.createxperienceFormArray()])
    })
    ///////////////////////////////////////////// Employment Form Group  //////////////////////////////////////////////////////////


    ///////////////////////////////////////////// Career Break Form Group  //////////////////////////////////////////////////////////
    this.careerBreakFormGroup = new FormGroup({
      careerBreakData: new FormArray([this.createcareerBreakFormArray()])
    })
    ///////////////////////////////////////////// Career Break Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Career Break Form Group  //////////////////////////////////////////////////////////
    this.ProjectFormGroup = new FormGroup({
      projectData: new FormArray([this.createProjectArray()])
    })
    ///////////////////////////////////////////// Career Break Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Profesisonal Summary Form Group  //////////////////////////////////////////////////////////
    this.educationalQualificationFormGroup = new FormGroup({
      school: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      degree: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      fieldOfStudy: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startDateMonth: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startDateYear: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endDateMonth: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endDateYear: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      grade: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      activities: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    })
    ///////////////////////////////////////////// Profesisonal Summary Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Career Break Form Group  //////////////////////////////////////////////////////////
    this.workPermitFromGroup = new FormGroup({
      workPermitData: new FormArray([this.createWorkPermitArray()])
    })
    ///////////////////////////////////////////// Career Break Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Verification Form Group  //////////////////////////////////////////////////////////
    this.verificationFromGroup = new FormGroup({
      idType: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      idNumber: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      id: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      photo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    })
    ///////////////////////////////////////////// Verification Form Group  //////////////////////////////////////////////////////////

    /////////////////////////////////////////// Refrence Verification /////////////////////////////// 
    this.RefrenceVerificationFromGroup = new FormGroup({
      refrenceVerificationData: new FormArray([this.createRefrenceVerificationArray()])
    })
    /////////////////////////////////////////// Refrence Verification /////////////////////////////// 


  }

  ///////////////////////////////////////////// Key Skill Form Group functions //////////////////////////////////////////////////////////
  get keySkillsFormArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray
  }

  createKeySkillFormArray() {
    return new FormGroup({
      skillSet: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      experienceMonth: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      isPrimary: new FormControl(true, { nonNullable: true, validators: [Validators.required] }),
    })
  }

  addKeySkill() {
    this.keySkillsFormArray.push(this.createKeySkillFormArray())
  }

  removekeySkillData(index: any) {
    this.keySkillsFormArray.removeAt(index)
  }

  ///////////////////////////////////////////// Key Skill Form Group functions ends  //////////////////////////////////////////////////////////



  ///////////////////////////////////////////// Employment Form Group functions  //////////////////////////////////////////////////////////


  get experienceFormArray() {
    return this.experienceFormGroup.get('experienceData') as FormArray
  }

  createxperienceFormArray() {
    return new FormGroup({
      companyName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      industry: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      noticeByoutOption: new FormControl(true, { nonNullable: true, validators: [Validators.required] }),
      noticePeriod: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      jobDescription: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      location: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startDateMonth: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startDateYear: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      employmentType: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      currentlyWorking: new FormControl(true, { nonNullable: true, validators: [Validators.required] }),
    })
  }

  addexperience() {
    this.experienceFormArray.push(this.createxperienceFormArray())
  }

  removexperienceData(index: any) {
    this.experienceFormArray.removeAt(index)
  }

  ///////////////////////////////////////////// Employment Form Group functions ends  //////////////////////////////////////////////////////////


  ///////////////////////////////////////////// Career break Form Group functions  //////////////////////////////////////////////////////////


  get careerBreakFormArray() {
    return this.careerBreakFormGroup.get('careerBreakData') as FormArray
  }

  createcareerBreakFormArray() {
    return new FormGroup({
      haveTakenCareerBreak: new FormControl(true, { nonNullable: true, validators: [Validators.required] }),
      type: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      location: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      currentOnThisBreak: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startDateMonth: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startDateYear: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endDateMonth: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endDateYear: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    })
  }

  addcareerBreakForm() {
    this.careerBreakFormArray.push(this.createcareerBreakFormArray())
  }

  removcareerBreakFormData(index: any) {
    this.careerBreakFormArray.removeAt(index)
  }

  ///////////////////////////////////////////// Career break Form Group functions ends  //////////////////////////////////////////////////////////


  ///////////////////////////////////////////// Project Form Group functions  //////////////////////////////////////////////////////////


  get ProjectArray() {
    return this.ProjectFormGroup.get('projectData') as FormArray
  }

  createProjectArray() {
    return new FormGroup({
      title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      status: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      role: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      teamSize: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      duration: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      skillsUsed: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      projectDescription: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    })
  }

  addProject() {
    this.ProjectArray.push(this.createProjectArray())
  }

  removProjectData(index: any) {
    this.ProjectArray.removeAt(index)
  }

  ///////////////////////////////////////////// Project Form Group functions ends  //////////////////////////////////////////////////////////


  ///////////////////////////////////////////// WrokPermit Form Group functions  //////////////////////////////////////////////////////////


  get WorkPermitArray() {
    return this.workPermitFromGroup.get('workPermitData') as FormArray
  }

  createWorkPermitArray() {
    return new FormGroup({
      type: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      country: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      expiryData: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    })
  }

  addWorkPermit() {
    this.WorkPermitArray.push(this.createWorkPermitArray())
  }

  removWorkPermitData(index: any) {
    this.WorkPermitArray.removeAt(index)
  }

  ///////////////////////////////////////////// WrokPermit Form Group functions ends  //////////////////////////////////////////////////////////


  ///////////////////////////////////////////// Refrence Verification Form Group functions  //////////////////////////////////////////////////////////


  get RefrenceVerificationArray() {
    return this.RefrenceVerificationFromGroup.get('refrenceVerificationData') as FormArray
  }

  createRefrenceVerificationArray() {
    return new FormGroup({
      refrence: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
      mobile: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      email: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      isMobileValid: new FormControl(false, { nonNullable: true, validators: [Validators.required] }),
      mobileISDCode: new FormControl('', { nonNullable: true, validators: [Validators.required] }),

    })
  }

  addRefrenceVerification() {
    this.RefrenceVerificationArray.push(this.createRefrenceVerificationArray())
  }

  removRefrenceVerificationData(index: any) {
    this.RefrenceVerificationArray.removeAt(index)
  }

  ///////////////////////////////////////////// Refrence Verification Form Group functions ends  //////////////////////////////////////////////////////////


  updateCandidateDetails(): void {
    this.activeSection = this.activeSection + 1
  }

  submitCandidateDetails() {
    if (this.activeSection == 1) {
      this.markAllAsTouched(this.candidateFormGroup)
      this.markAllAsTouched(this.professionalDetailsFormGroup)
      if (this.candidateFormGroup.invalid && this.professionalDetailsFormGroup.invalid) return
      this.loadingService.showLoading()

      let formObject = { ...this.candidateFormGroup.value, ...this.professionalDetailsFormGroup.value }
      formObject.language = formObject?.language?.toString()
      formObject.phone = `${formObject.phoneISDCode}-${formObject.phone}`
      this.candidateservice.candidateProfileCreation(formObject).subscribe({
        next: (data: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Profile Creation',
            detail: data?.message,
            life: 3000
          });
          this.loadingService.hideLoading()
          this.activeSection = this.activeSection + 1
        },
        error: (err: any) => {
          this.loadingService.hideLoading()
          console.log(err);
        }
      })


    }
  }

  markAllAsTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markAllAsTouched(control);
      }
    });
  }

  onBackClick() {
    this.activeSection = this.activeSection - 1
  }

  updateMobileValue(e: any) {
    console.log(e);
    this.candidateFormGroup?.get('phone')?.setValue(e.number)
    this.candidateFormGroup?.get('mobileISDCode')?.setValue(e.countryCode)
    this.isMobileValid = e.validNumber
  }

  updateRefrenceValue(e: any, index: any) {
    this.RefrenceVerificationFromGroup?.controls[index]?.get('mobile')?.setValue(e.number)
    this.RefrenceVerificationFromGroup?.controls[index]?.get('mobileISDCode')?.setValue(e.countryCode)
    this.RefrenceVerificationFromGroup?.controls[index]?.get('isMobileValid')?.setValue(e.validNumber)
  }

  updateTelValue(e: any) {
    console.log(e);
    this.candidateFormGroup?.get('phone')?.setValue(e.number)
    this.candidateFormGroup?.get('phoneISDCode')?.setValue(e.countryCode)
    this.isTelValid = e.validNumber
  }

  setStates(countryId: number): void {
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
  }

  setCities(stateId: number | null): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  pSearch(e: any) {
    console.log('from search', e)
  }

  pKeyup(e: any) {
    console.log('from key up', e)
  }


  selectedItems: any[] | undefined;

  Languageitemss: any[] = [];

  filterLanguage(event: AutoCompleteCompleteEvent) {
    let temp: any = this.languages
    this.Languageitemss = []
    let matchFound = 0

    temp.forEach((data:any)=>{
      if(data.name.toLowerCase().startsWith(event.query.toLowerCase()))
      {
        matchFound++
        this.Languageitemss.push(data.name)
      }
    })
    if(matchFound == 0)
    {
      this.Languageitemss = [`${event.query}`]
    }
    console.log(this.Languageitemss);
    
  }

}

