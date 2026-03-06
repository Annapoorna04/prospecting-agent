import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { ICity, IMasterData, IState } from '../../../shared/models/master-data.model';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { UserData, UserEducation, UserWorkPermit, UserLocationPreference, UserQualification } from '../../candidate/candidate';
import { CandidateService } from '../../candidate/candidate.service';
import { CommonService } from '../../../shared/services/common.service';
import { debounceTime, lastValueFrom, Subscription } from 'rxjs';
import { CompanyService } from '../../company/services/company.service';
import { InterviewerService } from '../interviewer.service';
import { HeaderNavbarComponent } from '../../../shared/components/layout/header-navbar/header-navbar.component';
import { IInterviewType } from '../../company/job-post/models/post-job.model';
import { PaymentService } from '../../company/services/payment.service';
import { ActivatedRoute, Router } from '@angular/router';
import { PostJobService } from '../../company/job-post/post-job.service';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { FreelancerInterviewService } from '../../superadmin/services/freelancer-interview.service';
@Component({
  selector: 'hb-interviewer-profile',
  templateUrl: './interviewer-profile.component.html',
  styleUrls: [ './interviewer-profile.component.scss' ]
})
export class InterviewerProfileComponent implements OnInit {
  @ViewChild(HeaderNavbarComponent, { static: false }) headerCompnent!: HeaderNavbarComponent;
  isVerified = '';
  selectedCountry: any;
  isCanada: boolean = false;
  visible: boolean = false;
  number: string = '';
  isPhoneValid = true;
  serviceCharge: number = 0;
  isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  skills = [ 'html', 'css', 'java', 'angular' ];
  showModal = false
  modalType: any = null
  modalFunctionality: any = null
  selectedEmploymentForEdit: any = null
  user!: UserData;
  userDetails!: any;
  currentIndex: number | null = null;
  userSkills: any = [];
  userEmployments!: any
  userBankingDetails!: any
  currentCompanies!: any
  userJobPreferences!: any;
  userEducations!: UserEducation[];
  userWorkPermits!: Array<UserWorkPermit>;
  userLocationPreferences!: UserLocationPreference[];
  userQualifications!: UserQualification[];
  interviewerDetails!: any;
  basicDetailsForm: any;
  showBasicDetailsModal = false;
  loginData: any
  overallRating: number = 0;
  totalReviews: number = 0;
  feedbackMessage: string = '';
  get roundedOverallRating(): number {
    if (!this.overallRating || this.overallRating === 0) {
      return 0;
    }
    return Math.round(this.overallRating);
  }
  languages: any[] = []
  industry: any[] = []
  formattedCity: any[] = []
  filteredFormatedCity: any[] = []
  filteredFormatedCityForCareerBreak: any[] = []
  filteredFormatedCityForJobPreferance: any[] = []
  filter = true
  masterData: IMasterData = getDefaultMasterData();
  currentCompany: ICompany | null = getDefaultCompany();
  imageData: any
  userProfile = {
    userProfile: "dGVzdA==",
    userProfileFileType: "png",
  }
  userImageUrl: any;
  validImage = false;
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };
  keySkillsFormGroup: any
  experienceFormGroup: any
  ProjectFormGroup: any
  todayDate = new Date()
  employmentType: any[] = [
    { name: 'Part Time', value: 'Part Time' },
    { name: 'Full Time', value: 'Full Time' },
    { name: 'Skill Rental', value: 'Skill Rental' }
  ]
  currencyList: any[] = [
    { name: '$ Dollar', symbol: '$', value: "1" },
  ];
  noticePeriod: any[] = [
    { name: '1 Month', value: 1 },
    { name: '3 Month', value: 3 },
    { name: '6 Month', value: 6 },
    { name: 'One Year', value: 12 }
  ]
  getCurrentcyName(data: any) {
    if (!data) {
      return ''
    }
    let curr: any = this.currencyList?.find((e: any) => e.value == data)
    return curr?.symbol || ''
  }
  getCurrencyDisplayName(currencyValue: any): string {
    if (!currencyValue) return '';
    let curr: any = this.currencyList?.find((e: any) => e.value == currencyValue || e.value == String(currencyValue))
    return curr?.name || '';
  }
  quillConfig = {
    toolbar: {
      container: [
        [ 'bold', 'italic', 'underline', 'strike' ],
        [ 'code-block' ],
        [ { 'header': 1 }, { 'header': 2 } ],
        [ { 'list': 'ordered' }, { 'list': 'bullet' } ],
        [ 'clean' ],
        [ { 'color': [ '#000000', '#e60000', '#ff9900', '#ffff00', '#008a00', '#006699', '#9933ff', '#ffffff', '#facccc', '#ffebcc', '#ffffcc', '#cce8cc', '#cce0f5', '#ebd6ff', '#bbbbbb', '#f06666', '#ffc266', '#ffff66', '#66b966', '#66a3e0', '#c285ff', '#888888', '#a10000', '#b26b00', '#b2b200', '#006100', '#0047b2', '#6b24b2', '#444444', '#5c0000', '#663d00', '#666600', '#003700', '#002966', '#3d1466' ] } ],
      ],
    }
  };
  projectStatus: any[] = [
    { name: 'Completed', value: 'Completed' },
    { name: 'Ongoing', value: 'Ongoing' }
  ]
  RoleType: any[] = [
    { name: 'Team Lead', value: 'Team Lead' },
    { name: 'Senior Developer', value: 'Senior Developer' },
    { name: 'Junior Developer', value: 'Junior Developer' },
    { name: 'Intern', value: 'Intern' },
  ]
  educationalQualificationFormGroup: any
  interviewPreferanceFormGroup: any
  bankDetailsFromGroup: any
  workPermitFromGroup: any
  activity: any[] = [
    { name: 'Singing', value: 'Singing' },
    { name: 'Dancing', value: 'Dancing' },
    { name: 'Reading', value: 'Reading' },
    { name: 'Football', value: 'Football' },
  ]
  permitType: any[] = [
    { name: 'Work Permit', value: 'Work Permit' },
    { name: 'Permanent Residency', value: 'Permanent Residency' },
    { name: 'Temporary Residency', value: 'Temporary Residency' }
  ]
  interviewerFormGroup: any
  professionalDetailsFormGroup: any
  isTelValid = false
  states?: IState[] = [];
  cities?: ICity[] = [];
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
  items = [
    {
      label: 'Add' + this.modalType,
      command: () => {
      },
      disabled: false
    },
    {
      label: 'Update' + this.modalType,
      command: () => {
      },
      disabled: false
    }
  ];
  dataToBeDeleted: any
  deleteModal = false
  message = "You wont't be able to revert this."
  containerName: any
  telephoneNumber: any
  interviewTypes!: IInterviewType[];
  routeData: any
  transactionStatus: any
  paymentId: any;
  isExpiring: {
    isExpiringSoon: boolean,
    daysUntilExpiration: string
  } = {
      isExpiringSoon: false,
      daysUntilExpiration: ''
    };
  selectedCountryName: string = '';
  originalLocationValue: any = null;
  ebotScreeningStatus: 'completed' | 'pending' | 'scheduled' | 'failed' | null = null;
  ebotScreeningMessage: string = '';

  constructor(private toastService: MessageService,
    private userService: UserService, private candidateService: CandidateService,
    private store: Store<IAppState>,
    private confirmationService: ConfirmationService,
    private commonService: CommonService,
    private companyService: CompanyService,
    private spinnerService: LoadingSpinnerService,
    private paymentService: PaymentService,
    private route: ActivatedRoute,
    private router: Router,
    private loadingService: LoadingSpinnerService,
    private jobPostService: PostJobService,
    private interviewerService: InterviewerService,
    private freelancerInterviewService: FreelancerInterviewService
  ) {
  }
  checkExpiringSoon(idExpirationDate: any) {
    const expirationDate: any = new Date(idExpirationDate);
    const today: any = new Date();
    const timeDifference = expirationDate - today;
    const daysUntilExpiration = Math.ceil(timeDifference / (1000 * 60 * 60 * 24));
    const isExpiringSoon = daysUntilExpiration <= 7;
    return {
      isExpiringSoon,
      daysUntilExpiration: daysUntilExpiration > 0 ? `Expires in ${daysUntilExpiration} days` : "Expired"
    };
  }

  loadEbotScreeningStatus(freelancerUserId: number): void {
    if (!freelancerUserId) {
      this.ebotScreeningStatus = null;
      this.ebotScreeningMessage = '';
      return;
    }

    this.freelancerInterviewService.getInterviewsByFreelancerId(freelancerUserId).subscribe(
      (response: any) => {
        // Handle both direct array response and wrapped response
        let interviews = [];
        if (Array.isArray(response)) {
          interviews = response;
        } else if (response?.data && Array.isArray(response.data)) {
          interviews = response.data;
        } else if (response?.success && response?.data && Array.isArray(response.data)) {
          interviews = response.data;
        }

        if (interviews.length === 0) {
          // No interviews found
          this.ebotScreeningStatus = 'pending';
          this.ebotScreeningMessage = 'Ebot screening: Pending';
          return;
        }

        // Filter for bot interviews (interviewType = 1)
        const botInterviews = interviews.filter((interview: any) => 
          interview.interviewType === 1 || interview.interviewType === 'BotInterview'
        );

        if (botInterviews.length === 0) {
          // No bot interview scheduled
          this.ebotScreeningStatus = 'pending';
          this.ebotScreeningMessage = 'Ebot screening: Pending';
          return;
        }

        // Sort by StartTime descending (most recent first) - matching API logic
        botInterviews.sort((a: any, b: any) => {
          const dateA = new Date(a.startTime || a.scheduledDate || 0).getTime();
          const dateB = new Date(b.startTime || b.scheduledDate || 0).getTime();
          return dateB - dateA;
        });

        // Get the latest bot interview (matching API: OrderByDescending StartTime, FirstOrDefault)
        const latestBotInterview = botInterviews[0];
        
        // Handle enum values - convert to string if needed
        // Enum can come as: "Completed", "completed", 3 (number), or "3" (string)
        let status = '';
        if (typeof latestBotInterview.status === 'number') {
          // Handle enum number: 1=Scheduled, 2=InProgress, 3=Completed, 4=Cancelled, 5=Expired, 6=Failed
          const statusMap: { [key: number]: string } = {
            1: 'scheduled',
            2: 'inprogress',
            3: 'completed',
            4: 'cancelled',
            5: 'expired',
            6: 'failed'
          };
          status = statusMap[latestBotInterview.status] || '';
        } else {
          status = (latestBotInterview.status?.toString() || latestBotInterview.status || '').toLowerCase().trim();
        }

        // IMPORTANT: Check for "completed" status FIRST, before checking for tokens
        // This ensures failed interviews are detected even if token exists
        if (status === 'completed') {
          // Check if results exist and have PassedStatus
          const results = latestBotInterview.results || [];
          
          if (Array.isArray(results) && results.length > 0) {
            // Check if ANY result has Failed status (matching API logic)
            const hasFailedResult = results.some((result: any) => {
              const passedStatus = (result.passedStatus?.toString() || result.passedStatus || '').toLowerCase().trim();
              return passedStatus === 'failed';
            });
            
            const hasPassedResult = results.some((result: any) => {
              const passedStatus = (result.passedStatus?.toString() || result.passedStatus || '').toLowerCase().trim();
              return passedStatus === 'passed';
            });

            if (hasFailedResult) {
              this.ebotScreeningStatus = 'failed';
              this.ebotScreeningMessage = 'Ebot screening: Failed';
            } else if (hasPassedResult) {
              this.ebotScreeningStatus = 'completed';
              this.ebotScreeningMessage = 'Ebot screening: Passed';
            } else {
              // Completed but no clear pass/fail status
              this.ebotScreeningStatus = 'completed';
              this.ebotScreeningMessage = 'Ebot screening: Completed';
            }
          } else {
            // Completed but no results in response
            this.ebotScreeningStatus = 'completed';
            this.ebotScreeningMessage = 'Ebot screening: Completed';
          }
          return;
        }

        // Match API logic exactly:
        // 1. If status is "scheduled"
        if (status === 'scheduled') {
          this.ebotScreeningStatus = 'scheduled';
          this.ebotScreeningMessage = 'Ebot screening: Scheduled';
          return;
        }

        // 2. If status is "inprogress"
        if (status === 'inprogress') {
          this.ebotScreeningStatus = 'scheduled';
          this.ebotScreeningMessage = 'Ebot screening: In Progress';
          return;
        }

        // 3. If status is "failed" (direct status)
        if (status === 'failed') {
          this.ebotScreeningStatus = 'failed';
          this.ebotScreeningMessage = 'Ebot screening: Failed';
          return;
        }

        // 4. If status is "cancelled"
        if (status === 'cancelled') {
          this.ebotScreeningStatus = 'pending';
          this.ebotScreeningMessage = 'Ebot screening: Cancelled';
          return;
        }

        // 5. If status is "expired"
        if (status === 'expired') {
          this.ebotScreeningStatus = 'pending';
          this.ebotScreeningMessage = 'Ebot screening: Expired';
          return;
        }

        // Default to pending
        this.ebotScreeningStatus = 'pending';
        this.ebotScreeningMessage = 'Ebot screening: Pending';
      },
      (error: any) => {
        console.error('Error loading ebot screening status:', error);
        this.ebotScreeningStatus = null;
        this.ebotScreeningMessage = '';
      }
    );
  }
  openBasicUpdateModal() {
    this.ngOnInit();
    this.showBasicUpdateData = true;
    this.modalType = 'Basic Details';
    if (!!this.loginData?.user?.mobile) {
      const codenmobile = this.loginData?.user?.mobile?.split("-");
      const mblno = codenmobile[ 1 ];
      const isdcode = (this.loginData?.user?.mobile?.startsWith('+')) ? (codenmobile[ 0 ].slice(1)) : (codenmobile[ 0 ]);
      this.selectedCountry = isdcode;
      this.interviewerFormGroup?.patchValue({ mobile: mblno, phoneISDCode: isdcode });
    }
  }
  ngOnInit(): void {
    this.spinnerService.showLoading();
    this.loginData = this.userService.getLoginData()
    this.route.queryParamMap.subscribe((e: any) => {
      this.transactionStatus = e.params.payment_status;
      this.paymentId = e.params.paymentid;
      const userID = this.loginData?.user?.userID;
      if (userID) {
        this.candidateService.retrieveIDVerificationStatus({ userID }).subscribe({
          next: (res: any) => {
          },
          error: (err: any) => {
            console.error('Failed to retrieve verification status');
          }
        });
      }
      if (this.transactionStatus === 'success') {
        let userDetailObject = { ...this.loginData };
        userDetailObject.isPaymentDoneForIDVerification = true;
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
        this.handleSuccess();
      } else if (this.transactionStatus === 'error') {
        this.handleError();
      }
    })
    this.store.select(selectMasterData)?.subscribe(masterData => {
      this.masterData = masterData
      this.languages = this.masterData.languages
      this.industry = masterData.industries
      this.interviewTypes = masterData.interviewTypes.filter(
        x => x.interviewTypeName.toLowerCase() !== 'bot' && x.interviewTypeName.toLowerCase() !== 'coding test'
      );
      this.formattedCity = [];
      this.masterData?.cities?.forEach((cityData: any) => {
        let stateTemp: any = this.masterData.states.filter((stateData: any) => {
          return stateData.stateID == cityData.stateID
        })
        let counterTemp: any = this.masterData.countries.filter((countryData: any) => {
          return countryData.countryID == stateTemp[ 0 ].countryID
        })
        this.formattedCity.push({
          name: `${cityData.cityName}-${stateTemp[ 0 ].stateName}-${counterTemp[ 0 ].countryName}`,
          id: `${cityData.cityID}-${stateTemp[ 0 ].stateID}-${counterTemp[ 0 ].countryID}`,
          city: cityData.cityName
        })
      })
      const resolvedLocationID = this.getLocationIDFromDetails();
      if (resolvedLocationID && this.interviewerFormGroup && !this.interviewerFormGroup.get('locationID')?.value) {
        this.interviewerFormGroup.patchValue({ locationID: resolvedLocationID });
      }
    });
    this.candidateService.getInterviewerData().subscribe({
      next: (interviewerDetails: any) => {
        this.telephoneNumber = interviewerDetails.data.user.phone
        this.userProfile = interviewerDetails.data.user.profilePhoto
        this.containerName = interviewerDetails.data.user.containerName
        this.isExpiring = this.checkExpiringSoon(interviewerDetails.data?.interviewerIDVerification?.idExpirationDate);
        if (interviewerDetails.data.user.profilePhoto) {
          this.commonService.getFiles(interviewerDetails.data.user.profilePhoto).subscribe({
            next: (res: Blob) => {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                this.userImageUrl = url;
              };
              this.validImage = true;
              img.onerror = () => {
                this.validImage = false;
                URL.revokeObjectURL(url);
              };
            },
            error: (err) => {
              this.validImage = false;
              console.error('Error loading image', err);
            }
          });
        }
        this.pdfUrl = interviewerDetails.data?.user?.resume;
        if (this.pdfUrl) {
          this.resumeFileName = decodeURIComponent(this.pdfUrl.split('/').pop()?.split('?')[ 0 ] || 'resume');
          if (interviewerDetails.data?.userDetails?.resumeSize) {
            this.resumeFileSize = (interviewerDetails.data.userDetails.resumeSize / (1024 * 1024)).toFixed(1) + ' MB';
          }
          const existingLastUpdatedDate = this.lastUpdatedDate;
          if (interviewerDetails.data?.userDetails?.modifiedDate) {
            this.lastUpdatedDate = new Date(interviewerDetails.data.userDetails.modifiedDate);
          } else if (interviewerDetails.data?.user?.modifiedDate) {
            this.lastUpdatedDate = new Date(interviewerDetails.data.user.modifiedDate);
          } else if (!existingLastUpdatedDate) {
            this.lastUpdatedDate = null;
          }
        } else {
          this.lastUpdatedDate = null;
        }
        this.interviewerDetails = interviewerDetails
        // Load ebot screening status
        this.loadEbotScreeningStatus(interviewerDetails.data.user.userID);
        this.user = this.interviewerDetails.data.user;
        this.userDetails = this.interviewerDetails.data.userDetails;
        this.userSkills = this.interviewerDetails.data.userSkills;
        this.updateExperience();
        this.userEmployments = [ ...(this.interviewerDetails.data.userEmployments || []) ]
          .sort((a: any, b: any) => {
            const aRef = a?.endDate ? new Date(a.endDate) : new Date(a?.startDate);
            const bRef = b?.endDate ? new Date(b.endDate) : new Date(b?.startDate);
            return bRef.getTime() - aRef.getTime();
          });
        this.userJobPreferences = this.interviewerDetails.data?.interviewPreferences ? [ this.interviewerDetails.data?.interviewPreferences ] : []
        this.userEducations = this.interviewerDetails.data.userEducations;
        this.userWorkPermits = this.interviewerDetails.data.userWorkPermits;
        this.userBankingDetails = this.interviewerDetails.data.interviewerBankDetails ? [ this.interviewerDetails.data?.interviewerBankDetails ] : [];
        this.userLocationPreferences = this.interviewerDetails.data.userLocationPreferences;
        this.userQualifications = this.interviewerDetails.data.userQualifications;
        this.spinnerService.hideLoading();
        this.initializeDialogueFormGroups();
        this.loadUserCertificates();
        if (this.user?.mobile) {
          this.loginData[ "user" ][ "mobile" ] = this.user?.mobile;
          localStorage.setItem("loginData", JSON.stringify(this.loginData));
        }
        if (!!this.loginData?.user?.mobile) {
          const codenmobile = this.loginData?.user?.mobile?.split("-");
          const mblno = codenmobile[ 1 ];
          const isdcode = (this.loginData?.user?.mobile?.startsWith('+')) ? (codenmobile[ 0 ].slice(1)) : (codenmobile[ 0 ]);
          this.selectedCountry = isdcode;
          this.interviewerFormGroup?.patchValue({ mobile: mblno, phoneISDCode: isdcode });
        }
        this.loadInterviewerRating();
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Could not load profile',
          detail: this.interviewerDetails?.message,
          life: 2500
        });
      }
    });
    this.commonService.getservicechargeforinterview().subscribe({
      next: (res: any) => {
        this.serviceCharge = Math.floor(res.data);
      }, error: (err: Error) => {
      }
    })
  }
  currentSelectedLocation: any
  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data
    this.interviewerFormGroup.get('countryID')?.setValue(this.loginData?.user.countryID)
    this.interviewerFormGroup.get('stateID')?.setValue(null)
    this.interviewerFormGroup.get('cityID')?.setValue(null)
    this.interviewerFormGroup.get('postalCode')?.setValue(null)
    this.spinnerService.showLoading();
    try {
      let result = await lastValueFrom(this.companyService.getPlaceDetailLocal(this.currentSelectedLocation.place_id))
      this.showSuggestionDropdown = false
      this.currentSelectedLocation = result?.result
      this.interviewerFormGroup.get('address')?.setValue(result?.result?.name)
      let temp = result?.result
      let countryListTemp: any = this.masterData?.countries
      let selectedCountry: any
      temp.address_components.forEach((e: any) => {
        if (e?.types?.includes("country")) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase()
          })
          if (selectedCountry.length > 0) {
            this.interviewerFormGroup.get('countryID')?.setValue(selectedCountry[ 0 ]?.countryID)
            this.setStates(selectedCountry[ 0 ]?.countryID)
          }
        }
      })
      let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
        return dat?.countryID == selectedCountry[ 0 ]?.countryID
      })
      let selectedState: any
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("administrative_area_level_1")) {
          selectedState = stateListTemp.filter((daat: any) => {
            return daat.stateName.toLowerCase() == e?.long_name.toLowerCase()
          })
          if (selectedState.length > 0) {
            this.interviewerFormGroup.get('stateID')?.setValue(selectedState[ 0 ].stateID)
            this.setCities(selectedState[ 0 ].stateID)
          }
        }
      })
      let cityList: any = this.masterData?.cities?.filter((dat: any) => {
        return dat?.stateID == selectedState[ 0 ]?.stateID
      })
      let selectedCity: any
      for (const e of temp.address_components) {
        if (e?.types && (e?.types?.includes("administrative_area_level_2") || e?.types?.includes("administrative_area_level_3") || e?.types?.includes("locality"))) {
          selectedCity = cityList.filter((data: any) => {
            return data.cityName.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCity.length > 0) {
            this.interviewerFormGroup.get('cityID')?.setValue(selectedCity[ 0 ].cityID);
            break;
          }
        }
      }
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("postal_code")) {
          this.interviewerFormGroup.get('postalCode')?.setValue(e?.long_name)
        }
      })
    } catch { }
    finally {
      this.spinnerService.hideLoading()
    }
  }
  async serachLocations(data: any) {
    if (!data) return
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    this.showSuggestionDropdown = true
    this.locationSuggestionList = result.predictions
  }
  obs: Subscription = new Subscription
  locationSuggestionList: any = []
  showSuggestionDropdown = false
  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false
    }, 200)
  }
  getLocationIDFromDetails(): string | null {
    if (this.userDetails?.cityID && this.userDetails?.stateID && this.userDetails?.countryID) {
      return `${this.userDetails.cityID}-${this.userDetails.stateID}-${this.userDetails.countryID}`;
    }
    if (this.formattedCity.length > 0 && this.userDetails?.cityID) {
      const cityId = Number(this.userDetails.cityID);
      if (!Number.isNaN(cityId)) {
        const location = this.formattedCity.find(
          (loc: any) => typeof loc?.id === 'string' && loc.id.startsWith(`${cityId}-`)
        );
        return location ? location.id : null;
      }
    }
    return null;
  }
  onLocationFocus(event: Event): void {
    this.originalLocationValue = this.interviewerFormGroup.get('locationID')?.value;
  }
  onLocationBlur(event: Event): void {
    const currentValue = this.interviewerFormGroup.get('locationID')?.value;
    if (!currentValue && this.originalLocationValue) {
      this.interviewerFormGroup.get('locationID')?.setValue(this.originalLocationValue);
    }
  }
  onLocationChange(selectedOption: any): void {
    const locationID = selectedOption?.id || selectedOption;
    if (locationID && typeof locationID === 'string' && locationID.includes('-')) {
      const locationParts = locationID.split('-');
      if (locationParts.length === 3) {
        const cityID = parseInt(locationParts[ 0 ]);
        const stateID = parseInt(locationParts[ 1 ]);
        const countryID = parseInt(locationParts[ 2 ]);
        this.interviewerFormGroup.patchValue({
          cityID: cityID,
          stateID: stateID,
          countryID: countryID
        });
        this.setStates(countryID);
        this.setCities(stateID);
      }
    } else if (locationID && typeof locationID === 'number') {
      const location = this.formattedCity.find(loc => loc.id === locationID);
      if (location && location.id && typeof location.id === 'string' && location.id.includes('-')) {
        const locationParts = location.id.split('-');
        if (locationParts.length === 3) {
          const cityID = parseInt(locationParts[ 0 ]);
          const stateID = parseInt(locationParts[ 1 ]);
          const countryID = parseInt(locationParts[ 2 ]);
          this.interviewerFormGroup.patchValue({
            cityID: cityID,
            stateID: stateID,
            countryID: countryID
          });
          this.setStates(countryID);
          this.setCities(stateID);
        }
      }
    }
  }
  isMobileValid = true;
  isFormValid(): boolean {
    const firstNameValid = this.interviewerFormGroup?.get('firstName')?.valid;
    const lastNameValid = this.interviewerFormGroup?.get('lastName')?.valid;
    const emailValid = this.interviewerFormGroup?.get('email')?.value;
    const mobileValid = this.isMobileValid;
    const experienceValid = this.interviewerFormGroup?.get('overallExperience')?.valid;
    const locationValid = this.interviewerFormGroup?.get('locationID')?.valid;
    return !!(firstNameValid && lastNameValid && emailValid && mobileValid && experienceValid && locationValid);
  }
  updateMobileValue(e: any) {
    if (!e.validNumber) {
      this.isVerified = '';
    }
    this.selectedCountryName = e?.countryName ? e.countryName : this.masterData?.countries?.find((c: any) => c.countryID === this.interviewerFormGroup?.get('countryID')?.value)?.countryName ?? '';
    const checkPrevSetMobile = this.interviewerFormGroup?.get('mobile')?.value;
    this.interviewerFormGroup?.get('mobile')?.setValue(e.number);
    this.interviewerFormGroup?.get('mobileISDCode')?.setValue(e?.countryCode?.slice(1));
    this.selectedCountry = e.countryCode.slice(1);
    const digitsMobile = (e.number ?? '').replace(/\D/g, '');
    this.isMobileValid = e.countryCode === '+971'
      ? (digitsMobile.length === 9 || (digitsMobile.length === 10 && digitsMobile.startsWith('0')))
      : digitsMobile.length === 10;
    if (e.countryCode == '+91') {
      this.isVerified = ''
      this.isCanada = false;
    } else if (this.selectedCountryName !== "United States") {
      this.isCanada = true;
    } else {
      this.isCanada = false;
    }
  }
  updateValue(e: any) {
    this.selectedCountryName = e?.countryName ?? '';
    if (!e.validNumber)
      this.isVerified = '';
    this.interviewerFormGroup?.get('mobile')?.setValue(e.number);
    this.interviewerFormGroup?.get('phoneISDCode')
      ?.setValue(e?.countryCode?.substring(1));
    this.selectedCountry = e?.countryCode?.substring(1);
    this.number = e.countryCode + '-' + e.number;
    const digits = (e.number ?? '').replace(/\D/g, '');
    this.isPhoneValid = e.countryCode === '+971'
      ? (digits.length === 9 || (digits.length === 10 && digits.startsWith('0')))
      : digits.length === 10;
  }
  @HostListener('window:resize', [ '$event' ])
  onResize(event: any) {
    this.isScreenSizeGreaterThan500 = event.target.innerWidth > 500;
  }
  isImageValid(imageUrl: string): Promise<boolean> {
    return new Promise<boolean>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve(true);
      };
      img.onerror = () => {
        resolve(false);
      };
      img.src = imageUrl;
    });
  }
  editBasicDetailsModal() {
    this.showBasicDetailsModal = true;
  }
  cancelModalEdit() {
    this.showBasicUpdateData = false
    if (!!this.loginData?.user?.mobile) {
      const codenmobile = this.loginData?.user?.mobile?.split("-");
      const mblno = codenmobile[ 1 ];
      const isdcode = (this.loginData?.user?.mobile?.startsWith('+')) ? (codenmobile[ 0 ].slice(1)) : (codenmobile[ 0 ]);
      this.selectedCountry = isdcode;
      this.interviewerFormGroup?.patchValue({ mobile: mblno, phoneISDCode: isdcode });
    }
  }
  shouldBasicDetailsDisable(): boolean {
    return false
  }
  resetBasicDetailsForm() {
    this.showBasicDetailsModal = false;
    this.basicDetailsForm.reset()
  }
  fetchState(): Promise<IState[]> {
    return new Promise((resolve, reject) => {
      if (!this.masterData?.states || !this.interviewerFormGroup.value?.countryID) {
        reject("Invalid data or country ID");
      } else {
        const filteredStates = this.masterData.states
          .filter(s => s.countryID === this.interviewerFormGroup.value.countryID)
          .sort((a, b) => a.stateName.localeCompare(b.stateName));
        resolve(filteredStates);
      }
    });
  }
  onDOBChange() {
    if (!this.commonService.isEighteenOrOlder(this.professionalDetailsFormGroup.get('dateOfBirth').value)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Age should be atleast 18 years.',
        life: 3000
      });
      this.professionalDetailsFormGroup.get('dateOfBirth')?.setValue(null);
    }
  }
  async initializeDialogueFormGroups() {
    let mobileisd = this.user.mobile.split("-")[ 0 ];
    this.interviewerFormGroup = new FormGroup({
      userID: new FormControl(this.userDetails?.userID ? this.userDetails?.userID : this.loginData?.user.userID),
      phone: new FormControl(this.userDetails?.phone ? this.userDetails?.phone : ''),
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : 0),
      detailID: new FormControl(this.userDetails?.detailID ? this.userDetails?.detailID : 0),
      firstName: new FormControl(this.user?.firstName ? this.user.firstName : '', { nonNullable: true, validators: [ Validators.required ] }),
      lastName: new FormControl(this.user?.lastname ? this.user.lastname : '', { nonNullable: true, validators: [ Validators.required ] }),
      address: new FormControl(this.userDetails?.address ? this.userDetails?.address : ''),
      cityID: new FormControl(this.userDetails?.cityID ? this.userDetails?.cityID : ''),
      stateID: new FormControl(this.userDetails?.stateID ? this.userDetails?.stateID : ''),
      postalCode: new FormControl(this.userDetails?.postalCode ? this.userDetails?.postalCode : ''),
      email: new FormControl(this.userDetails?.email ? this.userDetails?.email : this.loginData?.user?.email),
      countryID: new FormControl(this.userDetails?.countryID ? this.userDetails?.countryID : this.loginData?.user.countryID),
      locationID: new FormControl(this.getLocationIDFromDetails(), { nonNullable: true, validators: [ Validators.required ] }),
      overallExperience: new FormControl(this.userDetails?.overallExperience ? this.userDetails?.overallExperience : '', { nonNullable: true, validators: [ Validators.required ] }),
      mobile: new FormControl(this.user?.mobile ? this.user.mobile.startsWith('+') ? this.user.mobile.split('-')[ 1 ] : this.user.mobile : ''),
      phoneISDCode: new FormControl(mobileisd),
      mobileISDCode: new FormControl(this.userDetails?.mobileISDCode ? this.userDetails?.mobileISDCode : ''),
    })
    this.setStates(this.interviewerFormGroup.value.countryID)
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === this.interviewerFormGroup.value.stateID)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
    mobileisd = this.user.mobile.split("-")[ 0 ];
    this.interviewerFormGroup.patchValue({ phoneISDCode: mobileisd })
    this.interviewerFormGroup.patchValue({ phoneISDCode: mobileisd })
    this.obs = this.interviewerFormGroup?.controls[ 'address' ]?.valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false
          return
        }
        let temp = data
        this.serachLocations(temp)
      });
    this.professionalDetailsFormGroup = new FormGroup({
      gender: new FormControl(this.userDetails?.gender ? this.userDetails?.gender : '', { nonNullable: true, validators: [ Validators.required ] }),
      dateOfBirth: new FormControl(this.userDetails?.dateOfBirth ? new Date(this.userDetails?.dateOfBirth) : '', { nonNullable: true, validators: [ Validators.required ] }),
      language: new FormControl(this.userDetails?.language ? this.userDetails?.language.split(',') : [], { nonNullable: true, validators: [ Validators.required ] }),
    })
    this.keySkillsFormGroup = new FormGroup({
      keySkillData: new FormArray([ this.createKeySkillFormArray() ])
    })
    this.experienceFormGroup = new FormGroup({
      experienceData: new FormArray([ this.createxperienceFormArray() ])
    })
    this.educationalQualificationFormGroup = new FormGroup({
      educationalArrayData: new FormArray([ this.createEducationalQualificationArray() ])
    })
    this.workPermitFromGroup = new FormGroup({
      workPermitData: new FormArray([ this.createWorkPermitArray() ])
    })
    this.interviewPreferanceFormGroup = new FormGroup({
      interviewPreferanceData: new FormArray([])
    })
    this.bankDetailsFromGroup = new FormGroup({
      bankDetailsData: new FormArray([])
    })
  }
  updateTelValue(e: any) {
    this.interviewerFormGroup?.get('phone')?.setValue(e.number)
    this.interviewerFormGroup?.get('phoneISDCode')?.setValue(e.countryCode?.substring(1))
    this.isTelValid = e.validNumber
  }
  setStates(countryId: any): void {
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[ 0 ]?.stateID);
  }
  onCountryChange(): void {
    const controls = this.interviewerFormGroup.controls;
    controls.postalCode.setValue('');
    controls.postalCode.markAsPristine();
    controls.postalCode.markAsUntouched();
    controls.postalCode.updateValueAndValidity();
    const countryId = controls[ 'countryID' ]?.value;
    if (countryId != null) {
      this.updateInterviewerPostalCodeValidators(countryId);
    }
  }
  updateInterviewerPostalCodeValidators(countryId: number): void {
    const postalControl = this.interviewerFormGroup.controls.postalCode;
    postalControl.clearValidators();
    if (countryId === 39) {
      postalControl.setValidators([
        Validators.required,
        Validators.pattern(/^[A-Za-z0-9\s\-]{5,10}$/)
      ]);
    } else {
      postalControl.setValidators([
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(10),
        Validators.pattern(/^\d+$/)
      ]);
    }
    postalControl.updateValueAndValidity();
  }
  onPostalCodeKeyPress(event: KeyboardEvent): void {
    const countryId = this.interviewerFormGroup.controls[ 'countryID' ]?.value;
    if (countryId !== 39) {
      const isDigit = /^[0-9]$/.test(event.key);
      if (!isDigit) {
        event.preventDefault();
      }
    }
  }
  setCities(stateId: any): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }
  toggleFresher(e: any) {
    this.interviewerFormGroup.get('overallExperience')?.setValue(0)
  }
  get keySkillsFormArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray
  }
  createKeySkillFormArray(data?: any) {
    return new FormGroup({
      skillID: new FormControl(data?.skillID ? data?.skillID : '', { nonNullable: true, validators: [ Validators.required ] }),
      skillName: new FormControl(data?.skillName || ''),
      userSkillID: new FormControl(data?.userSkillID ? data?.userSkillID : 0),
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID),
      yearsOfExperience: new FormControl(data?.yearsOfExperience ? data?.yearsOfExperience : 0, { nonNullable: true, validators: [ Validators.required ] }),
      monthsOfExperience: new FormControl(data?.monthsOfExperience ? data?.monthsOfExperience : 0),
      isPrimary: new FormControl(data?.isPrimary ? data?.isPrimary : true),
    })
  }
  addKeySkill(data?: any) {
    this.keySkillsFormArray.push(this.createKeySkillFormArray(data))
  }
  removekeySkillData(index: any) {
    this.keySkillsFormArray.removeAt(index)
  }
  onSkillChange(event: any, index: number): void {
    if (event && event.skillID) {
      const skillIDControl = this.keySkillsFormArray.at(index)?.get('skillID');
      const skillNameControl = this.keySkillsFormArray.at(index)?.get('skillName');
      if (skillIDControl) {
        skillIDControl.setValue(event.skillID, { emitEvent: false });
      }
      if (skillNameControl) {
        skillNameControl.setValue(event.skillName || '', { emitEvent: false });
      }
    } else if (event) {
      const skillIDControl = this.keySkillsFormArray.at(index)?.get('skillID');
      if (skillIDControl) {
        skillIDControl.setValue(event, { emitEvent: false });
      }
    }
  }
  get experienceFormArray() {
    return this.experienceFormGroup.get('experienceData') as FormArray
  }
  createxperienceFormArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID, { nonNullable: true, validators: [ Validators.required ] }),
      userEmploymentID: new FormControl(data?.userEmploymentID ? data?.userEmploymentID : 0),
      companyName: new FormControl(data?.companyName ? data?.companyName : '', { nonNullable: true, validators: [ Validators.required ] }),
      industryID: new FormControl(data?.industryID ? data?.industryID : '', { nonNullable: true, validators: [ Validators.required ] }),
      jobDescription: new FormControl(data?.jobDescription ? data?.jobDescription : ''),
      cityID: new FormControl(data?.cityID ? data?.cityID : ''),
      startDateMonth: new FormControl(data?.startDateMonth ? data?.startDateMonth : '', { nonNullable: true, validators: [] }),
      startDateYear: new FormControl(data?.startDateYear ? data?.startDateYear : '', { nonNullable: true, validators: [] }),
      endDateMonth: new FormControl(data?.endDateMonth ? data?.endDateMonth : '', { nonNullable: true, validators: [] }),
      endDateYear: new FormControl(data?.endDateYear ? data?.endDateYear : '', { nonNullable: true, validators: [] }),
      endDate: new FormControl(
        data?.endDate && data?.endDate != '0001-01-01T00:00:00' ? new Date(data?.endDate) : '',
        { nonNullable: true, validators: [ Validators.required ] }
      ),
      jobTitle: new FormControl(data?.jobTitle ? data?.jobTitle : '', { nonNullable: true, validators: [ Validators.required ] }),
      employmentType: new FormControl(data?.employmentType ? data?.employmentType : ''),
      startDate: new FormControl(data?.startDate ? new Date(data?.startDate) : '', { nonNullable: true, validators: [ Validators.required ] }),
      isWorkingCurrently: new FormControl(this.normalizeBoolean(
        data?.isWorkingCurrently !== undefined ? data?.isWorkingCurrently : false
      )),
      noticePeriod: new FormControl(data?.noticePeriod ? data?.noticePeriod : ''),
      media: new FormControl(''),
    })
  }
  private normalizeBoolean(value: any): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value === 1;
    if (typeof value === 'string') return value.toLowerCase() === 'true' || value === '1';
    return !!value;
  }
  addexperience(data?: any) {
    this.experienceFormArray.push(this.createxperienceFormArray(data))
    const idx = this.experienceFormArray.value.length - 1;
    const isWorking = this.experienceFormArray.controls[ idx ].get('isWorkingCurrently')?.value;
    if (isWorking) {
      this.experienceFormArray.controls[ idx ].get('endDate')?.disable();
      this.experienceFormArray.controls[ idx ].get('endDate')?.setValue(null);
    } else {
      this.experienceFormArray.controls[ idx ].get('endDate')?.enable();
    }
  }
  experienceWorkingToggled(event: any, index: any) {
    if (event.checked) {
      this.experienceFormArray.controls[ index ].get('endDate')?.disable()
      this.experienceFormArray.controls[ index ].get('endDate')?.setValue(null, { emitEvent: false })
    } else {
      this.experienceFormArray.controls[ index ].get('endDate')?.enable()
    }
  }
  removexperienceData(index: any) {
    this.experienceFormArray.removeAt(index)
  }
  employmentDateChanged(index: any) {
    const endDateVal = this.experienceFormArray.controls[ index ].get('endDate')?.value;
    if (endDateVal) {
      const computedWorking = this.compareDate(endDateVal);
      this.experienceFormArray.controls[ index ].get('isWorkingCurrently')?.setValue(computedWorking)
    }
  }
  getEmploymentLocationId(index: number): string | null {
    const cityId = this.experienceFormArray.controls[ index ].get('cityID')?.value;
    if (!cityId || !this.formattedCity || this.formattedCity.length === 0) {
      return null;
    }
    const found = this.formattedCity.find((loc: any) => typeof loc?.id === 'string' && loc.id.startsWith(`${cityId}-`));
    return found ? found.id : null;
  }
  onEmploymentLocationChange(locationId: string, index: number) {
    if (!locationId) {
      this.experienceFormArray.controls[ index ].get('cityID')?.setValue(null);
      return;
    }
    const parts = locationId.split('-');
    if (parts.length >= 1) {
      const cityID = parseInt(parts[ 0 ], 10);
      if (!Number.isNaN(cityID)) {
        this.experienceFormArray.controls[ index ].get('cityID')?.setValue(cityID);
      }
    }
  }
  compareDate(date: any) {
    if (date) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const compareDate = new Date(date);
      const isGreaterOrEqual = compareDate >= today;
      return isGreaterOrEqual
    }
    else {
      return false
    }
  }
  get ProjectArray() {
    return this.ProjectFormGroup.get('projectData') as FormArray
  }
  getProjectsFormArray(index: number): FormArray {
    return this.experienceFormArray
      .at(index)
      .get('userProjects') as FormArray;
  }
  createProjectArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID, { nonNullable: true, validators: [ Validators.required ] }),
      userProjectID: new FormControl(data?.userProjectID ? data?.userProjectID : 0),
      userEmploymentID: new FormControl(data?.userEmploymentID ? data?.userEmploymentID : 0),
      projectTitle: new FormControl(data?.projectTitle ? data?.projectTitle : '', { nonNullable: true, validators: [ Validators.required ] }),
      status: new FormControl(data?.status ? data?.status : '', { nonNullable: true, validators: [ Validators.required ] }),
      role: new FormControl(data?.role ? data?.role : '', { nonNullable: true, validators: [ Validators.required ] }),
      teamSize: new FormControl(data?.teamSize ? data?.teamSize : ''),
      duration: new FormControl(data?.duration ? data?.duration : ''),
      skills: new FormControl(data?.skills ? data?.skills.split(',') : '', { nonNullable: true, validators: [ Validators.required ] }),
      description: new FormControl(data?.description ? data?.description : ''),
    })
  }
  addProject(index: any, data?: any) {
    this.getProjectsFormArray(index).push(this.createProjectArray(data));
  }
  removProjectData(index: any, nestedIndex: any) {
    this.getProjectsFormArray(index).removeAt(nestedIndex)
  }
  get EducationalQualificationArray() {
    return this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray
  }
  createEducationalQualificationArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID),
      userEducationID: new FormControl(data?.userEducationID ? data?.userEducationID : 0),
      school: new FormControl(data?.school ? data?.school : '', { nonNullable: true, validators: [ Validators.required ] }),
      degreeID: new FormControl(data?.degreeID ? data?.degreeID : '', { validators: [ Validators.required ] }),
      fieldofStudy: new FormControl(data?.fieldofStudy ? data?.fieldofStudy : ''),
      startDateMonth: new FormControl(data?.startDateMonth ? data?.startDateMonth : '', { nonNullable: true, validators: [] }),
      startDateYear: new FormControl(data?.startDateYear ? data?.startDateYear : '', { nonNullable: true, validators: [] }),
      endDateMonth: new FormControl(data?.endDateMonth ? data?.endDateMonth : '', { nonNullable: true, validators: [] }),
      endDateYear: new FormControl(data?.endDateYear ? data?.endDateYear : '', { nonNullable: true, validators: [] }),
      startDate: new FormControl(data?.startDate ? new Date(data?.startDate) : '', { nonNullable: true, validators: [ Validators.required ] }),
      endDate: new FormControl(data?.endDate && data?.endDate != '0001-01-01T00:00:00' ? new Date(data?.endDate) : '', { nonNullable: true, validators: [ Validators.required ] }),
      grade: new FormControl(data?.grade ? data?.grade : ''),
      gradingsystemID: new FormControl(data?.gradingsystemID ? data?.gradingsystemID : 1),
      activities: new FormControl(data?.activities ? data?.activities.split(',') : ''),
      description: new FormControl(data?.description ? data?.description : ''),
    })
  }
  addEducationalQualification(data?: any) {
    this.EducationalQualificationArray.push(this.createEducationalQualificationArray(data))
  }
  removEducationalQualificationData(index: any) {
    this.EducationalQualificationArray.removeAt(index)
  }
  private getEducationKey(edu: any): string | null {
    const school = (edu?.school || '').trim().toLowerCase();
    const degreeID = edu?.degreeID;
    const startDate = edu?.startDate;
    if (!school || degreeID == null || degreeID === '' || !startDate) return null;
    const startYear = startDate instanceof Date ? startDate.getFullYear() : new Date(startDate)?.getFullYear();
    return startYear ? `${school}|${degreeID}|${startYear}` : null;
  }
  private hasDuplicateEducationEntries(entries: any[]): boolean {
    const seen = new Set<string>();
    for (const edu of entries) {
      const key = this.getEducationKey(edu);
      if (!key) continue;
      if (seen.has(key)) return true;
      seen.add(key);
    }
    return false;
  }
  private wouldDuplicateExistingEducation(formEntries: any[]): boolean {
    const existingKeys = new Set((this.userEducations || []).map((e: any) => this.getEducationKey(e)).filter(Boolean));
    for (const edu of formEntries) {
      const key = this.getEducationKey(edu);
      if (key && existingKeys.has(key)) return true;
    }
    return false;
  }
  get WorkPermitArray() {
    return this.workPermitFromGroup.get('workPermitData') as FormArray
  }
  createWorkPermitArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID),
      userWorkPermitID: new FormControl(data?.userWorkPermitID ? data?.userWorkPermitID : 0),
      workPermitType: new FormControl(data?.workPermitType ? data?.workPermitType : '', { nonNullable: true, validators: [ Validators.required ] }),
      countryID: new FormControl(data?.countryID ? data?.countryID : '', { nonNullable: true, validators: [ Validators.required ] }),
      expiryDate: new FormControl(data?.expiryDate ? new Date(data?.expiryDate) : '', { nonNullable: true, validators: [ Validators.required ] }),
      description: new FormControl(data?.description ? data?.description : ''),
    })
  }
  addWorkPermit(data?: any) {
    this.WorkPermitArray.push(this.createWorkPermitArray(data))
  }
  removWorkPermitData(index: any) {
    this.WorkPermitArray.removeAt(index)
  }
  get interviewPreferanceArray() {
    return this.interviewPreferanceFormGroup.get('interviewPreferanceData') as FormArray
  }
  createinterviewPreferanceArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData.userDetail.userProfileID, { nonNullable: true, validators: [ Validators.required ] }),
      interviewPreferenceID: new FormControl(data?.interviewPreferenceID ? data?.interviewPreferenceID : 0),
      hourlyRate: new FormControl(data?.hourlyRate ? data?.hourlyRate : '', { nonNullable: true, validators: [ Validators.required ] }),
      currency: new FormControl(data?.currency ? data?.currency : '', { nonNullable: true, validators: [ Validators.required ] }),
      interviewPreferenceType: new FormControl(data?.interviewPreferenceType ? data?.interviewPreferenceType : ''),
      openToWork: new FormControl(data?.openToWork ? data?.openToWork : true),
    })
  }
  addInterviewPreference(data?: any) {
    this.interviewPreferanceArray.push(this.createinterviewPreferanceArray(data))
  }
  removeInterviewPreferenceData(index: any) {
    this.interviewPreferanceArray.removeAt(index)
  }
  get bankDetailsArray() {
    return this.bankDetailsFromGroup.get('bankDetailsData') as FormArray
  }
  createbankDetailsArray(data?: any) {
    return new FormGroup({
      userID: new FormControl(this.loginData.userID),
      createdBy: new FormControl(this.loginData.userDetail.createdBy),
      interviewerBankDetailID: new FormControl(data ? data?.interviewerBankDetailID : 0),
      otherInformation: new FormControl(data ? data?.otherInformation : ''),
      accountHolderName: new FormControl(data ? data?.accountHolderName : '', { nonNullable: true, validators: [ Validators.required, Validators.minLength(9), Validators.maxLength(34) ] }),
      accountNumber: new FormControl(data ? data?.accountNumber : '', { nonNullable: true, validators: [ Validators.required ] }),
      bankName: new FormControl(data ? data?.bankName : '', { nonNullable: true, validators: [ Validators.required ] }),
      bankAddress: new FormControl(data ? data?.bankAddress : '', { nonNullable: true, validators: [ Validators.required ] }),
      branch: new FormControl(data ? data?.branch : '', { nonNullable: true, validators: [ Validators.required ] }),
      ifscCode: new FormControl(data ? data?.ifscCode : '', { nonNullable: true, validators: [ Validators.required, Validators.minLength(9) ] }),
    })
  }
  addBankDetails(data?: any) {
    this.bankDetailsArray.push(this.createbankDetailsArray(data))
  }
  removbankDetailsData(index: any) {
    this.bankDetailsArray.removeAt(index)
  }
  verifyExperience(e: any, formGrading?: any, index?: any) {
    if (e.target.value.endsWith('.0')) {
      this.EducationalQualificationArray.controls[ index ].get('grade')?.setValue(e.target.value.split('.')[ 0 ])
    }
    else if (e.target.value.split('.')[ 1 ]?.endsWith('0')) {
      this.EducationalQualificationArray.controls[ index ].get('grade')?.setValue(Number(e.target.value).toFixed(1))
    }
  }
  setValue(e: any, formControl: AbstractControl, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber)
    }, 100)
  }
  saveData(type: any) {
    this.spinnerService.showLoading();
    if (type == 'skills') {
      let updateObject: any = []
      let createObject: any = []
      this.keySkillsFormGroup.value.keySkillData.forEach((data: any) => {
        if (data.userSkillID == 0) {
          createObject.push(data)
        }
        else {
          updateObject.push(data)
        }
      })
      const transformSkills = (skills: any) => {
        return skills.map((skill: any) => ({
          skillID: skill.skillID,
          userSkillID: skill.userSkillID,
          userProfileID: skill.userProfileID,
          yearsOfExperience: (skill.yearsOfExperience * 12) + (typeof skill.monthsOfExperience === 'number' ? skill.monthsOfExperience : 0),
          isPrimary: skill.isPrimary
        }));
      };
      this.keySkillsFormGroup.value.keySkillData = transformSkills(this.keySkillsFormGroup.value.keySkillData)
      if (this.modalFunctionality == 'add') {
        this.candidateService.postInterviewerSkills(this.keySkillsFormGroup.value.keySkillData).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Skills added',
              detail: 'Skills added successfully.',
              life: 2500
            });
            this.showModal = false;
            this.ngOnInit();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding skills',
              detail: error.error.message,
              life: 2500
            });
            this.deleteModal = false;
            this.ngOnInit();
          }
        })
      }
      else {
        this.candidateService.putInterviewerSkills(this.keySkillsFormGroup.value.keySkillData).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Skills update',
              detail: data.message,
              life: 2500
            });
            this.ngOnInit();
            this.showModal = false;
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating skills',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
    }
    if (type == 'Employment') {
      let formObject: any = [ ...this.experienceFormGroup.value.experienceData ]
      formObject = formObject.map((row: any) => {
        const value = row?.cityID;
        if (typeof value === 'string') {
          const parts = value.split('-');
          const cityOnly = parseInt(parts[ 0 ], 10);
          return { ...row, cityID: Number.isNaN(cityOnly) ? null : cityOnly };
        }
        return row;
      })
      formObject = formObject.filter((data: any) => {
        if (this.modalFunctionality == 'add') {
          return data.companyName && data.companyName.trim() !== '' &&
            data.jobTitle && data.jobTitle.trim() !== '' &&
            data.startDate;
        }
        return true;
      });
      if (formObject.length === 0) {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please fill in all required fields (Company Name, Job Title, Start Date) before submitting.',
          life: 3000
        });
        return;
      }
      let updateObject: any = []
      let createObject: any = []
      formObject.forEach((data: any) => {
        if (data.userEmploymentID == 0) {
          createObject.push(data)
        }
        else {
          updateObject.push(data)
        }
      })
      if (this.modalFunctionality == 'add') {
        if (createObject.length === 0) {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Validation Error',
            detail: 'No valid employment data to add. Please check your entries.',
            life: 3000
          });
          return;
        }
        this.candidateService.postInterviewerEmployment(createObject).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Employment added',
              detail: 'Employment added successfully.',
              life: 2500
            });
            this.showModal = false
            this.ngOnInit();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            const errorMessage = error.error?.message || error.message || 'Failed to add employment. Please try again.';
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding employment',
              detail: errorMessage,
              life: 3000
            });
          }
        })
      }
      else {
        this.candidateService.putInterviewerEmployment(updateObject).subscribe({
          next: (data: any) => {
            if (createObject.length > 0) {
              this.candidateService.postInterviewerEmployment(createObject).subscribe({
                next: (data: any) => {
                  this.spinnerService.hideLoading();
                  this.toastService.add({
                    severity: 'success',
                    summary: 'Employment added',
                    detail: data.message,
                    life: 2500
                  });
                  this.showModal = false
                  this.ngOnInit();
                },
                error: (error: any) => {
                  this.spinnerService.hideLoading();
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error adding employment',
                    detail: error.error.message,
                    life: 2500
                  });
                }
              })
            } else {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Employment update',
                detail: data.message,
                life: 2500
              });
              this.showModal = false
              this.ngOnInit();
            }
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating employment',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
    }
    if (type == 'Education Qualification') {
      let formObject: any = [ ...this.educationalQualificationFormGroup.value.educationalArrayData ]
      formObject = formObject.filter((data: any) => {
        if (this.modalFunctionality == 'add') {
          return data.school && data.school.trim() !== '' &&
            data.degreeID &&
            data.startDate &&
            data.endDate;
        }
        return true;
      });
      if (formObject.length === 0) {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please fill in all required fields (School, Degree, Start Date, End Date) before submitting.',
          life: 3000
        });
        return;
      }
      if (this.hasDuplicateEducationEntries(formObject)) {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'warn',
          summary: 'Duplicate Education',
          detail: 'You have duplicate education entries (same institute, degree and year). Please remove duplicates before saving.',
          life: 4000
        });
        return;
      }
      if (this.modalFunctionality === 'add' && this.wouldDuplicateExistingEducation(formObject)) {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'warn',
          summary: 'Duplicate Education',
          detail: 'This education entry already exists in your profile (same institute, degree and year).',
          life: 4000
        });
        return;
      }
      let updateObject: any = []
      let createObject: any = []
      formObject.forEach((data: any) => {
        if (data.userEducationID == 0) {
          createObject.push(data)
        }
        else {
          updateObject.push(data)
        }
      })
      if (this.modalFunctionality == 'add') {
        if (createObject.length === 0) {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Validation Error',
            detail: 'No valid education data to add. Please check your entries.',
            life: 3000
          });
          return;
        }
        this.candidateService.postInterviewerEducations(createObject).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Education added',
              detail: 'Education added successfully.',
              life: 2500
            });
            this.showModal = false
            this.ngOnInit();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            const errorMessage = error.error?.message || error.message || 'Failed to add education. Please try again.';
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding education',
              detail: errorMessage,
              life: 3000
            });
          }
        })
      }
      else {
        this.candidateService.putCandidateEducations(updateObject).subscribe({
          next: (data: any) => {
            if (createObject.length > 0) {
              this.candidateService.postInterviewerEducations(createObject).subscribe({
                next: (data: any) => {
                  this.spinnerService.hideLoading();
                  this.toastService.add({
                    severity: 'success',
                    summary: 'Education added',
                    detail: data.message,
                    life: 2500
                  });
                  this.showModal = false
                  this.ngOnInit();
                },
                error: (error: any) => {
                  this.spinnerService.hideLoading();
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error adding education',
                    detail: error.error.message,
                    life: 2500
                  });
                }
              })
            } else {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Education update',
                detail: data.message,
                life: 2500
              });
              this.showModal = false
              this.ngOnInit();
            }
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating education',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
    }
    if (type == 'Interview Preferance') {
      let updateObject: any = []
      let createObject: any = []
      this.interviewPreferanceFormGroup.value.interviewPreferanceData.forEach((data: any) => {
        if (data.userJobPreferenceID == 0) {
          createObject.push(data)
        }
        else {
          updateObject.push(data)
        }
      })
      if (this.modalFunctionality == 'add') {
        this.candidateService.postInterviewerjobpreference(this.interviewPreferanceFormGroup.value.interviewPreferanceData[ 0 ]).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Interview Preferance',
              detail: 'Interview preferance added successfully.',
              life: 2500
            });
            this.ngOnInit();
            this.showModal = false
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding Interview Preferance',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
      else {
        this.candidateService.putInterviewerjobpreference(updateObject[ 0 ]).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Interview Preferance',
              detail: 'Interview preferance updated successfully.',
              life: 2500
            });
            this.ngOnInit();
            this.showModal = false
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating Interview Preferance',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
    }
    if (type == 'Bank Details') {
      let updateObject: any = []
      let createObject: any = []
      this.bankDetailsFromGroup.value.bankDetailsData.forEach((data: any) => {
        if (data.interviewerBankDetailID == 0) {
          createObject.push(data)
        }
        else {
          updateObject.push(data)
        }
      })
      if (this.modalFunctionality == 'add') {
        this.candidateService.postInterviewerBankingDetails(this.bankDetailsFromGroup.value.bankDetailsData[ 0 ]).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Bank Details added',
              detail: data.message,
              life: 2500
            });
            window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding Bank Details',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
      else {
        this.candidateService.putInterviewerBankingDetails(updateObject[ 0 ]).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Bank Details update',
              detail: data.message,
              life: 2500
            });
            window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating Bank Details',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
    }
  }
  deleteCanddiateData() {
    this.spinnerService.showLoading();
    if (this.modalType == 'skills') {
      this.candidateService.deleteInterviewerSkills(this.dataToBeDeleted.userSkillID, this.interviewerDetails?.data?.userProfileID).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Delete skills',
            detail: data.message,
            life: 2500
          });
          this.deleteModal = false;
          this.ngOnInit();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting skills',
            detail: error.error.message,
            life: 2500
          });
          this.deleteModal = false;
        }
      })
    }
    if (this.modalType == 'Employment') {
      this.candidateService.deleteInterviewerEmployment(this.dataToBeDeleted.userEmploymentID).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Delete employment',
            detail: data.message,
            life: 2500
          });
          this.deleteModal = false;
          this.ngOnInit();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting employment',
            detail: error.error.message,
            life: 2500
          });
        }
      })
    }
    if (this.modalType == 'Interview Preferance') {
      this.candidateService.deleteInterviewerjobpreference(this.dataToBeDeleted.interviewPreferenceID).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Delete Interview Preferance',
            detail: data.message,
            life: 2500
          });
          this.deleteModal = false;
          this.ngOnInit();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting Interview Preferance',
            detail: error.error.message,
            life: 2500
          });
          this.deleteModal = false;
          this.ngOnInit();
        }
      })
    }
    if (this.modalType == 'Bank Details') {
      this.candidateService.deleteInterviewerBankingDetails(this.dataToBeDeleted.interviewerBankDetailID).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Delete Bank Details',
            detail: data.message,
            life: 2500
          });
          window.location.reload();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting Bank Details',
            detail: error.error.message,
            life: 2500
          });
        }
      })
    }
  }
  deleteEducation(education?: any): void {
    const educationToDelete = education;
    if (educationToDelete) {
      this.spinnerService.showLoading();
      this.candidateService.deleteCandidateEducations(educationToDelete.userEducationID).subscribe({
        next: (response: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Education deleted successfully',
            life: 2500
          });
          this.resetEducationFormArray();
          this.ngOnInit();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: error.error?.message || 'Failed to delete education',
            life: 2500
          });
        }
      });
    }
  }
  deleteEmployment(employment?: any): void {
    const employmentToDelete = employment;
    if (employmentToDelete) {
      this.spinnerService.showLoading();
      this.candidateService.deleteInterviewerEmployment(employmentToDelete.userEmploymentID).subscribe({
        next: (response: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Employment deleted successfully',
            life: 2500
          });
          this.resetEmploymentFormArray();
          this.ngOnInit();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: error.error?.message || 'Failed to delete employment',
            life: 2500
          });
        }
      });
    }
  }
  updateMenuItems() {
    this.items = [
      {
        label: 'Add ' + this.modalType,
        command: () => {
          this.modalFunctionality = 'add'
          this.showModal = true
        },
        disabled: false
      },
      {
        label: 'Update ' + this.modalType,
        command: () => {
          this.modalFunctionality = 'update'
          this.setupUpdateFromGroup()
          this.showModal = true
        },
        disabled: this.getList(this.modalType)
      }
    ];
    this.jobSeekerItems = [
      {
        label: this.userJobPreferences?.length >= 1 ? 'Update Interview Preferance' : 'Add Interview Preferance',
        command: () => {
          this.modalFunctionality = this.userJobPreferences?.length >= 1 ? 'update' : 'add'
          if (this.userJobPreferences?.length >= 1) this.setupUpdateFromGroup()
          this.showModal = true
        },
      }
    ];
    this.BankingItems = [
      {
        label: this.userBankingDetails?.length >= 1 ? 'Update Banking  Details' : 'Add Banking  Details',
        command: () => {
          this.modalFunctionality = this.userBankingDetails?.length >= 1 ? 'update' : 'add'
          if (this.userBankingDetails?.length >= 1) this.setupUpdateFromGroup()
          this.showModal = true
        },
      }
    ];
    this.experienceFormArray.controls.forEach((data, index) => {
      const isWorking = this.experienceFormArray.controls[ index ].get('isWorkingCurrently')?.value;
      if (isWorking) {
        this.experienceFormArray.controls[ index ].get('endDate')?.disable();
        this.experienceFormArray.controls[ index ].get('endDate')?.setValue(null);
      } else {
        this.experienceFormArray.controls[ index ].get('endDate')?.enable();
      }
    })
  }
  jobSeekerItems: any = [
    {
      label: this.userJobPreferences?.length >= 1 ? 'Update Interview Preferance' : 'Add Interview Preferance',
      command: () => {
        this.modalFunctionality = this.userJobPreferences?.length >= 1 ? 'update' : 'add'
        if (this.userJobPreferences?.length >= 1) this.setupUpdateFromGroup()
        this.showModal = true
      },
    }
  ];
  BankingItems: any = [
    {
      label: this.userBankingDetails?.length >= 1 ? 'Update Banking  Details' : 'Add Bank Details',
      command: () => {
        this.modalFunctionality = this.userBankingDetails?.length >= 1 ? 'update' : 'add'
        if (this.userBankingDetails?.length >= 1) this.setupUpdateFromGroup()
        this.showModal = true
      },
    }
  ];
  getList(modalType: any) {
    if (modalType == 'skills') {
      if (this.userSkills.length == 0) return true
    }
    if (modalType == 'Bank Details') {
      if (this.userBankingDetails.length == 0) return true
    }
    if (modalType == 'Employment') {
      if (this.userEmployments.length == 0) return true
    }
    if (modalType == 'Education Qualification') {
      if (this.userEducations.length == 0) return true
    }
    if (modalType == 'Work Permit') {
      if (this.userWorkPermits.length == 0) return true
    }
    if (modalType == 'Interview Preferance') {
      if (this.userJobPreferences.length == 0) return true
    }
    return false
  }
  closeModal() {
    this.initializeDialogueFormGroups()
  }
  resetEducationFormArray() {
    while (this.EducationalQualificationArray.length > 0) {
      this.EducationalQualificationArray.removeAt(0);
    }
    this.addEducationalQualification();
  }
  resetEmploymentFormArray() {
    while (this.experienceFormArray.length > 0) {
      this.experienceFormArray.removeAt(0);
    }
    this.addexperience();
  }
  setupUpdateFromGroup() {
    if (this.modalType == 'skills') {
      this.removekeySkillData(0)
      this.userSkills.forEach((skData: any) => {
        this.addKeySkill(skData)
      })
    }
    if (this.modalType == 'Employment') {
      this.removexperienceData(0)
      if (this.selectedEmploymentForEdit) {
        this.addexperience(this.selectedEmploymentForEdit)
      } else {
        this.userEmployments.forEach((skData: any) => {
          this.addexperience(skData)
        })
      }
    }
    if (this.modalType == 'Education Qualification') {
      this.removEducationalQualificationData(0)
      this.userEducations.forEach((skData: any) => {
        this.addEducationalQualification(skData)
      })
    }
    if (this.modalType == 'Work Permit') {
      this.removWorkPermitData(0)
      this.userWorkPermits.forEach((skData: any) => {
        this.addWorkPermit(skData)
      })
    }
    if (this.modalType == 'Interview Preferance') {
      this.removeInterviewPreferenceData(0)
      if (this.userJobPreferences.length > 0) {
        this.userJobPreferences.forEach((skData: any) => {
          this.addInterviewPreference(skData)
        })
      } else {
        this.addInterviewPreference()
      }
    }
    if (this.modalType == 'Bank Details') {
      this.removeInterviewPreferenceData(0)
      if (this.userBankingDetails.length > 0) {
        this.userBankingDetails.forEach((skData: any) => {
          this.addBankDetails(skData)
        })
      } else {
        this.addBankDetails()
      }
    }
  }
  Languageitemss: any[] = [];
  filterLanguage(event: AutoCompleteCompleteEvent) {
    let temp: any = this.languages
    this.Languageitemss = []
    let matchFound = 0
    temp.forEach((data: any) => {
      if (data.toLowerCase().startsWith(event.query.toLowerCase())) {
        matchFound++
        this.Languageitemss.push(data)
      }
    })
    if (matchFound == 0) {
      this.Languageitemss = []
      this.toastService.add({
        severity: 'warn',
        summary: 'Input error',
        detail: `Language not available`
      });
    }
  }
  showBasicUpdateData = false
  updateBasicDetails() {
    if (this.isVerified == 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000
      });
      return
    }
    this.spinnerService.showLoading()
    let formObject = {
      ...this.interviewerFormGroup.value,
      mobile: `+${this.selectedCountry}-${this.interviewerFormGroup.value.mobile}`,
      phone: `+${this.selectedCountry}-${this.interviewerFormGroup.value.phone}`,
      ...this.professionalDetailsFormGroup.value
    }
    formObject.language = formObject?.language?.toString()
    if (this.imageData) {
      this.candidateService.updateCompanyUserProfile(this.imageData, formObject.userID).subscribe((data: any) => {
        formObject.profilePhoto = data.data
        let userData = JSON.parse(localStorage.getItem('loginData') || '{}');
        userData.user.profilePhoto = data.data;
        localStorage.setItem('loginData', JSON.stringify(userData));
        this.headerCompnent.setUserImage();
        this.candidateService.putInterviewerbasicDetails(formObject).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Basic details update',
              detail: 'Basic details updated successfully.',
              life: 2500
            });
            setTimeout(() => {
              this.showBasicUpdateData = false
              this.ngOnInit();
            })
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error basic details',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      })
    } else {
      this.candidateService.putInterviewerbasicDetails(formObject).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Basic details update',
            detail: data.message || 'Your basic details were updated successfully.',
            life: 2500
          });
          setTimeout(() => {
            this.showBasicUpdateData = false
            this.ngOnInit();
          })
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error basic details',
            detail: error.error.message,
            life: 2500
          });
        }
      })
    }
  }
  pdfUrl!: any
  resumeFileName: string = '';
  resumeFileSize: string | null = null;
  isUploading: boolean = false;
  lastUpdatedDate: Date | null = null;
  viewResume() {
    if (!this.pdfUrl) return
    this.commonService.getFiles(this.pdfUrl).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        window.open(url, '_blank');
      }, error: (err: Error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to view resume.',
        });
      }
    })
  }
  handleFileUpload(event: any) {
    const mime = event.target?.files[ 0 ]?.type;
    const imageSize = event.target?.files[ 0 ]?.size;
    if (imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
    } else {
      let reader = new FileReader();
      reader.readAsDataURL(event.target.files[ 0 ]);
      this.imageData = event.target.files
      reader.onload = (e) => {
        this.userImageUrl = e.target?.result as string;
        this.userProfile = {
          userProfile: this.userImageUrl.split(',')[ 1 ],
          userProfileFileType: mime.split('/')[ 1 ],
        }
        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'success',
          detail: 'Image uploaded successfully. Please click on Update button to save changes.',
        });
        this.validImage = true;
      };
    }
  }
  updateExperience() {
    this.userSkills.forEach((skill: any) => {
      const months = skill.yearsOfExperience;
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;
      let result = '';
      if (years > 0) {
        result += `${years} yr${years !== 1 ? 's' : ''}`;
      }
      if (remainingMonths > 0) {
        result += (result ? ' ' : '') + `${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
      }
      skill.yearsOfExperience = years;
      skill.monthsOfExperience = remainingMonths;
      skill.formatedYearsOfExperience = result || '0 yrs 0 months';
    });
  }
  verifyProfile() {
    this.spinnerService.showLoading();
    this.commonService.checkKYCVerification(this.loginData?.userDetail?.userProfileID).subscribe({
      next: (data: any) => {
        if (!data.data) {
          this.router.navigate(['/id-verification']);
          this.checkPayment();
        } else {
          this.spinnerService.hideLoading();
          let userDetailObject = { ...this.loginData, isKYC: false };
          localStorage.setItem('loginData', JSON.stringify(userDetailObject));
          this.loginData = userDetailObject;
          this.router.navigate(['/user-idverification']);
        }
      },
      error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }
  goToPayment() {
    this.spinnerService.showLoading();
    let payload = {
      paymentID: 0,
      userID: this.loginData?.user.userID,
      currency: 'usd',
      createdBy: this.loginData?.user.email,
      domain: window.location.origin,
      returnURL: window.location.origin + '/interviewer/view-profile'
    }
    this.paymentService.idVerificationPayment(payload).subscribe({
      next: (res: any) => {
        this.spinnerService.hideLoading();
        window.location.href = res.data;
      }, error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }
  checkPayment() {
    this.commonService.getPaymentStatus(this.loginData.user.userID).subscribe({
      next: (data: any) => {
        this.spinnerService.hideLoading();
        if (!data.data.allowForIDVerification) {
          this.confirmationService.confirm({
            message: 'If your ID is verified, you will be added to the preferred list of all companies and receive priority consideration.<br><br>To proceed with ID Verification, a fee of $5 will be charged. Do you want to proceed?',
            header: 'ID Verification',
            icon: 'pi pi-info-circle',
            accept: () => {
              this.goToPayment()
            },
            reject: () => { }
          })
        } else {
          this.getPlaidURL();
        }
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error verifying profile',
          detail: error.error.message,
          life: 2500
        });
      }
    })
  }
  handleSuccess() {
    console.log('success', this.paymentId)
    this.spinnerService.showLoading();
    let payload = {
      paymentID: this.paymentId,
      userID: this.loginData?.user.userID,
      currency: 'usd',
      createdBy: this.loginData?.user.email,
      domain: window.location.origin
    }
    this.paymentService.sucessIdVerificationPayment(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.user.isIDVerified = true;
          let userDetailObject = {
            ...this.loginData,
            user: {
              ...this.loginData.user,
              isIDVerified: true
            }
          };
          localStorage.setItem('loginData', JSON.stringify(userDetailObject));
          this.loginData = userDetailObject;
          setTimeout(() => {
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: res.message
            });
          })
          this.getPlaidURL();
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
        this.spinnerService.hideLoading();
      }
    })
  }
  handleError() {
    this.spinnerService.hideLoading()
    this.toastService.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Payment failed'
    });
  }
  getPlaidURL() {
    const origin = window.location.origin;
    const redirectUrl = this.loginData?.user?.role === 'Interviewer'
      ? `${origin}/interviewer/view-profile`
      : `${origin}/jobseeker/view-profile`;
    
    const userProfileID = this.loginData?.userDetail?.userProfileID || 
                         this.loginData?.user?.userProfileID || 
                         this.loginData?.userProfileID;
    
    this.commonService.checkKYCVerification(userProfileID).subscribe({
      next: (kycData: any) => {
        let selfieImage = '';
        let documentImage = '';
        
        if (kycData?.data?.kycDetails?.photo) {
          const photoPath = kycData.data.kycDetails.photo;
          
          this.commonService.getFiles(photoPath).subscribe({
            next: (blob: Blob) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const base64String = reader.result as string;
                const base64Data = base64String.includes(',') ? base64String.split(',')[1] : base64String;
                
                selfieImage = base64Data;
                documentImage = base64Data;
                
                this.callPlaidVerificationLink(selfieImage, documentImage, redirectUrl);
              };
              reader.onerror = () => {
                this.callPlaidVerificationLink('', '', redirectUrl);
              };
              reader.readAsDataURL(blob);
            },
            error: () => {
              this.callPlaidVerificationLink('', '', redirectUrl);
            }
          });
        } else {
          this.callPlaidVerificationLink('', '', redirectUrl);
        }
      },
      error: () => {
        this.callPlaidVerificationLink('', '', redirectUrl);
      }
    });
  }

  private callPlaidVerificationLink(selfieImage: string, documentImage: string, redirectUrl: string) {
    let payload = {
      userID: this.loginData?.user?.userID,
      selfieImage: selfieImage,
      documentImage: documentImage,
      createdBy: this.loginData?.user.email,
      userReferences: '',
      redirect_url: redirectUrl
    };
    this.commonService.getPlaidVerificationLink(payload).subscribe({
      next: (response: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'KYC verification',
          detail: response?.message,
          life: 3000
        });
        let userDetailObject = { ...this.loginData }
        localStorage.setItem('loginData', JSON.stringify(userDetailObject))
        this.loginData = userDetailObject
        window.location.href = response.data.shareable_url
        this.spinnerService.hideLoading()
      }, error: (err: any) => {
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'KYC verification error',
          detail: error,
          life: 3000
        });
        this.spinnerService.hideLoading()
      }
    })
  }
  onMobileVerified(status: boolean) {
    this.isVerified = status ? 'verified' : 'notverified';
  }
  activeSection: string = 'interview-preference';
  showEditIcon: boolean = false;
  userCertifications: any[] = [];
  showProfilePhotoModal: boolean = false;
  showCertificateModal: boolean = false;
  calculateProfileCompletion(): number {
    let filledSections = 0;
    const totalSections = 8;
    if (this.validImage && this.userImageUrl && this.userImageUrl !== this.images.dummy) {
      filledSections++;
    }
    if (this.userDetails?.overallExperience !== null && this.userDetails?.overallExperience !== undefined) {
      filledSections++;
    }
    if (this.userJobPreferences?.length > 0) {
      filledSections++;
    }
    if (this.pdfUrl) {
      filledSections++;
    }
    if (this.userEducations?.length > 0) {
      filledSections++;
    }
    if (this.userEmployments?.length > 0) {
      filledSections++;
    }
    if (this.userSkills?.length > 0) {
      filledSections++;
    }
    if (this.userCertifications?.length > 0) {
      filledSections++;
    }
    return Math.round((filledSections / totalSections) * 100);
  }
  scrollToSection(sectionId: string) {
    this.activeSection = sectionId;
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }
  onScroll(event: any) {
    const scrollTop = event.target.scrollTop;
    const sections = [ 'interview-preference', 'resume-update', 'education', 'work-experience', 'skills', 'certifications' ];
    for (let section of sections) {
      const element = document.getElementById(section);
      if (element) {
        const rect = element.getBoundingClientRect();
        if (rect.top <= 100 && rect.bottom >= 100) {
          this.activeSection = section;
          break;
        }
      }
    }
  }
  openProfilePhotoModal() {
    this.showProfilePhotoModal = true;
  }
  closeProfilePhotoModal() {
    this.showProfilePhotoModal = false;
  }
  handleProfilePhotoUpload(event: any) {
    const file = event.target.files[ 0 ];
    if (file) {
      this.handleFileUpload(event);
      this.updateBasicDetails();
      this.closeProfilePhotoModal();
    }
  }
  deleteProfilePhoto() {
    this.confirmationService.confirm({
      message: 'Remove profile photo?',
      header: 'Remove Photo',
      accept: () => {
        const userId = this.loginData?.user?.userID || this.loginData?.userID;
        if (!userId) {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'User not found. Please login again.',
            life: 2500
          });
          return;
        }
        this.userService.deleteProfilePhoto(userId).subscribe({
          next: () => {
            this.userImageUrl = this.images.dummy;
            this.validImage = false;
            this.userProfile = { userProfile: '', userProfileFileType: '' };
            this.imageData = null;
            const loginData = JSON.parse(localStorage.getItem('loginData') || '{}');
            if (loginData?.user) {
              loginData.user.profilePhoto = null;
              localStorage.setItem('loginData', JSON.stringify(loginData));
            }
            this.commonService.notifyProfileImageUpdated();
            if (this.headerCompnent) {
              this.headerCompnent.setUserImage(true);
            }
            this.closeProfilePhotoModal();
            this.toastService.add({
              severity: 'success',
              summary: 'Profile photo removed',
              detail: 'Your profile photo has been removed.',
              life: 2500
            });
            this.ngOnInit();
          },
          error: (err: any) => {
            const is404 = err?.status === 404;
            this.toastService.add({
              severity: 'error',
              summary: 'Could not remove photo',
              detail: is404 ? 'User not found or could not remove photo.' : (err?.error?.message || 'Could not remove profile photo. Please try again.'),
              life: 2500
            });
          }
        });
      }
    });
  }
  onCertificateSubmitted(certificateData: any): void {
    this.spinnerService.showLoading();
    const formData = new FormData();
    formData.append('name', certificateData.name);
    formData.append('issuingOrganization', certificateData.issuingOrganization);
    formData.append('profileId', certificateData.profileId);
    formData.append('userId', certificateData.userId);
    if (certificateData.issueDate) {
      formData.append('issueDate', certificateData.issueDate);
    }
    if (certificateData.expirationDate) {
      formData.append('expirationDate', certificateData.expirationDate);
    }
    if (certificateData.credentialId) {
      formData.append('credentialId', certificateData.credentialId);
    }
    if (certificateData.credentialUrl) {
      formData.append('credentialUrl', certificateData.credentialUrl);
    }
    if (certificateData.media) {
      formData.append('media', certificateData.media);
    }
    this.commonService.getUserCreateCertificate(formData).subscribe({
      next: () => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Certificate added successfully!'
        });
        this.showCertificateModal = false;
        this.loadUserCertificates();
      },
      error: () => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to add certificate. Please try again.'
        });
      }
    });
  }
  loadUserCertificates(): void {
    if (this.loginData?.user?.userID) {
      this.commonService.getUserCertificates(this.loginData.user.userID).subscribe({
        next: (response: any) => {
          if (response.success && response.data) {
            this.userCertifications = response.data;
          }
        },
        error: () => { }
      });
    }
  }
  getFaviconUrl(credentialUrl: string): string {
    if (!credentialUrl) return '';
    try {
      const url = new URL(credentialUrl);
      const hostname = url.hostname.toLowerCase();
      return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;
    } catch {
      return '';
    }
  }
  onFaviconLoad(event: Event, credentialUrl: string, logoCircleEl: HTMLElement): void {
    if (logoCircleEl) {
      logoCircleEl.style.backgroundColor = this.getBrandColor(credentialUrl);
    }
  }
  onFaviconError(event: Event, credentialUrl: string): void {
  }
  getLogoText(credentialUrl: string): string {
    if (!credentialUrl) return 'C';
    try {
      const host = new URL(credentialUrl).hostname.replace('www.', '');
      return (host[ 0 ] || 'C').toUpperCase();
    } catch {
      return 'C';
    }
  }
  getBrandColor(credentialUrl: string): string {
    if (!credentialUrl) return '#3B82F6';
    try {
      const host = new URL(credentialUrl).hostname.toLowerCase();
      if (host.includes('google')) return '#34A853';
      if (host.includes('microsoft')) return '#2F2F2F';
      if (host.includes('aws') || host.includes('amazon')) return '#FF9900';
      if (host.includes('udemy')) return '#A435F0';
      if (host.includes('coursera')) return '#0056D2';
      if (host.includes('linkedin')) return '#0A66C2';
      return '#3B82F6';
    } catch {
      return '#3B82F6';
    }
  }
  onViewAllFeedbacks() {
    this.router.navigate([ '/interviewer/view-all-feedbacks' ]);
  }
  loadInterviewerRating(): void {
    const userID = this.loginData?.user?.userID;
    if (!userID) {
      return;
    }
    const payload = {
      userID: userID,
      pageOffSet: 1,
      pageSize: 1,
      sortBy: 'desc'
    };
    this.interviewerService.getinterviewerrating(payload).subscribe({
      next: (response: any) => {
        if (response.success && response.data) {
          const data = response.data;
          this.overallRating = data.averageRating || 0;
          this.totalReviews = data.totalCount || 0;
          this.updateFeedbackMessage();
          console.log('Rating loaded:', {
            overallRating: this.overallRating,
            roundedOverallRating: this.roundedOverallRating,
            totalReviews: this.totalReviews
          });
        }
      },
      error: (error: any) => {
        console.error('Error loading interviewer rating:', error);
      }
    });
  }
  updateFeedbackMessage(): void {
    if (this.totalReviews === 0) {
      this.feedbackMessage = 'No ratings yet. Start conducting interviews to receive feedback.';
    } else if (this.overallRating >= 4.5) {
      this.feedbackMessage = 'Brilliant Performance! Recruiters are liking your interview skills. Keep it up.';
    } else if (this.overallRating >= 4.0) {
      this.feedbackMessage = 'Excellent Performance! You are doing great. Continue the good work.';
    } else if (this.overallRating >= 3.5) {
      this.feedbackMessage = 'Good Performance! Keep improving your interview skills.';
    } else if (this.overallRating >= 3.0) {
      this.feedbackMessage = 'Average Performance. There is room for improvement.';
    } else {
      this.feedbackMessage = 'Keep working on your interview skills. Practice makes perfect.';
    }
  }
  formatIssueDate(date: string | Date): string {
    if (!date) return '';
    try {
      const d = typeof date === 'string' ? new Date(date) : date;
      const options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' };
      return `Issued ${new Intl.DateTimeFormat('en-US', options).format(d)}`;
    } catch {
      return '';
    }
  }
  downloadCertificate(mediaURL: string): void {
    if (!mediaURL) return;
    this.commonService.getFiles(mediaURL).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'certificate';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to download certificate.' });
      }
    });
  }
  deleteCertificate(certificateId: number): void {
    if (!certificateId) return;
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this certificate?',
      header: 'Confirm Delete',
      accept: () => {
        this.spinnerService.showLoading();
        const userId = this.loginData?.user?.userID || this.loginData?.userID;
        if (!userId) {
          this.spinnerService.hideLoading();
          this.toastService.add({ severity: 'error', summary: 'Error', detail: 'User information is missing. Please re-login and try again.' });
          return;
        }
        this.candidateService.deleteCertificate(certificateId, userId).subscribe({
          next: () => {
            this.spinnerService.hideLoading();
            this.toastService.add({ severity: 'success', summary: 'Success', detail: 'Certificate deleted successfully!' });
            this.loadUserCertificates();
          },
          error: () => {
            this.spinnerService.hideLoading();
            this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to delete certificate. Please try again.' });
          }
        });
      }
    });
  }
  openProfileEditModal() {
    const resolvedLocationID = this.getLocationIDFromDetails();
    if (resolvedLocationID && this.interviewerFormGroup) {
      this.interviewerFormGroup.patchValue({ locationID: resolvedLocationID });
    }
    this.showBasicUpdateData = true;
    this.modalType = 'Basic Details';
  }
  openInterviewPreferenceModal() {
    this.modalType = 'Interview Preferance';
    this.modalFunctionality = this.userJobPreferences?.length >= 1 ? 'update' : 'add';
    if (this.userJobPreferences?.length >= 1) this.setupUpdateFromGroup();
    this.showModal = true;
  }
  openEducationModal() {
    this.modalType = 'Education Qualification';
    this.modalFunctionality = 'add';
    this.resetEducationFormArray();
    this.showModal = true;
  }
  openWorkExperienceModal() {
    this.modalType = 'Employment';
    this.modalFunctionality = 'add';
    this.resetEmploymentFormArray();
    this.showModal = true;
  }

  
  onDropdownOrCalendarShow(): void {
    setTimeout(() => this.fixOverlayPositionsForModal(), 0);
  }

  private fixOverlayPositionsForModal(): void {
    if (!this.showModal || typeof document === 'undefined') return;
    const fixPosition = (el: HTMLElement) => {
      const top = el.style.top;
      const left = el.style.left;
      if (top && left) {
        el.style.position = 'fixed';
        el.style.top = `${parseFloat(top) - window.scrollY}px`;
        el.style.left = `${parseFloat(left) - window.scrollX}px`;
      }
    };
    const dropdownOverlays = document.querySelectorAll('body .p-overlay:not(.p-overlay-modal)');
    dropdownOverlays.forEach((el) => {
      if (!el.querySelector('.p-dropdown-panel')) return;
      fixPosition(el as HTMLElement);
    });
    const datepickerOverlays = document.querySelectorAll('body > .p-datepicker');
    datepickerOverlays.forEach((el) => fixPosition(el as HTMLElement));
  }

  openSkillsModal() {
    this.modalType = 'skills';
    this.modalFunctionality = 'add';
    this.showModal = true;
  }
  openCertificationsModal() {
    this.showCertificateModal = true;
  }
  editEducation(education: any) {
    this.modalType = 'Education Qualification';
    this.modalFunctionality = 'update';
    this.setupUpdateFromGroup();
    this.showModal = true;
  }
  editWorkExperience(experience: any) {
    this.modalType = 'Employment';
    this.modalFunctionality = 'update';
    this.selectedEmploymentForEdit = experience;
    this.setupUpdateFromGroup();
    this.showModal = true;
  }
  getResumeFileName(): string {
    if (this.resumeFileName) {
      return this.resumeFileName;
    }
    if (this.pdfUrl) {
      const parts = this.pdfUrl.split('/');
      const fileName = parts[ parts.length - 1 ]?.split('?')[ 0 ] || 'Resume.pdf';
      return decodeURIComponent(fileName);
    }
    return 'Resume.pdf';
  }
  getResumeFileSize(): string {
    if (this.resumeFileSize) {
      return this.resumeFileSize;
    }
    return '1.2 MB';
  }
  deleteResume() {
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this resume?',
      header: 'Delete Resume',
      accept: () => {
        const userId = this.loginData?.user?.userID || this.loginData?.userID;
        if (!userId) {
          this.toastService.add({
            severity: 'error',
            summary: 'Delete Failed',
            detail: 'User ID not found. Please login again.',
            life: 2500
          });
          return;
        }
        this.interviewerService.deleteFreelancerResume(userId).subscribe({
          next: () => {
            this.isUploading = false;
            this.pdfUrl = null;
            this.resumeFileName = '';
            this.resumeFileSize = null;
            this.lastUpdatedDate = null;
            this.toastService.add({
              severity: 'success',
              summary: 'Resume Deleted',
              detail: 'Resume has been deleted successfully.',
              life: 2500
            });
            this.ngOnInit();
          },
          error: (err: any) => {
            this.toastService.add({
              severity: 'error',
              summary: 'Delete Failed',
              detail: err.error?.message || 'Failed to delete resume. Please try again.',
              life: 2500
            });
          }
        });
      }
    });
  }
  handleResumeUpload(event: any) {
    const file = event.target?.files[ 0 ];
    if (!file) {
      return;
    }
    const allowedTypes = [ 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ];
    const maxSize = 5 * 1024 * 1024;
    if (!allowedTypes.includes(file.type)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Unsupported Format',
        detail: 'Only PDF, DOC, and DOCX files are allowed.',
        life: 2500
      });
      return;
    }
    if (file.size > maxSize) {
      this.toastService.add({
        severity: 'error',
        summary: 'File Too Large',
        detail: 'Maximum allowed file size is 5MB.',
        life: 2500
      });
      return;
    }
    this.uploadFile(file);
  }
  uploadFile(file: File) {
    this.isUploading = true;
    const userId = this.loginData?.user?.userID || this.loginData?.userID;
    if (!userId) {
      this.toastService.add({
        severity: 'error',
        summary: 'File Upload',
        detail: 'User ID not found. Please login again.',
        life: 2500
      });
      this.isUploading = false;
      return;
    }
    this.resumeFileSize = (file.size / (1024 * 1024)).toFixed(1) + ' MB';
    const previousLastUpdatedDate = this.lastUpdatedDate;
    this.interviewerService.uploadFreelancerResume(userId, file).subscribe({
      next: (res: any) => {
        this.pdfUrl = res.data;
        this.resumeFileName = decodeURIComponent(file.name);
        this.lastUpdatedDate = new Date();
        this.toastService.add({
          severity: 'success',
          summary: 'Resume Submitted',
          detail: res.message || 'Your resume has been successfully uploaded!',
          life: 5000,
          icon: 'pi pi-check'
        });
        this.isUploading = false;
        this.ngOnInit();
      },
      error: (err: any) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Upload Failed',
          detail: err.error?.message || 'Failed to upload resume. Please try again.',
          life: 2500
        });
        this.isUploading = false;
      }
    });
  }
  getDaysAgo(dateString: string | Date | null): number {
    if (!dateString) return 0;
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }
  getResumeLastUpdatedDate(): string | Date | null {
    if (this.lastUpdatedDate) {
      return this.lastUpdatedDate;
    }
    if (this.userDetails?.modifiedDate) {
      return this.userDetails.modifiedDate;
    }
    if (this.user?.modifiedDate) {
      return this.user.modifiedDate;
    }
    return null;
  }
  formatSkillExperienceDecimal(skill: any): string {
    if (!skill) {
      return '0.0 yrs';
    }
    let years = 0;
    let months = 0;
    if (typeof skill?.yearsOfExperience === 'number' || typeof skill?.monthsOfExperience === 'number') {
      years = Number(skill?.yearsOfExperience || 0);
      months = Number(skill?.monthsOfExperience || 0);
    } else if (typeof skill?.totalMonths === 'number') {
      years = Math.floor(skill.totalMonths / 12);
      months = skill.totalMonths % 12;
    } else if (skill?.formatedYearsOfExperience) {
      const text = String(skill.formatedYearsOfExperience);
      const yMatch = text.match(/(\d+)\s*yrs?/i);
      const mMatch = text.match(/(\d+)\s*month/i);
      years = yMatch ? parseInt(yMatch[ 1 ], 10) : 0;
      months = mMatch ? parseInt(mMatch[ 1 ], 10) : 0;
    }
    const decimal = years + months / 12;
    const rounded = (Math.round(decimal * 10) / 10).toFixed(1);
    return `${rounded} yrs`;
  }
}
