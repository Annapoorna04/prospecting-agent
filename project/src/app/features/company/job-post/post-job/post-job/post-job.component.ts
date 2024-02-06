import { ChangeDetectorRef, Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { PostJobService } from '../../post-job.service';
import { Store, select } from '@ngrx/store';
import { IAppState } from '../../../../../core/store/core.state';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { FormGroup, Validators, FormsModule, FormControl, FormBuilder } from '@angular/forms';
import {
  ICatagories,
  ICompanyBenefit,
  ICreateJobPostParams,
  IInterviewType,
  IInterviewTypes,
  IInterviewingRole,
  IInterviewingType,
  IJobPost,
  IJobPostFormGroup,
  IJobPostIntTable,
  IJobPostInterviewDetails,
  IJobPostInterviewDetailsControls,
  IJobPostLocationControls,
  IJobPostQualificationControls,
  IJobPostSkill,
  IJoiningPeriod,
  IPayscalePeriod,
  ISkill,
  IWorkplace,
  InterviewRoundTypes,
  InterviewerDesignations,
} from '../../models/post-job.model';
import { ICity, IMasterData, IState } from '../../../../../shared/models/master-data.model';
import { selectCurrentCompany } from '../../../../../core/store/company/company.selectors';
import { delay, forkJoin, map, switchMap, take } from 'rxjs';
import { ICompany, getDefaultCompany } from '../../../../../core/interfaces/company';
import { selectMasterData } from '../../../../../core/store/master-data/master-data.selectors';
import { RemoteLocationId } from '../../job-post-constants';
import {
  CompanyService,
  getCompanyBenefitsResponse,
  getCompanyUsersResponse,
} from '../../../services/company.service';
import { environment } from '../../../../../../environments/environment';
import { UserService } from '../../../../../shared/services/user.service';
import { ILocation } from '../../../../../shared/models/shared.models';
import { ICompanyUser } from '../../../models/company.model';
import { an, dA } from '@fullcalendar/core/internal-common';

@Component({
  selector: 'hb-post-job',
  templateUrl: './post-job.component.html',
  styleUrl: './post-job.component.scss',
})
export class PostJobComponent implements OnInit {
  jobPostFormGroup!: FormGroup<IJobPostFormGroup>;
  isEditing: boolean = false;
  payScalePeriods: IPayscalePeriod[] = [];
  joiningPeriods: IJoiningPeriod[] = [];
  workPlaceTypes: IWorkplace[] = [];
  masterData!: IMasterData;
  locations: IJobPostLocationControls[] = [];
  companyLocations: ILocation[] = [];
  qualifications: IJobPostQualificationControls[] = [];
  skillOptions: any = [];
  reqSkillSelectionList: ISkill[] = [];
  desSkillSelectionList: ISkill[] = [];
  benefits: ICompanyBenefit[] = [];
  jobPostInterviewDetails: IJobPostInterviewDetailsControls[] = [];
  jobPostInterviewFormGroup!: FormGroup<IJobPostInterviewDetailsControls>;
  jobPostInterviewModel: IJobPostInterviewDetails[] = [];
  remoteLocationId = RemoteLocationId;
  filter: boolean = false;
  isAutomatic: boolean = false;
  countRound: number = 0;
  editCount: number = 0;
  isDraftJob: boolean = false;
  includeExternalInterviewer: boolean = true;
  minDate: Date = new Date();
  pointOfContacts: any = [
    {
      pointOfContactName: 'HR',
      pointOfContactCode: 1,
    },
    {
      pointOfContactName: 'HR Manager',
      pointOfContactCode: 2,
    },
    {
      pointOfContactName: 'Hiring Manager',
      pointOfContactCode: 3,
    },
  ];
  interviewTypes: IInterviewTypes[] = [];
  interviewingTypes: IInterviewingType[] = [];
  interviewingRoles: IInterviewingRole[] = [];

  interviewTypesss: IInterviewType[] = [];
  interviewRoundTypes: InterviewRoundTypes[] = [];
  interviewerDesignations: InterviewerDesignations[] = [];

  locationDisplay: boolean = false;
  interviewModelDisplay: boolean = false;
  companyyID: number | null;
  companyyCode: string | null | undefined;
  images = {
    nodata: `${environment.imageSrc}/nodata.png`,
    dummy: './../../../../../assets/images/dummy-user.png',
  };

  categories: ICatagories[] = [];
  ExternalInterviewer: boolean = false;
  selectedDataIndexWhileEditing: number = 0;
  interviewRoundsLength: number = this.jobPostInterviewModel.length;
  loginData!: any;
  currentCompany!: any;
  aboutCompanyy!: string | null;
  checkurl: string = '';
  companyUsers: ICompanyUser[] = [];
  requiredListSkills: IJobPostSkill[] = [];
  desiredListSKills: IJobPostSkill[] = [];
  jobPostID: number = 0;
  interviewerCountDisplay = true;
  jobPostLocationControls!: IJobPostLocationControls;
  gridColumns: any = [];
  gridActions: any = [];
  jobInterviewRounds: any[] = [];
  masterMapData: any = {};
  intData: any[] = [];
  quillValue: any = '';
  quillConfig = {
    //toolbar: '.toolbar',
    toolbar: {
      container: [
        ['bold', 'italic', 'underline', 'strike'],
        ['blockquote', 'code-block'],
        [{ 'header': [1, 2, 3, 4] }],
        [{ 'list': 'ordered' }, { 'list': 'bullet' }],
        [{ 'script': 'sub' }, { 'script': 'super' }],
        [{ 'indent': '-1' }, { 'indent': '+1' }],
        [{ 'direction': 'rtl' }],
        [{ 'size': ['small', false, 'large', 'huge'] }],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'font': [] }],
        [{ 'align': [] }],
        ['clean'],
        ['link'],
        ['image']
      ],
    }
  }
  htmlText: any;
  constructor(
    private jobPostService: PostJobService,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private router: Router,
    private loadingService: LoadingSpinnerService,
    private companyService: CompanyService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private activatedRoute: ActivatedRoute,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }
    }

    this.companyyID = this.loginData.companyID;
    this.companyyCode = this.loginData.companyCode;
    console.log('Constructor CompanyID && CompanyCode:', this.companyyID, this.companyyCode);
    this.fetchBenefits(this.companyyID);
    this.fetchCompanyUsres(this.companyyID);
    this.fetchCompany(this.loginData.companyID);

    this.jobPostLocationControls = {
      country: this.fb.control(null),
      state: this.fb.control(null),
      city: this.fb.control(null),
      streetAddress: this.fb.control(null),
      zipCode: this.fb.control(null),
      countryOptions: [],
      stateOptions: [],
      cityOptions: []
    }
    // this.jobPostLocationControls['country']
  }

  // locationFormGroup = new FormGroup({
  //   countryID: new FormControl(0, [Validators.required]),
  //   stateID: new FormControl(0, [Validators.required]),
  //   cityID: new FormControl(0, [Validators.required]),
  //   streetAddress: new FormControl('', [Validators.required, Validators.maxLength(255)]),
  //   zipCode: new FormControl('', [
  //     Validators.required,
  //     Validators.minLength(5),
  //     Validators.maxLength(10),
  //   ]),
  // });
  ngOnInit() {
    this.checkurl = this.activatedRoute.snapshot.url[1].path;
    this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup();
    this.jobPostInterviewFormGroup = this.jobPostService.getJobPostInterviewDetailsFormGroup();
    this.bindMasterData();
    this.setValidators();
    this.bindMasterDataToMap(
      this.masterData.interviewTypes,
      'interviewTypes',
      'interviewTypeID',
      'interviewTypeName'
    );
    this.bindMasterDataToMap(
      this.masterData.interviewerDesignations,
      'interviewerDesignations',
      'interviewerDesignationID',
      'interviewerDesignationName'
    );
    if (this.checkurl === 'clone-jobs') {
      this.loadingService.showLoading();
      this.jobPostID = +this.activatedRoute.snapshot.url[2].path;
      this.jobPostService.getJobPostByJobPostId(this.jobPostID).subscribe({
        next: (res: any) => {
          let data = res.data;
          this.loadingService.hideLoading();
          this.jobPostInterviewDetails = data.jobPostInterviewDetails;
          if (data?.jobPostLocations.length > 0) {
            this.locations = [];
            data?.jobPostLocations?.map((location: any, i: number) => {
              const newFormControlData: any = {
                country: new FormControl<number | null>(location?.countryID || 0),
                state: new FormControl<number | null>(location?.stateID || 0),
                city: new FormControl<number | null>(location?.cityID || 0),
                streetAddress: new FormControl<string | null>(location?.streetAddress || ''),
                zipCode: new FormControl<string | null>(location?.zipCode || ''),
                countryOptions: this.masterData?.countries ?? [],
                stateOptions: this.masterData?.states ?? [],
                cityOptions: this.masterData?.cities ?? []
              };
              this.locations.push(newFormControlData);
            });
          }
          if (data?.jobPostQualifications.length > 0) {
            this.qualifications = [];
            data?.jobPostQualifications.map((qualification: any, i: number) => {
              const newFormControlData: any = {
                qualification: new FormControl<number | null>(qualification?.qualificationID || 0),
                specialization: new FormControl<number | null>(qualification?.specializationID || 0),
                qualificationOptions: this.masterData?.qualifications ?? [],
                specializationOptions: this.masterData?.specializations ?? [],
              };
              this.qualifications.push(newFormControlData);
            });
          }

          this.jobInterviewRounds = data?.jobPostInterviewDetails || [];
          this.countRound = this.jobInterviewRounds?.length;



          this.requiredListSkills = res?.data.jobPostSkills?.filter(
            (data: IJobPostSkill) => data?.isRequired === true
          );
          this.reqSkillSelectionList = this.requiredListSkills?.map((skill: IJobPostSkill) => {
            const matchedSkill = this.masterData?.skills?.find((masterSkill) => masterSkill.skillID === skill.skillID);
            return {
              skillID: skill.skillID,
              skillName: matchedSkill ? matchedSkill.skillName : "",  // You can set an appropriate default value or fetch it from somewhere
              experience: skill.yearsOfExperience
            };
          });
          this.desiredListSKills = res?.data.jobPostSkills?.filter(
            (data: IJobPostSkill) => data?.isRequired === false
          );
          this.desSkillSelectionList = this.desiredListSKills?.map((skill: IJobPostSkill) => {
            const matchedSkill = this.masterData.skills.find((masterSkill) => masterSkill.skillID === skill.skillID);
            return {
              skillID: skill.skillID,
              skillName: matchedSkill ? matchedSkill.skillName : "",  // You can set an appropriate default value or fetch it from somewhere
              experience: skill.yearsOfExperience
            };
          });
          data.jobPostBenefits = data.jobPostBenefits?.map((dataBenefit: any) => {
            return dataBenefit.companyBenefitID;
          })
          this.jobPostInterviewModel = data?.jobPostInterviewDetails || [];
          this.jobInterviewRounds = this.jobPostInterviewModel.map((prop) => {
            return {
              ...prop,
              interviewType: this.masterMapData.interviewTypes[prop.interviewType],
              interviewingRole: this.masterMapData.interviewerDesignations[prop.interviewingRole]
            }
          })
          this.isAutomatic = data?.isAutomatic || false;
          this.jobPostFormGroup.patchValue({
            jobDescription: data?.description,
            payScalePeriod: data?.payScalePeriod,
            joiningPeriod: data?.joiningPeriod,
            industry: data?.industryID,
            jobType: data?.jobTypeID,
            status: data?.status,
            aboutCompany: data?.aboutCompany,
            jobTitle: data?.title,
            modeOfWork: data?.modeOfWork,
            pointOfContact: data?.poc,
            interviewRound: data?.rounds || 0,
            departmentID: data?.departmentID,
            compensation: data?.maxPay,
            expiryDate: new Date(data?.expiryDate),
            isDraftJob: data?.isDraftJob,
            isAutomatic: data?.isAutomatic,
            requirement: data?.requirement,
            workPlace: data?.modeOfWork,
            // companyCode: 
            jobBenefits: data?.jobPostBenefits,
            // requiredSkills: this.requiredListSkills,
            // requiredExperience: 
            // desiredExperience: 
            // desiredSkills:
          });
        },
        error: (err: any) => {
          const errorMessage = this.userService.getErrorMassage();
          const result = errorMessage === "undefined" ? 'occurred.' : errorMessage;
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Fetch Jobs',
            severity: 'error',
            detail: `Error ${result}`,
          });
          this.loadingService.hideLoading();
        }
      });
    }

    console.log('Master Data', this.masterData);
    console.log('Qualifications', this.masterData.qualifications);
    console.log('Specializations', this.masterData.specializations);
    console.log('Industry Data', this.masterData.industries);
    console.log('Departments Data', this.masterData.departments);

    this.gridColumns = [
      {
        title: 'Round',
        field: 'round',
      },
      {
        title: 'Interview Type',
        field: 'interviewType',
      },
      {
        title: 'Interview Round Type',
        field: 'interviewingType',
      },
      {
        title: 'Interviewer Designation',
        field: 'interviewingRole',
      },
      {
        title: 'Interviewer Experience',
        field: 'interviewerExperence',
      },
      {
        title: 'Communication',
        field: 'communication',
      },
      {
        title: 'TechnicalAbilty',
        field: 'technicalAbilty',
      },
      {
        title: 'Attitude',
        field: 'attitude',
      },
      {
        title: 'Appearance',
        field: 'appearance',
      },
      {
        title: 'Presentation',
        field: 'presentation',
      }
    ];

    this.gridActions = [
      {
        text: 'Edit',
        action: 'EDIT',
        icon: 'pi pi-pencil',
        classList: 'schedule-job-action-edit hb-action-icon-edit hb-edit-action action-icon',
        tooltipMsg: 'Edit'
      },
      {
        text: 'Delete',
        action: 'DELETE',
        icon: 'pi pi-trash',
        classList: 'schedule-action-trash hb-action-icon hb-danger-action action-icon',
        tooltipMsg: 'Delete'
      },
    ];
  }



  handleActionEvents(event: any): void {
    if (event.action.toLowerCase() === 'edit') {
      this.interviewModelDisplay = true;
      this.editParticularData(
        this.jobPostInterviewFormGroup,
        event.data,
        'InterviewDetail',
        event.index
      )
    }
    else if (event.action.toLowerCase() === 'delete') {
      this.removeInterviewDetails(event.data);
      console.log('Deleted Interview Rounds Data ** ', this.jobPostInterviewModel);
    }
  }

  bindMasterDataToMap(
    mData: any[],
    type: string,
    keyProp: string,
    valueProp: string
  ) {
    this.masterMapData[type] = mData.reduce(
      (map: { [x: string]: any }, obj: any) => {
        map[obj[keyProp]] = obj[valueProp];
        return map;
      },
      {}
    );
  }

  addExternalInterviewer() {
    console.log('External Interviewer var:', this.ExternalInterviewer);
    this.jobPostInterviewFormGroup.patchValue({
      includeExternalInterviewer: this.ExternalInterviewer,
    });
    console.log(
      'External Interviewer prop:',
      this.jobPostInterviewFormGroup.controls.includeExternalInterviewer.value
    );
  }
  checkAutomatic() {
    console.log('External Interviewer var:', this.isAutomatic);
    this.jobPostFormGroup.patchValue({
      isAutomatic: this.isAutomatic,
    });
    console.log(
      'External Interviewer prop:',
      this.jobPostInterviewFormGroup.controls.includeExternalInterviewer.value
    );
  }
  addAboutCompany() {

  }
  fetchBenefits(companyID: number | null = null): void {
    this.companyService.getCompanyBenefits(companyID).subscribe({
      next: (res) => {
        this.benefits = res.data;
      },
      error: (err) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Get Company Benefits',
          detail: 'Get Companybenefits failed...',
          life: 3000,
        });
        console.log(err);
      }
    });
  }

  fetchCompanyUsres(companyID: number | null = null): void {
    this.companyService.getCompanyUsersByID(companyID).subscribe({
      next: (res) => {
        this.companyUsers = res.data;
        console.log('Company Users ', this.companyUsers);
      },
      error: (err) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Get Company Users',
          detail: 'Get CompanyUsers failed...',
          life: 3000,
        });
        console.log(err);
      }
    });
  }

  fetchCompany(companyID: number | null = null): void {
    this.companyService.getcompany(this.loginData.companyID).subscribe({
      next: (response) => {
        if (response.success) {
          this.currentCompany = response.data
          // this.aboutCompanyy = response.data.aboutCompany;
          this.aboutCompanyy = this.currentCompany.aboutCompany;
          this.jobPostFormGroup.patchValue({
            aboutCompany: this.aboutCompanyy,
          });
          this.companyyCode = this.currentCompany.companyCode;
          this.jobPostFormGroup.patchValue({
            companyCode: this.companyyCode,
          });
          console.log('Current company', this.currentCompany);
          console.log('About Copmany && form About Company', this.aboutCompanyy, this.jobPostFormGroup.controls.aboutCompany.value);
        }
      }, error: (error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error - View Profile',
          severity: 'error',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }
  handleKeyDown(flag: boolean) {
    this.locationDisplay = true;
  }

  addInterviewDetailsModel() {
    this.isEditing = false;
    this.interviewModelDisplay = true;
    this.ExternalInterviewer = false;
    this.jobPostInterviewFormGroup.reset();
    this.resetRadio();
  }

  resetRadio() {
    this.jobPostInterviewFormGroup.get('communication')?.reset();
    this.jobPostInterviewFormGroup.get('technicalAbilty')?.reset();
    this.jobPostInterviewFormGroup.get('attitude')?.reset();
    this.jobPostInterviewFormGroup.get('appearance')?.reset();
    this.jobPostInterviewFormGroup.get('presentation')?.reset();
  }

  changedEditor(e: any) {
    this.jobPostFormGroup.patchValue({ jobDescription: this.quillValue });
  }
  addInterviewDetails(isFromAddMore = false) {
    const data =
      this.jobPostInterviewFormGroup.getRawValue() as IJobPostInterviewDetails;
    if (!this.isEditing) {
      const count = this.countRound + 1;
      this.jobPostInterviewFormGroup.get('round')?.setValue(count);
      this.jobPostInterviewFormGroup.controls.includeExternalInterviewer.setValue(
        this.ExternalInterviewer
      );
      this.jobPostInterviewModel.push({ ...data, round: count });

      // this.bindMasterDataToMap(
      //   this.masterData.interviewTypes,
      //   'interviewTypes',
      //   'interviewTypeID',
      //   'interviewTypeName'
      // );
      // this.bindMasterDataToMap(
      //   this.masterData.interviewerDesignations,
      //   'interviewerDesignations',
      //   'interviewerDesignationID',
      //   'interviewerDesignationName'
      // );

      console.log('master map data : ', this.masterMapData)
      this.intData = this.jobPostInterviewModel.map((prop) => {
        return {
          ...prop,
          interviewType: this.masterMapData.interviewTypes[prop.interviewType],
          interviewingRole: this.masterMapData.interviewerDesignations[prop.interviewingRole]
        }
      })
      this.jobInterviewRounds = this.intData;
      console.log('Job Post Interview Details Header : ', this.jobInterviewRounds)
      this.countRound = this.jobPostInterviewModel.length;
      this.interviewRoundsLength = this.jobPostInterviewModel.length;
      console.log('Added Interview Details : ', this.jobPostInterviewModel);
      this.jobPostInterviewFormGroup.reset();
      if (isFromAddMore) {
        this.toastService.add({
          summary: 'jobPostInterviewDetails',
          severity: 'success',
          detail: 'jobPostInterviewDetails has been added successfully.',
        });
      } else {
        this.toastService.add({
          summary: 'jobPostInterviewDetails',
          severity: 'success',
          detail: 'jobPostInterviewDetails has been added successfully.',
        });
      }
    } else {
      this.jobPostInterviewModel[this.selectedDataIndexWhileEditing] = data;
      console.log('Edited Interview Rounds Data ** ', this.jobPostInterviewModel);
      this.intData = this.jobPostInterviewModel.map((prop) => {
        return {
          ...prop,
          interviewType: this.masterMapData.interviewTypes[prop.interviewType],
          interviewingRole: this.masterMapData.interviewerDesignations[prop.interviewingRole]
        }
      });
      this.jobInterviewRounds = this.intData;
      this.toastService.add({
        summary: 'jobPostInterviewDetails',
        severity: 'success',
        detail: 'jobPostInterviewDetails has been edited successfully.',
      });
    }
    this.jobPostInterviewFormGroup.reset();
    if (!isFromAddMore) {
      this.interviewModelDisplay = false;
    }
  }

  removeInterviewDetails(data: any): void {
    const index = this.jobInterviewRounds.indexOf(data);
    if (index > -1) {
      this.jobInterviewRounds.splice(index, 1);
      this.jobPostInterviewModel.splice(index, 1);
      this.countRound = this.jobPostInterviewModel.length;
      this.jobInterviewRounds.forEach((element, i) => {
        element.round = i + 1;
      });
      this.jobPostInterviewModel.forEach((element, i) => {
        element.round = i + 1;
      });
      console.log('Deleted jobInterviewRounds ##', this.jobInterviewRounds, 'JobPostModel ', this.jobPostInterviewModel)
    }
    this.toastService.add({
      summary: 'JobPost Interview details',
      severity: 'success',
      detail: 'JobPost Interview details has been removed successfully.',
    });
  }

  public editParticularData<T>(
    selectedFormGroup: FormGroup,
    selectedData: any,
    selectedDataKey: string,
    index: number
  ): void {
    this.isEditing = true;
    this.selectedDataIndexWhileEditing = index;
    selectedData = this.jobPostInterviewModel[this.selectedDataIndexWhileEditing];
    console.log('Selected Data $$ ', selectedData);
    this.populateFormForEdit(selectedFormGroup, selectedData);
    switch (selectedDataKey) {
      case 'InterviewDetail':
        this.interviewModelDisplay = true;
        // this.editCount = this.jobPostInterviewModel[index].round;
        this.editCount = this.jobPostInterviewModel[index].round;
        this.jobPostInterviewModel.forEach((element, i) => {
          element.round = i + 1;
        });
        break;
    }
  }

  populateFormForEdit(selectedFormGroup: FormGroup, media: any) {
    selectedFormGroup.patchValue(media);
  }

  setStates(index: number): void {
    const countryId = Number(this.locations[index].country.value);
    this.locations[index].stateOptions =
      !countryId || countryId === 0
        ? []
        : this.masterData?.states
          ?.filter((s) => s.countryID === countryId)
          .sort((a, b) => a.stateName.localeCompare(b.stateName));
    this.locations[index].cityOptions = [];
  }

  setCities(index: number): void {
    const stateId = Number(this.locations[index].state.value);
    this.locations[index].cityOptions =
      !stateId || stateId === 0
        ? []
        : this.masterData?.cities
          ?.filter((s) => s.stateID === stateId)
          ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  public requiredErrorCondition(particularFormGroup: FormGroup, field: string) {
    const fieldControl = particularFormGroup.get(field);
    return fieldControl?.errors?.['required'] && fieldControl?.['touched']
      ? true
      : false;
  }

  bindMasterData(): void {
    this.store
      .pipe(
        select(selectCurrentCompany),
        take(1),
        switchMap((companyData: ICompany | null) => {
          return this.store.pipe(select(selectMasterData), take(1)).pipe(
            map((masterData) => {
              this.jobPostFormGroup.controls.status.setValue('Active');
              this.masterData = masterData;
              this.benefits = companyData?.benefits ?? [];
              this.addLocation();
              this.addQualification();
              this.jobPostFormGroup.controls.aboutCompany.setValue(
                companyData?.aboutCompany ?? ''
              );
            })
          );
        })
      )
      .subscribe();

    this.payScalePeriods = this.jobPostService.getPayScalePeriodMasterData();
    this.joiningPeriods = this.jobPostService.getJoiningPeriodMasterData();
    this.workPlaceTypes = this.jobPostService.getWorkPlaceMasterData();
    this.skillOptions = this.masterData?.skills;
    // this.skillOptions = this.jobPostService.getSkillOptionsMasterData();
    this.interviewTypes = this.jobPostService.getInterviewTypesMasterData();
    this.interviewingTypes =
      this.jobPostService.getInterviewingTypesMasterData();
    this.interviewingRoles =
      this.jobPostService.getInterviewingRolesMasterData();
    this.categories = this.jobPostService.getCatagoriesMasterData();
  }

  addLocation(): void {
    this.filter = true;
    const newLocation: IJobPostLocationControls =
      this.jobPostService.getLocationControls(this.masterData.countries);
    this.locations.push(newLocation);
    console.log('New Locationssss', this.locations)
  }

  addQualification(): void {
    this.qualifications.push(
      this.jobPostService.getQualificationControls(
        this.masterData.qualifications
      )
    );
  }

  setSpecializations(index: number): void {
    console.log(
      'Selected Qualification ID:',
      this.qualifications[index].qualification.value
    );
    this.qualifications[index].specializationOptions =
      this.masterData.specializations.filter(
        (f) =>
          f.specializationID ===
          Number(this.qualifications[index].qualification.value)
      );
    console.log(
      'Specialization Options:',
      this.qualifications[index].specializationOptions
    );
  }

  addSkill(skillType: string): void {
    var skillID: number | null = 0;
    var experience = 0;

    const isRequiredSkillType = skillType === 'required';

    if (isRequiredSkillType) {
      skillID = this.jobPostFormGroup.controls.requiredSkills.value;
      experience = Number(
        this.jobPostFormGroup.controls.requiredExperience.value
      );
    } else {
      skillID = this.jobPostFormGroup.controls.desiredSkills.value;
      experience = this.jobPostFormGroup.controls.desiredExperience.value;
    }

    if (skillID === null || Number.isNaN(experience)) return;

    const existingData = isRequiredSkillType
      ? this.reqSkillSelectionList.find((s) => s.skillID === skillID)
      : this.desSkillSelectionList.find((f) => f.skillID === skillID);

    if (existingData) {
      existingData.experience = Number(experience) ?? 0;
    } else {
      const newSkill = {
        skillID,
        skillName: this.skillOptions.find((f: any) => f.skillID === skillID)
          ?.skillName,
        experience,
      } as ISkill;

      if (isRequiredSkillType) {
        this.reqSkillSelectionList.push(newSkill);
        this.jobPostFormGroup.controls.requiredSkills.setValue(null);
        this.jobPostFormGroup.controls.requiredExperience.setValue(0);
      } else {
        this.desSkillSelectionList.push(newSkill);
        this.jobPostFormGroup.controls.desiredSkills.setValue(null);
        this.jobPostFormGroup.controls.desiredExperience.setValue(0);
      }
    }
  }

  removeSkill(skill: ISkill, type: string): void {
    if (type === 'required') {
      this.reqSkillSelectionList = this.reqSkillSelectionList.filter(
        (f) => f.skillID !== skill.skillID
      );
    } else {
      this.desSkillSelectionList = this.desSkillSelectionList.filter(
        (f) => f.skillID !== skill.skillID
      );
    }
  }

  applyYrOrYrs(year: number): string {
    return year > 1 ? '(Yrs)' : '(Yr)';
  }

  setValidators(): void {
    const dynamicAndOptionalControls = [
      'jobBenefits',
      'joiningPeriod',
      'requiredSkills',
      'requiredExperience',
      'desiredSkills',
      'desiredExperience',
    ];

    Object.keys(this.jobPostFormGroup.controls).forEach(key => {
      if (!dynamicAndOptionalControls.some(controlname => controlname === key)) {
        if (key !== 'jobDescription') {
          const value =
            this.jobPostFormGroup.controls[key as keyof IJobPostFormGroup].value;
          const num_validators = [Validators.required];
          this.jobPostFormGroup.controls[
            key as keyof IJobPostFormGroup
          ].setValidators(value === 0 ? num_validators : [Validators.required]);
        } else {
          this.jobPostFormGroup.controls[key as keyof IJobPostFormGroup].clearValidators();
        }
      }
    });
  }

  isValidFormData(): boolean {
    var isValid = true;
    // this.jobPostFormGroup.markAllAsTouched();

    if (this.jobPostFormGroup.controls.workPlace.value !== RemoteLocationId) {
      this.locations.forEach((locationControl) => {
        locationControl.country.markAsTouched();
        locationControl.state.markAsTouched();
        locationControl.city.markAsTouched();
        isValid = !(
          locationControl.country.invalid ||
          locationControl.state.invalid ||
          locationControl.city.invalid
        );
      });
    }

    if (!this.jobPostFormGroup.valid) return false;

    if (
      !this.reqSkillSelectionList.length ||
      !this.desSkillSelectionList.length
    ) {
      return false;
    }

    if (!this.jobPostInterviewModel.length) {
      this.jobPostInterviewFormGroup.controls.round.markAsTouched();
      this.jobPostInterviewFormGroup.controls.interviewType.markAsTouched();
      this.jobPostInterviewFormGroup.controls.interviewingType.markAsTouched();
      this.jobPostInterviewFormGroup.controls.interviewingRole.markAsTouched();
      this.jobPostInterviewFormGroup.controls.interviewerExperence.markAsTouched();
      this.jobPostInterviewFormGroup.controls.includeExternalInterviewer.markAsTouched();
      this.jobPostInterviewFormGroup.controls.communication.markAsTouched();
      this.jobPostInterviewFormGroup.controls.technicalAbilty.markAsTouched();
      this.jobPostInterviewFormGroup.controls.attitude.markAsTouched();
      this.jobPostInterviewFormGroup.controls.appearance.markAsTouched();
      this.jobPostInterviewFormGroup.controls.presentation.markAsTouched();

      isValid = !(
        this.jobPostInterviewFormGroup.controls.round.invalid ||
        this.jobPostInterviewFormGroup.controls.interviewType.invalid ||
        this.jobPostInterviewFormGroup.controls.interviewingType.invalid ||
        this.jobPostInterviewFormGroup.controls.interviewingRole.invalid ||
        this.jobPostInterviewFormGroup.controls.interviewerExperence.invalid ||
        this.jobPostInterviewFormGroup.controls.includeExternalInterviewer.invalid ||
        this.jobPostInterviewFormGroup.controls.communication.invalid ||
        this.jobPostInterviewFormGroup.controls.technicalAbilty.invalid ||
        this.jobPostInterviewFormGroup.controls.attitude.invalid ||
        this.jobPostInterviewFormGroup.controls.appearance.invalid ||
        this.jobPostInterviewFormGroup.controls.presentation.invalid
      );
    }

    return isValid;
  }

  save(): void {
    console.log('Save Post Job:', this.jobPostFormGroup);
    if (this.isValidFormData()) {
      console.log(
        'Job Benefits:',
        this.jobPostFormGroup.controls.jobBenefits.value
      );
      this.isDraftJob = false;
      const draft = this.isDraftJob;
      this.jobPostFormGroup.get('isDraftJob')?.setValue(draft);
      this.jobPostFormGroup.get('interviewRound')?.setValue(this.countRound);
      this.jobPostFormGroup.patchValue({
        aboutCompany: this.aboutCompanyy,
      });
      const params = {
        formGroup: this.jobPostFormGroup,
        locations: this.locations,
        qualifications: this.qualifications,
        reqSkillSelectionList: this.reqSkillSelectionList,
        desSkillSelectionList: this.desSkillSelectionList,
        jobPostInterviewDetails: this.jobPostInterviewModel,
      } as ICreateJobPostParams;
      console.log('Save FormGroup', this.jobPostFormGroup.getRawValue());
      const CompanyID = this.companyyID;
      this.loadingService.showLoading();
      this.jobPostService
        .getCreateJobPostPayload(params, CompanyID)
        .pipe(
          switchMap((payload: IJobPost) => {
            return this.jobPostService.createJobPost(payload);
          }),
          map((response) => {
            if (response.statusCode === 200) {
              this.toastService.add({
                summary: 'Create JobPost',
                severity: 'success',
                detail: 'Jobpost created successfully..',
              });
              this.loadingService.hideLoading();
            } else {
              this.toastService.add({
                summary: 'Create JobPost',
                severity: 'error',
                detail: 'Jobpost creation failed..',
              });
              this.loadingService.hideLoading();
            }
            return response.statusCode === 200;
          }),
          delay(3000)
        )
        .subscribe({
          next: (response: boolean) => {
            if (response) this.router.navigate(['/company/jobs']);
          },
          error: error => {
            this.toastService.add({
              severity: 'error',
              summary: 'Create JobPost',
              detail: error?.message,
              life: 3000
            });
            this.loadingService.hideLoading();
          }
        });
    }
  }

  //Saving as Draft Job Post
  saveDraft(): void {
    console.log('Save Post Job:', this.jobPostFormGroup);
    console.log(
      'Job Benefits:',
      this.jobPostFormGroup.controls.jobBenefits.value
    );
    this.isDraftJob = true;
    const draft = this.isDraftJob;
    this.jobPostFormGroup.get('isDraftJob')?.setValue(draft);
    this.jobPostFormGroup.get('interviewRound')?.setValue(this.countRound);
    this.jobPostFormGroup.patchValue({
      aboutCompany: this.aboutCompanyy,
    });
    const params = {
      formGroup: this.jobPostFormGroup,
      locations: this.locations,
      qualifications: this.qualifications,
      reqSkillSelectionList: this.reqSkillSelectionList,
      desSkillSelectionList: this.desSkillSelectionList,
      jobPostInterviewDetails: this.jobPostInterviewModel,
    } as ICreateJobPostParams;
    console.log('Draft FormGroup', this.jobPostFormGroup.getRawValue());
    const CompanyID = this.companyyID;
    this.loadingService.showLoading();
    this.jobPostService
      .getCreateJobPostPayload(params, CompanyID)
      .pipe(
        switchMap((payload: IJobPost) => {
          return this.jobPostService.createJobPost(payload);
        }),
        map((response) => {
          if (response.statusCode === 200) {
            this.toastService.add({
              summary: 'JobPost in draft',
              severity: 'success',
              detail: 'Jobpost saved as draft..',
            });
            this.loadingService.hideLoading();
          } else {
            this.toastService.add({
              summary: 'JobPost in draft',
              severity: 'error',
              detail: 'Jobpost failed to save..',
            });
            this.loadingService.hideLoading();
          }
          return response.statusCode === 200;
        }),
        delay(3000)
      )
      .subscribe({
        next: (response: boolean) => {
          if (response) this.router.navigate(['/company/jobs']);
        },
        error: error => {
          this.toastService.add({
            severity: 'error',
            summary: 'Create JobPost',
            detail: error?.message,
            life: 3000
          });
          this.loadingService.hideLoading();
        }
      });
  }

  onCancel() {
    this.router.navigate(['company', 'jobs']);
  }

  public closePopup() {
    this.interviewModelDisplay = false;
  }

  cancel(particularFormGroup: FormGroup) {
    particularFormGroup.reset();
    // this.isEditing = false;
  }

  deleteLocation(index: number): void {
    if (this.locations.length > 0) {
      this.locations.splice(index, 1);
    }
  }

  deleteQualification(index: number): void {
    this.qualifications.splice(index, 1);
  }

  closeModal() {
    // this.addLocation();
    this.locationDisplay = false;
  }


}
