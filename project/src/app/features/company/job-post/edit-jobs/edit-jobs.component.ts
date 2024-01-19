import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from '../../../../core/store/core.state';
import { ActivatedRoute, Router } from '@angular/router';
import { JobPostService, TJobPostDetailView } from '../job-post.service';
import {
  ICompanyBenefit,
  IJobPostBenefit,
  IJobPostInterviewDetails,
  IJobPostLocation,
  IJobPostLocationControls,
  IJobPostQualificationControls,
  IJobPostSkill,
  IJoiningPeriod,
  IPayscalePeriod,
} from '../models/job-post.model';
import { forkJoin, map, take, switchMap } from 'rxjs';
import {
  ICity,
  IMasterData,
  IQualification,
  ISpecialization,
  IState,
} from '../../../../shared/models/master-data.model';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { EditJobModalTypes } from '../constants/job-post-constants';
import { MessageService } from 'primeng/api';
import { selectCurrentCompany } from '../../../../core/store/company/company.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { ILocation } from '../../../../shared/models/shared.models';
import { environment } from '../../../../../environments/environment';
import { ICompany, getDefaultCompany } from '../../../../core/interfaces/company';
import { UserService } from '../../../../shared/services/user.service';
import { isPlatformBrowser } from '@angular/common';
import { CompanyService } from '../../services/company.service';
import { ICatagories, IInterviewType, IInterviewTypes, IInterviewingRole, IInterviewingType, IJobPostInterviewDetailsControls } from '../models/post-job.model';
import { PostJobService } from '../post-job.service';

@Component({
  selector: 'hb-edit-jobs',
  templateUrl: './edit-jobs.component.html',
  styleUrls: ['./edit-jobs.component.scss'],
})
export class EditJobsComponent implements OnInit {
  jobPostFormGroup = new FormGroup({
    industry: new FormControl(0, []),
    jobTitle: new FormControl('', []),
    jobType: new FormControl(0, []),
    compensation: new FormControl(0, []),
    interviewRound: new FormControl(0, []),
    payScalePeriod: new FormControl(0, []),
    joiningPeriod: new FormControl(0, []),
    jobDescription: new FormControl('', []),
    workPlace: new FormControl(0, []),
    pointOfContact: new FormControl(0, []),
    requiredSkills: new FormControl(0, []),
    requiredExperience: new FormControl(0, []),
    desiredExperience: new FormControl(0, []),
    desiredSkills: new FormControl(0, []),
    jobBenefits: new FormControl([], []),
    aboutCompany: new FormControl('', []),
    status: new FormControl('', []),
  });
  qualificationFormGroup = new FormGroup({
    qualification: new FormControl(0, []),
    specialization: new FormControl(0, []),
  });
  companyBenefitFormGroup = new FormGroup({
    benefitName: new FormControl('', []),
    description: new FormControl('', []),
    benefitID: new FormControl(0),
  });
  qualificationList: IQualification[] = [];
  specializationList: ISpecialization[] = [];
  mode: string = '';
  selectedIndex: number = 0;
  jobPostData!: any;
  clonedjobDetails: any;
  clonedHeaderParts: any;
  updatedHeaderParts: any;
  clonedBasicDetailParts: any;
  updatedBasicDetailParts: any;
  jobPostInterviewFormGroup!:FormGroup<IJobPostInterviewDetailsControls>;
  masterMapData: any = {};
  masterData!: IMasterData;
  loginData: any;
  payScalePeriods: IPayscalePeriod[] = [
    { payscaleType: 'Daily', payscaleCode: 1 },
    { payscaleType: 'Hourly', payscaleCode: 2 },
    { payscaleType: 'Weekly', payscaleCode: 3 },
    { payscaleType: 'Monthly', payscaleCode: 4 },
    { payscaleType: 'Annually', payscaleCode: 5 },
  ];

  joiningPeriods : IJoiningPeriod[] =  [
    {joiningType:'Immediate',joiningCode: 1},
    {joiningType:'15 days',joiningCode: 2},
    {joiningType:'1 Month',joiningCode: 3},
    {joiningType:'2 Month',joiningCode: 4},
    {joiningType:'3 Month',joiningCode: 5}
]

jobDataMap : {[key:string]:{[key:number]:string}} = {
  payScalePeriodsMap: {
    1:'Daily',
    2:'Hourly',
    3:'Weekly',
    4:'Monthly',
    5:'Annually'
  },
  joiningPeriodsMap: {
      1:'Immediate',
      2:'15 days',
      3:'1 month',
      4:'2 month',
      5:'3 month'
  }
}
  // joiningPeriods!: IJoiningPeriod[];
  editSections = EditJobModalTypes;
  statusList = [
    {
      name: 'Active',
      code: 'Active',
    },
    {
      name: 'InActive',
      code: 'InActive',
    },
  ];
  countRound: number = 0;
  isEditing: boolean = false;
  locationControls!: IJobPostLocationControls;
  qualificationControls!: IJobPostQualificationControls;
  skillOptions: any = [];
  jobPostID = 0;
  checkurl: string = '';
  showBasicDetailsModal: boolean = false;
  showHeaderModal: boolean = false;
  showQualificationModal: boolean = false;
  showLocationsModal = false;
  showReqSkillsModal = false;
  showDesSkillsModal = false;
  showBenefitsModal = false;
  companyLocations: ILocation[] = [];
  companyBenefits: {
    benefitID: number | null;
    benefitName: string | null;
    description: string | null;
  }[] = [];
  interviewModelDisplay:boolean = false;
  ExternalInterviewer:boolean = false;
  states?: IState[] = [];
  cities?: ICity[] = [];
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, []),
    stateID: new FormControl(0, []),
    cityID: new FormControl(0, []),
    streetAddress: new FormControl('', []),
    zipCode: new FormControl('', [
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
  });
  jobPostInterviewModel: IJobPostInterviewDetails[] = [];
  interviewRoundsLength: number = this.jobPostInterviewModel.length;
  locationDisplay: boolean = false;
  selectedDataIndexWhileEditing: number = 0;
  selectedCompanyBenefits: ICompanyBenefit[] = [];
  benefits: ICompanyBenefit[] = [];
  currentUpdateData!: any;
  requiredListSkills: IJobPostSkill[] = [];
  desiredListSKills: IJobPostSkill[] = [];
  selectedCategoryToBeDeleted: string = '';
  selectedDataToBeDeleted: any;
  deleteJobModal: boolean = false;
  selectedDataHeaderForConfirmation: string = '';
  countryId: number = 0;
  filter: boolean = false;
  currentCompany: ICompany | null = getDefaultCompany();
  companyyID: number | null = 0;
  companyyCode: string | null | undefined;
  gridColumns: any = [];
  gridActions: any = [];
  jobInterviewRounds: any[] = [];
  clonedJobInterviewRounds: any = [];
  editCount: number = 0;
  isNotUpdating: boolean = true;
  
  interviewTypes: IInterviewTypes[] = [];
  interviewingTypes: IInterviewingType[] = [];
  interviewingRoles: IInterviewingRole[] = [];
  categories: ICatagories[] = [];
  
  images = {
    nodata: `${environment.imageSrc}/nodata.png`,
    dummy: './../../../../../assets/images/dummy-user.png',
  };
  constructor(
    private store: Store<IAppState>,
    private activatedRoute: ActivatedRoute,
    private jobPostService: JobPostService,
    private postJobService: PostJobService,
    private toastService: MessageService,
    private router: Router,
    private companyService: CompanyService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object
    ) {
      if(isPlatformBrowser(this.platformId)){
        let data = localStorage.getItem('loginData');
        if(data){
          this.loginData = JSON.parse(data);
        }
      this.companyyID = this.loginData.companyID;
      this.companyyCode = this.loginData.companyCode;
      this.fetchBenefits(this.companyyID);
      }

      this.jobPostInterviewFormGroup = this.postJobService.getJobPostInterviewDetailsFormGroup();
     }
  
    

  

  ngOnInit() {
    this.checkurl = this.activatedRoute.snapshot.url[1].path;
    this.loadingService.showLoading();
    // this.currentCompany = this.jobPostService.getCurrentCompany();
    this.activatedRoute.params
      .pipe(
        switchMap((params) => {
          this.jobPostID = params['jobpost_id'];
          return forkJoin({
            jobPosts: this.jobPostService.getJobPostByJobPostId(this.jobPostID),
            masterData: this.store.pipe(select(selectMasterData), take(1)),
            companyData: this.store.pipe(select(selectCurrentCompany), take(1)),
          }).pipe(
            map((resp) => {
              this.jobPostData = resp?.jobPosts?.data || [];
              this.masterData = resp?.masterData;
              console.log("MATESTER data", this.masterData);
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
              this.currentCompany = resp?.companyData;
              this.jobPostInterviewModel = this.jobPostData?.jobPostInterviewDetails || [];
              this.jobInterviewRounds = this.jobPostInterviewModel.map((prop) => {
                return {
                ...prop,
                interviewType: this.masterMapData.interviewTypes[prop.interviewType],
                interviewingRole: this.masterMapData.interviewerDesignations[prop.interviewingRole]
              }})
              this.clonedJobInterviewRounds = this.jobInterviewRounds;
              // this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup(
              //   resp.jobPosts.data
              // );
              this.companyLocations = this.jobPostData?.jobPostLocations || [];
              this.companyBenefits = this.jobPostData?.jobPostBenefits?.map((benefitData:any)=>{
                return benefitData.companyBenefit;
              });
              this.requiredListSkills = this.jobPostData?.jobPostSkills?.filter(
                (data: IJobPostSkill) => data?.isRequired === true
              );
              this.desiredListSKills = this.jobPostData?.jobPostSkills?.filter(
                (data: IJobPostSkill) => data?.isRequired === false
              );
              this.qualificationList = resp?.masterData?.qualifications;
              // this.specializationList = resp.masterData.specializations;
              this.jobPostData.jobPostBenefits = this.jobPostData?.jobPostBenefits?.map((dataBenefit:any)=>{
                return dataBenefit?.companyBenefit?.benefitID;
              })
              this.clonedjobDetails = JSON.parse(JSON.stringify(this.jobPostData))
              this.clonedjobDetails.jobPostSkills = this.clonedjobDetails.jobPostSkills.sort((a:any, b:any) => {
                // First, sort by isRequired in descending order (true comes first)
                if (a.isRequired && !b.isRequired) {
                    return -1;
                } else if (!a.isRequired && b.isRequired) {
                    return 1;
                }
                
                // If isRequired values are the same, sort by jobSkillID in ascending order
                return a.jobSkillID - b.jobSkillID;
            });
              this.clonedHeaderParts = JSON.parse(JSON.stringify(this.clonedjobDetails,["title", "description","status"]))
              this.updatedHeaderParts = this.clonedHeaderParts;
              this.clonedBasicDetailParts = JSON.parse(JSON.stringify(this.clonedjobDetails,["industryID","jobTypeID","compensation","rounds","payScalePeriod","joiningPeriod","aboutCompany"]));
              this.updatedBasicDetailParts =  this.clonedBasicDetailParts; 
              this.setJobDataObtained();
              this.bindMasterDataToMap(
                resp.masterData.countries,
                'countries',
                'countryID',
                'countryName'
              );
              this.bindMasterDataToMap(
                resp.masterData.cities,
                'cities',
                'cityID',
                'cityName'
              );
              this.bindMasterDataToMap(
                resp.masterData.states,
                'states',
                'stateID',
                'stateName'
              );
              this.bindMasterDataToMap(
                resp.masterData.industries,
                'industries',
                'industryID',
                'industryName'
              );
              this.bindMasterDataToMap(
                resp.masterData.jobTypes,
                'jobTypes',
                'jobTypeID',
                'jobTypeName'
              );
              this.bindMasterDataToMap(
                resp.masterData.qualifications,
                'qualifications',
                'qualificationID',
                'qualificationName'
              );
              this.bindMasterDataToMap(
                resp.masterData.specializations,
                'specializations',
                'specializationID',
                'specializationName'
              );

              this.bindMasterDataToMap(
                this.payScalePeriods,
                'payScaleperiods',
                'payscaleCode',
                'payscaleType'
              );
              this.skillOptions = this.masterData?.skills;
              // this.skillOptions =
              //   this.jobPostService.getSkillOptionsMasterData();
              this.bindMasterDataToMap(
                this.skillOptions,
                'skills',
                'skillID',
                'skillName'
              );
              this.bindMasterDataToMap(
                resp.companyData?.benefits ?? [],
                'benefits',
                'benefitID',
                'benefitName'
              );
              this.bindMasterData();
              this.locationControls = this.jobPostService.getLocationControls(
                this.masterData.countries
              );
              this.qualificationControls =
                this.jobPostService.getQualificationControls(
                  this.masterData.qualifications
                );

                
              // this.setSpecializations();
              this.updateValidators();
            })
          );
        })
      )
      .subscribe(()=>{
        this.loadingService.hideLoading();
      },
      (err)=>{
        const errorMessage = this.userService.getErrorMassage();
        const result = errorMessage === "undefined" ? 'occurred.' : errorMessage;
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Edit Jobs',
          severity: 'error',
          detail: `Error ${result}`,
        });
        this.loadingService.hideLoading();
      }
      );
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
          classList:'schedule-job-action-edit hb-action-icon-edit hb-edit-action action-icon',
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
        
        this.jobPostInterviewModel.forEach((element, i) => {
          element.round = i + 1;
        })
        
       }
       else if (event.action.toLowerCase() === 'delete') {
        this.openDeleteConfirmation('removeInterviewDetails',event.data)
        //  this.removeInterviewDetails(event.data);
         console.log('Deleted Interview Rounds Data ** ', this.jobPostInterviewModel);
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
        console.log('Deleted jobInterviewRounds ##', this.jobInterviewRounds, 'JobPostModel ',this.jobPostInterviewModel)
      }
      this.toastService.add({
        summary: 'JobPost Interview details',
        severity: 'success',
        detail: 'JobPost Interview details has been removed successfully.',
      });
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

 
  addInterviewDetails(isFromAddMore = false) {
    this.isNotUpdating = false;
    const data =
      this.jobPostInterviewFormGroup.getRawValue() as IJobPostInterviewDetails;
    if (!this.isEditing) {
      this.countRound = this.jobPostInterviewModel.length + 1;
      // const count = this.countRound + 1;
      this.jobPostInterviewFormGroup.get('round')?.setValue(this.countRound);
      this.jobPostInterviewFormGroup.controls.includeExternalInterviewer.setValue(
        this.ExternalInterviewer
      );
      this.jobPostInterviewModel.push({ ...data, round: this.countRound });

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
      this.jobInterviewRounds = this.jobPostInterviewModel.map((prop) => {
        return {
        ...prop,
        interviewType: this.masterMapData.interviewTypes[prop.interviewType],
        interviewingRole: this.masterMapData.interviewerDesignations[prop.interviewingRole]
      }})
      // this.jobInterviewRounds = this.intData;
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
      // this.countRound = this.jobPostInterviewModel.length;
      // this.jobPostInterviewModel.push({ ...data, round: this.countRound });
      this.jobInterviewRounds = this.jobPostInterviewModel.map((prop:any) => {
        return {
        ...prop,
        interviewType: this.masterMapData.interviewTypes[prop.interviewType],
        interviewingRole: this.masterMapData.interviewerDesignations[prop.interviewingRole]
      }});
      // this.jobInterviewRounds = this.intData;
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

  bindMasterData(): void {
    this.payScalePeriods = this.jobPostService.getPayScalePeriodMasterData();
    this.joiningPeriods = this.jobPostService.getJoiningPeriodMasterData();
    this.interviewTypes = this.postJobService.getInterviewTypesMasterData();
    this.interviewingTypes =
      this.postJobService.getInterviewingTypesMasterData();
    this.interviewingRoles =
      this.postJobService.getInterviewingRolesMasterData();
    this.categories = this.postJobService.getCatagoriesMasterData();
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


  getJobPostInterviewDetailsFormGroup(jobPostIntData: IJobPostInterviewDetails | null = null): FormGroup<IJobPostInterviewDetailsControls>{
    return new FormGroup<IJobPostInterviewDetailsControls>({
        round: new FormControl({value: jobPostIntData ? jobPostIntData.round : 1, disabled: false}, {nonNullable: true}),
        interviewType: new FormControl({value: jobPostIntData ? jobPostIntData.interviewType : 0, disabled: false}, {nonNullable: true, validators:[Validators.required]}),
        interviewingType: new FormControl({value: jobPostIntData ? jobPostIntData.interviewingType : null, disabled: false}, {nonNullable: false, validators:[Validators.required]}),
        interviewingRole: new FormControl({value: jobPostIntData ? jobPostIntData.interviewingRole : null, disabled: false}, {nonNullable: false, validators:[Validators.required]}),
        interviewerCount: new FormControl({value: jobPostIntData ? jobPostIntData.interviewerCount : null, disabled: false}, {nonNullable: false}),
        interviewerExperence: new FormControl({value: jobPostIntData ? jobPostIntData.interviewerExperence : null, disabled: false}, {nonNullable: false, validators:[Validators.required]}),
        includeExternalInterviewer: new FormControl({value: jobPostIntData ? jobPostIntData.includeExternalInterviewer : null, disabled: false}, {nonNullable: false}),
        botInterviewTopic: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewTopic : null, disabled: false}, {nonNullable: false}),
        botInterviewLevel: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewLevel : null, disabled: false}, {nonNullable: false}),
        botInterviewOptions: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewOptions : null, disabled: false}, {nonNullable: false}),
        botInterviewTotalQuestion: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewTotalQuestion : null, disabled: false}, {nonNullable: false}),
        botInterviewQualifyingMarks: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewQualifyingMarks : null, disabled: false}, {nonNullable: false}),
        communication: new FormControl({value: jobPostIntData ? jobPostIntData.communication : null, disabled: false}, {nonNullable: false}),
        technicalAbilty: new FormControl({value: jobPostIntData ? jobPostIntData.technicalAbilty : null, disabled: false}, {nonNullable: false}),
        attitude: new FormControl({value: jobPostIntData ? jobPostIntData.attitude : null, disabled: false}, {nonNullable: false}),
        appearance: new FormControl({value: jobPostIntData ? jobPostIntData.appearance : null, disabled: false}, {nonNullable: false}),
        presentation: new FormControl({value: jobPostIntData ? jobPostIntData.presentation : null, disabled: false}, {nonNullable: false}),
    });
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
      }
    });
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

  setJobDataObtained() {
    this.jobPostFormGroup.patchValue({
      industry: this.jobPostData ? this.jobPostData?.industryID : 0,
      jobTitle: this.jobPostData ? this.jobPostData?.title : '',
      jobType: this.jobPostData ? this.jobPostData?.jobTypeID : 0,
      compensation: this.jobPostData ? this.jobPostData?.maxPay : 0,
      interviewRound: this.jobPostData ? this.jobPostData?.rounds : 0,
      payScalePeriod: this.jobPostData ? this.jobPostData?.payScalePeriod : 0,
      joiningPeriod: this.jobPostData ? this.jobPostData?.joiningPeriod : 0,
      jobDescription: this.jobPostData ? this.jobPostData?.description : '',
      workPlace: this.jobPostData ? this.jobPostData?.modeOfWork : null,
      pointOfContact: this.jobPostData ? this.jobPostData?.poc : 0,
      jobBenefits:  this.jobPostData?.jobPostBenefits,
      // requiredSkills: this.jobPostData ? this.jobPostData.industryID : null,
      // requiredExperience: this.jobPostData ? this.jobPostData.industryID : null,
      // desiredExperience: this.jobPostData ? this.jobPostData.industryID : null,
      // jobBenefits: this.jobPostData ? this.jobPostData.jobPostBenefits : null,
      aboutCompany: this.jobPostData ? this.jobPostData.aboutCompany : '',
      status: this.jobPostData ? this.jobPostData.status : null,
    });
  
  }

  updateFormData() {
    return this.jobPostService.getJobPostByJobPostId(this.jobPostID).pipe(
      map((resp: TJobPostDetailView) => {
        this.jobPostData = resp.data;
        // this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup(
        //   this.jobPostData
        // );
        return resp.data;
      })
    );
  }

  deepValueEqual(obj1: any, obj2: any): boolean {
    const stringifiedObj1 = JSON.stringify(obj1);
    const stringifiedObj2 = JSON.stringify(obj2);

    return stringifiedObj1 === stringifiedObj2;
  }


  preparePayload(JobPostBasicDetails: any, JobPostHeader: any,JobPostLocations: any, JobPostQualifications: any){
    let JobPostSkills: any = [...this.requiredListSkills,...this.desiredListSKills];
    let JobPostBenefitsID:any = this.jobPostFormGroup.controls.jobBenefits.value || [];
    let JobPostBenefits = [];
    let JobPostInterviewDetails = this.jobInterviewRounds || [];

    let ModifiedObjectNames = [
      EditJobModalTypes.JobPostHeader,
      EditJobModalTypes.JobPostBasicDetails,
      EditJobModalTypes.JobPostBenefits,
      EditJobModalTypes.JobPostLocation,
      EditJobModalTypes.JobPostInterviewDetails,
      EditJobModalTypes.JobPostSkill,
      EditJobModalTypes.JobPostQualification
    ]
    if(this.deepValueEqual(this.clonedHeaderParts, JobPostHeader)){
      JobPostHeader = {}
      ModifiedObjectNames = ModifiedObjectNames.filter(modifier => modifier !== EditJobModalTypes.JobPostHeader);
    }

    if(this.deepValueEqual(this.clonedBasicDetailParts, JobPostBasicDetails)){
      JobPostBasicDetails = {}
      ModifiedObjectNames = ModifiedObjectNames.filter(modifier => modifier !== EditJobModalTypes.JobPostBasicDetails);
    }

    if(this.deepValueEqual(this.clonedJobInterviewRounds, JobPostInterviewDetails)){
      JobPostInterviewDetails = []
      ModifiedObjectNames = ModifiedObjectNames.filter(modifier => modifier !== EditJobModalTypes.JobPostInterviewDetails);
    }

    if(this.deepValueEqual(this.clonedjobDetails.jobPostLocations, JobPostLocations)){
      JobPostLocations = []
      ModifiedObjectNames = ModifiedObjectNames.filter(modifier => modifier !== EditJobModalTypes.JobPostLocation);
    }
    if(this.deepValueEqual(this.clonedjobDetails.jobPostBenefits, this.jobPostFormGroup.controls.jobBenefits.value)){
      JobPostBenefits = [];
      ModifiedObjectNames = ModifiedObjectNames.filter(modifier => modifier !== EditJobModalTypes.JobPostBenefits);
    }
    else{
       //this.benefits -dropdown data
       //JobPostBenefitsID = selectedData
       //this.clonedjobDetails.jobPostBenefits - backend bata aayeko data
      JobPostBenefits = this.benefits.map((data:any)=>{
        if(JobPostBenefitsID.includes(data.benefitID))
          data.isDeleted = false;
        else
        data.isDeleted = true;
        return data
      })
    }
    if(this.deepValueEqual(this.clonedjobDetails.jobPostQualifications, JobPostQualifications)){
      JobPostQualifications = []
      ModifiedObjectNames = ModifiedObjectNames.filter(modifier => modifier !== EditJobModalTypes.JobPostQualification);
    }
    if(this.deepValueEqual(this.clonedjobDetails.jobPostSkills, JobPostSkills)){
      JobPostSkills = []
      ModifiedObjectNames = ModifiedObjectNames.filter(modifier => modifier !== EditJobModalTypes.JobPostSkill);
    }
    return {
      JobPostID: this.jobPostID,
      CompanyID: this.loginData.companyID,
      companyCode: this.loginData.companyCode,
      userID: this.loginData.userID,
      isDraftJob: false,
      ModifiedBy: this.loginData.firstName,
      JobPostBasicDetails,
      JobPostHeader,
      JobPostLocations,
      JobPostQualifications,
      JobPostBenefits,
      JobPostSkills,
      JobPostInterviewDetails,
      ModifiedObjectNames
    }
  }
  updateValidators() {
    this.jobPostFormGroup.controls.jobTitle.setValidators(Validators.required);
    this.jobPostFormGroup.controls.status.setValidators(Validators.required);
    this.jobPostFormGroup.controls.jobDescription.setValidators(
      Validators.required
    );

    this.jobPostFormGroup.controls.industry.setValidators(Validators.required);
    this.jobPostFormGroup.controls.jobType.setValidators(Validators.required);
    this.jobPostFormGroup.controls.compensation.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.interviewRound.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.payScalePeriod.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.aboutCompany.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.desiredExperience.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.requiredExperience.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.desiredSkills.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.requiredSkills.setValidators(
      Validators.required
    );
  }

  closeModal() {
    this.isNotUpdating = false;
    this.addLocation();
    this.locationDisplay = false;
  }

  public addLocation(isFromAddMore = false) {
    const data = {
      ...this.locationFormGroup.getRawValue(),
      ...{
        companyLocationID: 0,
        companyID: 0,
        isPrimary: !!this.companyLocations.length ? false : true,
      },
    };
    if (!this.isEditing) {
      this.companyLocations.push(data);
      if (!isFromAddMore) {
        this.toastService.add({
          summary: 'Location',
          severity: 'success',
          detail: 'Location has been added successfully.',
        });
      } else {
        this.toastService.add({
          summary: 'Location',
          severity: 'success',
          detail: 'Location has been added successfully.',
        });
      }
    } else {
      this.companyLocations[this.selectedDataIndexWhileEditing] = data;
      this.toastService.add({
        summary: 'Location',
        severity: 'success',
        detail: 'Location has been edited successfully.',
      });
    }
    this.locationFormGroup.reset();
    this.locationFormGroup.patchValue({ countryID: this.countryId });
  }

  removeLocation(location: ILocation): void {
    const index = this.companyLocations.indexOf(location);
    if (index > -1) {
      this.companyLocations.splice(index, 1);
    }
    this.toastService.add({
      summary: 'Location',
      severity: 'success',
      detail: 'Location has been removed successfully.',
    });
  }

  onSave(editedSection: string, closeModal = false, isRequiredSkill = false) {
    this.isNotUpdating = false;
    switch (editedSection) {
      case EditJobModalTypes.JobPostBasicDetails: {
        this.showBasicDetailsModal = false;
        this.jobPostData.industryID =
          this.jobPostFormGroup.controls.industry.value || 0;
        this.jobPostData.title = this.jobPostFormGroup.controls.jobTitle.value;
        this.jobPostData.jobTypeID =
          this.jobPostFormGroup.controls.jobType.value || 0;
        this.jobPostData.maxPay =
          this.jobPostFormGroup.controls.compensation.value || 0;
        this.jobPostData.rounds =
          this.jobPostFormGroup.controls.interviewRound.value || 0;
        this.jobPostData.payScalePeriod =
          this.jobPostFormGroup.controls.payScalePeriod.value;
        this.jobPostData.joiningPeriod =
          this.jobPostFormGroup.controls.joiningPeriod.value;
        this.jobPostData.description =
          this.jobPostFormGroup.controls.jobDescription.value;
        this.jobPostData.modeOfWork =
          this.jobPostFormGroup.controls.compensation.value;
        this.jobPostData.poc =
          this.jobPostFormGroup.controls.pointOfContact.value;
        this.jobPostData.aboutCompany =
          this.jobPostFormGroup.controls.aboutCompany.value;
        const { industryID,jobTypeID,maxPay,rounds,payScalePeriod,joiningPeriod,description,modeOfWork,poc,aboutCompany} = this.jobPostData;  
        this.updatedBasicDetailParts  = { industryID,jobTypeID,maxPay,rounds,payScalePeriod,joiningPeriod,description,modeOfWork,poc,aboutCompany};
        this.toastService.add({
          summary: 'JobPost Basic Details',
          severity: 'success',
          detail: 'JobPost Basic Details added successfully.',
        });
        break;
      }
      case EditJobModalTypes.JobPostHeader: {
        this.jobPostData.title = this.jobPostFormGroup.controls.jobTitle.value;
        this.jobPostData.description =
          this.jobPostFormGroup.controls.jobDescription.value;
        this.jobPostData.status = this.jobPostFormGroup.controls.status.value;
        const { title, description, status } =  this.jobPostData;
        this.updatedHeaderParts = { title, description, status };
        this.showHeaderModal = false;
        this.toastService.add({
          summary: 'JobPost Basic Details',
          severity: 'success',
          detail: 'JobPost Basic Details added successfully.',
        });
        break;
      }
      case EditJobModalTypes.JobPostLocation: {
        this.showLocationsModal = !closeModal;
        this.locationControls.city.setValue(0);
        this.locationControls.country.setValue(0);
        this.locationControls.state.setValue(0);
        this.locationControls.cityOptions = [];
        this.locationControls.stateOptions = [];
        break;
      }
      case EditJobModalTypes.JobPostQualification: {
        if (this.mode === 'edit') {
          this.jobPostData.jobPostQualifications[
            this.selectedIndex
          ].qualificationID =
            this.qualificationFormGroup.controls['qualification'].value;
          this.jobPostData.jobPostQualifications[
            this.selectedIndex
          ].specializationID =
            this.qualificationFormGroup.controls['specialization'].value;
            this.toastService.add({
              summary: 'JobPost Qualifications',
              severity: 'success',
              detail: 'JobPost Qualifications edited successfully.',
            });
        } else {
          const obtainQualification = {
            jobPostQualificationID: 0,
            qualificationID:
              this.qualificationFormGroup.controls['qualification'].value,
            jobPostID: 0,
            specializationID:
              this.qualificationFormGroup.controls['specialization'].value,
            status: 'Active',
          };

          this.jobPostData.jobPostQualifications.push(obtainQualification);
          this.toastService.add({
            summary: 'JobPost Qualifications',
            severity: 'success',
            detail: 'JobPost Qualifications added successfully.',
          });
        }
        this.qualificationFormGroup.reset();
        this.showQualificationModal = !closeModal;
        break;
      }
      case EditJobModalTypes.JobPostSkill: {
        if (isRequiredSkill) {
          const index = this.requiredListSkills.findIndex(skill => skill.skillID === this.jobPostFormGroup.controls.requiredSkills.value);
          if (index !== -1) {
              this.requiredListSkills[index].yearsOfExperience = this.jobPostFormGroup.controls.requiredExperience.value;
          } else {
            let skills = {
              skillID: this.jobPostFormGroup.controls.requiredSkills.value || 0,
              jobPostID: this.jobPostID,
              yearsOfExperience:this.jobPostFormGroup.controls.requiredExperience.value ?? 0,
              isRequired: true,
              jobSkillID: 0
            }
            this.requiredListSkills.push(skills);
          }
          this.showReqSkillsModal = !closeModal;
          this.jobPostFormGroup.controls.requiredExperience.setValue(1);
          this.jobPostFormGroup.controls.requiredSkills.setValue(null);
          this.toastService.add({
            summary: 'JobPost required skills',
            severity: 'success',
            detail: 'JobPost required skills added successfully.',
          });
        } else {
          const index = this.desiredListSKills.findIndex(skill => skill.skillID === this.jobPostFormGroup.controls.desiredSkills.value);
          if (index !== -1) {
              this.desiredListSKills[index].yearsOfExperience = this.jobPostFormGroup.controls.desiredExperience.value
          } else {
            let skills = {
              skillID: this.jobPostFormGroup.controls.desiredSkills.value || 0,
              jobPostID: this.jobPostID,
              yearsOfExperience:this.jobPostFormGroup.controls.desiredExperience.value ?? 0,
              isRequired: false,
              jobSkillID: 0
            }
            this.desiredListSKills.push(skills);
          }
          // this.desiredListSKills.push({
          //   skillID: this.jobPostFormGroup.controls.desiredSkills.value || 0,
          //   jobPostID: this.jobPostID,
          //   yearsOfExperience:this.jobPostFormGroup.controls.desiredExperience.value ?? 0,
          //   isRequired: false,
          //   jobSkillID: 0
          // })
          this.showDesSkillsModal = !closeModal;
          this.jobPostFormGroup.controls.desiredExperience.setValue(1);
          this.jobPostFormGroup.controls.desiredSkills.setValue(null);
          this.toastService.add({
            summary: 'JobPost desired skills',
            severity: 'success',
            detail: 'JobPost desired skills added successfully.',
          });
        }
        break;
      }
      case EditJobModalTypes.JobPostBenefits: {
        this.showBenefitsModal = !closeModal;
        this.jobPostFormGroup.controls.jobBenefits.setValue(null);
        break;
      }
    }

  }

  onSaveAsDraft() {
    // console.log("test point",this.jobPostData.jobPostLocations);
  let finalPayload =  this.preparePayload(this.updatedBasicDetailParts, this.updatedHeaderParts,this.jobPostData.jobPostLocations,this.jobPostData.jobPostQualifications);
    this.loadingService.showLoading();
   this.jobPostService.updateJobPost(finalPayload).subscribe((data)=>{
    this.loadingService.hideLoading();
    this.toastService.add({
      summary: 'JobPost Update',
      severity: 'success',
      detail: 'JobPost updated successfully..',
    });
    this.router.navigate(['/company/jobs']);
   },(err)=>{
    const errorMessage = this.userService.getErrorMassage();
    const result = errorMessage === "undefined" ? 'occurred.' : errorMessage;
    this.loadingService.hideLoading();
    this.toastService.add({
      summary: 'Edit Jobs',
      severity: 'error',
      detail: `Error ${result}`,
    });
   })
  
  }
  
  setStates(countryId: number | null): void {
    // console.log(this.masterData?.countries,"pkpkpkpkpk");
    // this.masterData?.countries?.filter(c => console.log(c.countryName))?.sort() ?? [];
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    // if (this.states?.length)
    //   this.setCities(this.currentCompany?.stateID ?? this.states[0].stateID);
    // this.locationFormGroup.get('zipCode')?.setValue(null);
    // this.locationFormGroup.get('streetAddress')?.setValue(null);
    // this.locationFormGroup.get('cityID')?.setValue(null);
    // this.companyProfileForm.controls.additionalDetails.
  }
  // setStates(): void {
  //   const countryId = this.locationControls.country.value;
  //   this.locationControls.stateOptions =
  //     !countryId || countryId === 0
  //       ? []
  //       : this.masterData?.states
  //           ?.filter((s) => s.countryID === countryId)
  //           .sort((a, b) => a.stateName.localeCompare(b.stateName));
  //   this.locationControls.cityOptions = [];
  // }

  setCities(stateId: number): void {
    this.cities = this.masterData?.cities
      ?.filter((s) => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
    // if (this.isEditing)
    // {
    //   alert(this.selectedLocationTest.cityID || 0);
    //   this.locationFormGroup.controls.cityID.patchValue(this.selectedLocationTest.cityID || 0);
    // } 
  }

  // setCities(): void {
  //   const stateId = Number(this.locationControls.state.value);
  //   this.locationControls.cityOptions =
  //     !stateId || stateId === 0
  //       ? []
  //       : this.masterData?.cities
  //           ?.filter((s) => s.stateID === stateId)
  //           ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  // }

  setSpecializations(): void {
    // this.specializationList = this.masterData?.specializations;
    this.specializationList = this.masterData?.specializations
    .filter(
      (f) =>
        f.specializationID ===
        Number(this.qualificationFormGroup.controls.qualification.value)
    );
  }

  onBack(): void {
    // this.loadingService.showLoading();
    this.router.navigate(['/company/jobs']);
  }

  deleteLocation(location: IJobPostLocation): void {
    this.jobPostService
      .deleteLocation(location.jobPostLocationID)
      .pipe(
        switchMap((resp: any) => {
          return this.updateFormData().pipe(
            map(() => {
              return resp;
            })
          );
        })
      )
      .subscribe({
        next: (response: any) => {
          if (response?.statusCode === 200) {
            this.toastService.add({
              summary: 'JobPost Location Deleted',
              severity: 'success',
              detail: 'Location deleted successfully..',
            });
          } else {
            this.toastService.add({
              summary: 'Delete JobPost Location',
              severity: 'error',
              detail: 'Location deleted successfully..',
            });
          }
        },
      });
  }

  deleteQualification(qualification: any): void {
    const index =
      this.jobPostData?.jobPostQualifications.indexOf(qualification);
    if (index > -1) {
      this.jobPostData?.jobPostQualifications.splice(index, 1);
    }
    this.toastService.add({
      summary: 'Job Qualification',
      severity: 'success',
      detail: 'Job Qualification has been removed successfully.',
    });
    this.setJobDataObtained();

    // deleteQualification(qualification: IJobPostQualification): void {
    // this.jobPostService
    //   .deleteQualification(qualification.jobPostQualificationID)
    //   .pipe(
    //     switchMap((resp: any) => {
    //       return this.updateFormData().pipe(
    //         map(() => {
    //           return resp;
    //         })
    //       );
    //     })
    //   )
    //   .subscribe({
    //     next: (response: any) => {
    //       if (response?.statusCode === 200) {
    //         this.toastService.add({
    //           summary: 'JobPost Qualification Deleted',
    //           severity: 'success',
    //           detail: 'Qualification deleted successfully..',
    //         });
    //       } else {
    //         this.toastService.add({
    //           summary: 'Delete Qualification Location',
    //           severity: 'error',
    //           detail: 'Qualification deleted successfully..',
    //         });
    //       }
    //     },
    //   });
  }

  deleteBenefit(benefit: IJobPostBenefit): void {
    this.jobPostService
      .deleteBenefit(benefit.jobPostBenefitID)
      .pipe(
        switchMap((resp: any) => {
          return this.updateFormData().pipe(
            map(() => {
              return resp;
            })
          );
        })
      )
      .subscribe({
        next: (response: any) => {
          if (response?.statusCode === 200) {
            this.toastService.add({
              summary: 'JobPost Benefit Deleted',
              severity: 'success',
              detail: 'Benefit deleted successfully..',
            });
          } else {
            this.toastService.add({
              summary: 'Delete JobPost Benefit',
              severity: 'error',
              detail: 'Benefit deleted successfully..',
            });
          }
        },
      });
  }

  deleteSkill(skill: IJobPostSkill,isRequired:boolean = false): void {
    const listSkills = isRequired ? this.requiredListSkills : this.desiredListSKills;
    const index = listSkills.indexOf(skill);
    if (index > -1) {
        listSkills.splice(index, 1);
        this.toastService.add({
            summary: 'Job Skills',
            severity: 'success',
            detail: 'Job Skill has been removed successfully.',
        });
    }
   
    this.setJobDataObtained();
  }

  // deleteSkill(skill: IJobPostSkill): void {
  //   this.jobPostService
  //     .deleteSkill(skill.jobSkillID)
  //     .pipe(
  //       switchMap((resp: any) => {
  //         return this.updateFormData().pipe(
  //           map(() => {
  //             return resp;
  //           })
  //         );
  //       })
  //     )
  //     .subscribe({
  //       next: (response: any) => {
  //         if (response?.statusCode === 200) {
  //           this.toastService.add({
  //             summary: 'JobPost Skill Deleted',
  //             severity: 'success',
  //             detail: 'Skill deleted successfully..',
  //           });
  //         } else {
  //           this.toastService.add({
  //             summary: 'Delete JobPost Skill',
  //             severity: 'error',
  //             detail: 'Skill deleted successfully..',
  //           });
  //         }
  //       },
  //     });
  // }

  isQualificationValid() {
    if (
      this.qualificationFormGroup.invalid ||
      this.qualificationFormGroup.get('qualification')?.value === null ||
      this.qualificationFormGroup.get('qualification')?.value === 0 ||
      this.qualificationFormGroup.get('specialization')?.value === null ||
      this.qualificationFormGroup.get('specialization')?.value === 0
    ) {
      return true;
    }
    return false;
  }
  updateQualification(mode: string, qualification: any = null, index: number = 0) {
    this.mode = mode;
    this.selectedIndex = index;
    this.currentUpdateData = qualification;
    console.log("Qualification:", qualification);
    if (mode === 'edit') {
      this.qualificationFormGroup.controls.qualification.patchValue(
        qualification.qualificationID
      );
      this.setSpecializations();

      this.qualificationFormGroup.controls.specialization.patchValue(
        qualification.specializationID
      );
      // this.setSpecializations();
    } else {
      this.qualificationFormGroup.reset();
    }
    this.showQualificationModal = true;
  }

  updateSkill(skill: IJobPostSkill, isRequired: boolean): void {
    this.currentUpdateData = skill;
    if (isRequired) {
      this.jobPostFormGroup.controls.requiredExperience.setValue(
        skill.yearsOfExperience
      );
      this.showReqSkillsModal = true;
    } else {
      this.jobPostFormGroup.controls.desiredExperience.setValue(
        skill.yearsOfExperience
      );
      this.showDesSkillsModal = true;
    }
  }
  updateLocation(location: any) {
    this.currentUpdateData = location;
    this.locationControls.country.setValue(location.countryID);
    this.locationControls.state.setValue(location.stateID);
    this.locationControls.city.setValue(location.cityID);
    // this.setStates();
    // this.setCities();
    this.showLocationsModal = true;
  }

  onModalHide() {
    this.resetControls();
  }

  resetControls() {
    this.locationControls = this.jobPostService.getLocationControls(
      this.masterData.countries
    );
    this.qualificationControls = this.jobPostService.getQualificationControls(
      this.masterData.qualifications
    );

    this.jobPostFormGroup.controls.requiredSkills.setValue(null);
    this.jobPostFormGroup.controls.requiredExperience.setValue(1);
    this.jobPostFormGroup.controls.desiredSkills.setValue(null);
    this.jobPostFormGroup.controls.desiredExperience.setValue(1);
    this.qualificationControls.qualification.setValue(null);
    this.qualificationControls.specialization.setValue(null);
    this.jobPostFormGroup.controls.jobBenefits.setValue(null);
    this.jobPostFormGroup.markAsUntouched();
    this.currentUpdateData = null;
  }

  openBasicDetailsModal() {
    this.showBasicDetailsModal = true;
    this.setJobDataObtained();
    // this.jobPostFormGroup.controls.industry.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.jobType.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.compensation.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.interviewRound.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.payScalePeriod.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.joiningPeriod.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.aboutCompany.setValue(
    //   this.jobPostData.aboutCompany
    // );
  }

  openHeaderModal() {
    this.showHeaderModal = true;
    this.jobPostFormGroup.controls.jobTitle.setValue(this.jobPostData?.title);
    this.jobPostFormGroup.controls.status.setValue(this.jobPostData?.status);
    this.jobPostFormGroup.controls.jobDescription.setValue(
      this.jobPostData?.description
    );
  }

  populateFormForEdit(selectedFormGroup: FormGroup, media: any) {
    selectedFormGroup.patchValue(media);
  }

  public editParticularData<T>(
    selectedFormGroup: FormGroup,
    selectedData: any,
    selectedDataKey: string,
    index: number
  ): void {
    this.isEditing = true;
    this.selectedDataIndexWhileEditing = index;
    if(selectedDataKey==='Location')
    {
      this.setStates(selectedData.countryID);
      this.setCities(selectedData.stateID);
    }
    else if(selectedDataKey==='InterviewDetail')
    {
      selectedData = this.jobPostInterviewModel[this.selectedDataIndexWhileEditing];
    }

    this.populateFormForEdit(selectedFormGroup, selectedData);
    switch (selectedDataKey) {
      case 'Location':
        this.locationDisplay = true;
        break;

      case 'Benefit':
        this.showBenefitsModal = true;
        break;
      
        case 'InterviewDetail':
          this.interviewModelDisplay = true;
          // this.editCount = this.jobPostInterviewModel[index].round;
          this.editCount = this.jobPostInterviewModel[index]?.round;
          this.jobPostInterviewModel.forEach((element, i) => {
            element.round = i + 1;
          });
          break;  
    }
  }
  addCompanyBenefit(isFromAddMore = false) {
    const data = this.companyBenefitFormGroup.getRawValue();
    if (!this.isEditing) {
      this.companyBenefits.push(data);
      this.toastService.add({
        summary: 'Benefit',
        severity: 'success',
        detail: 'Benefit has been added successfully.',
      });
    } else {
      this.companyBenefits[this.selectedDataIndexWhileEditing] = data;
      this.toastService.add({
        summary: 'Benefit',
        severity: 'success',
        detail: 'Benefit has been edited successfully.',
      });
    }
    this.companyBenefitFormGroup.reset();
    if (!isFromAddMore) {
      this.showBenefitsModal = false;
    }
  }
  cancel(particularFormGroup: FormGroup) {
    particularFormGroup.reset();
    this.isEditing = false;
  }

  openDeleteConfirmation(selectedCategory: string, selectedData: any) {
    switch (selectedCategory) {
      case 'qualification':
        this.selectedDataHeaderForConfirmation = 'qualification'
        break;
      case 'benefit':
        this.selectedDataHeaderForConfirmation = 'benefit'
        break;
      case 'location':
        this.selectedDataHeaderForConfirmation = 'location' 
        break; 
      case 'reqSkills':
        this.selectedDataHeaderForConfirmation = 'require skills'
        break;
      case 'desSkills':
        this.selectedDataHeaderForConfirmation = 'desire skills'
        break;
      case 'removeInterviewDetails':
        this.selectedDataHeaderForConfirmation = 'interview detail'  
    }
    this.selectedCategoryToBeDeleted = selectedCategory;
    this.selectedDataToBeDeleted = selectedData;
    this.deleteJobModal = true;
  }

  onJobPostDelete(selectedCategory: string, selectedData: any) {
    this.isNotUpdating = false;
    switch (selectedCategory) {
      case 'qualification':
        this.deleteQualification(selectedData);
        break;
      case 'benefit':
        this.removeCompanyBenefit(selectedData);
        break;
      case 'location':
        this.removeLocation(selectedData); 
        break; 
      case 'reqSkills':
        this.deleteSkill(selectedData,true);
        break;
      case 'desSkills':
        this.deleteSkill(selectedData,false);
        break;
      case 'removeInterviewDetails':
        this.removeInterviewDetails(selectedData);  
    }
    this.deleteJobModal = false;
  }

  removeCompanyBenefit(benefit: any): void {
    const index = this.companyBenefits.indexOf(benefit);
    if (index > -1) {
      this.companyBenefits.splice(index, 1);
    }
    this.toastService.add({
      summary: 'Company Benefit',
      severity: 'success',
      detail: 'Company Benefit has been removed successfully.',
    });
  }

  isBenefitValid() {
    if (
      this.companyBenefitFormGroup.invalid ||
      this.companyBenefitFormGroup.get('title')?.value === null ||
      this.companyBenefitFormGroup.get('title')?.value === '' ||
      this.companyBenefitFormGroup.get('description')?.value === null ||
      this.companyBenefitFormGroup.get('description')?.value === ''
    ) {
      return true;
    }
    return false;
  }

  isRequiredSkillsValid() {
    if (
      this.jobPostFormGroup.get('requiredSkills')?.value === null ||
      this.jobPostFormGroup.get('requiredSkills')?.value === 0 ||
      this.jobPostFormGroup.get('requiredExperience')?.value === null ||
      this.jobPostFormGroup.get('requiredExperience')?.value === 0
    ) {
      return true;
    }
    return false;
  }

  isDesiredSkillsValid() {
    if (
      this.jobPostFormGroup.get('desiredSkills')?.value === null ||
      this.jobPostFormGroup.get('desiredSkills')?.value === 0 ||
      this.jobPostFormGroup.get('desiredExperience')?.value === null ||
      this.jobPostFormGroup.get('desiredExperience')?.value === 0
    ) {
      return true;
    }
    return false;
  }



  isLocationValid() {
    if (
      this.locationFormGroup.invalid ||
      this.locationFormGroup.get('countryID')?.value === null ||
      this.locationFormGroup.get('cityID')?.value === null ||
      this.locationFormGroup.get('stateID')?.value === 0 ||
      this.locationFormGroup.get('streetAddress')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === null
    ) {
      return true;
    }
    return false;
  }

  public requiredErrorCondition(particularFormGroup: FormGroup, field: string) {
    const fieldControl = particularFormGroup.get(field);
    return fieldControl?.errors?.['required'] && fieldControl?.['touched']
      ? true
      : false;
  }

  addlocationmodal() {
    this.locationDisplay = true;
    this.filter = true;
  }
 
}
