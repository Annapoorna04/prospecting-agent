import { AfterViewInit, Component, EventEmitter, Input, Output, Inject, PLATFORM_ID, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { InterviewerService } from '../../interviewer.service';
import { CandidateService } from '../../../candidate/candidate.service';
import { UserService } from '../../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { CommonService } from '../../../../shared/services/common.service';
import { ActivatedRoute, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

export interface AIFeedbackResponse {
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  overallFit: string;
  interviewerNotes: string;
}

@Component({
  selector: 'hb-view-edit-feedback',
  templateUrl: './view-edit-feedback.component.html',
  styleUrl: './view-edit-feedback.component.scss',
  providers: [ MessageService ]
})
export class ViewEditFeedbackComponent implements OnInit, AfterViewInit, OnChanges {

  @Output() onBack: EventEmitter<{}> = new EventEmitter<{}>();
  @Output() showSpinner: EventEmitter<{}> = new EventEmitter<{}>();
  @Output() hideSpinner: EventEmitter<{}> = new EventEmitter<{}>();
  @Output() toastMessage: EventEmitter<{}> = new EventEmitter<{}>();

  @Input() userType: string = '';
  @Input() token: string = '';
  @Input() roomDetails: any;
  @Input() hideCandelButton: boolean = false;
  @Input() mode: 'view' | 'edit' = 'edit';
  @Input() feedbackData: any = null;
  @Input() interviewId: number | null = null;
  feedForm: FormGroup = new FormGroup({});
  feedFormCandidate: FormGroup = new FormGroup({});
  roomInfo: any;
  showConfirmPopup: boolean = false;
  pendingSubmitType: 'interviewer' | 'candidate' | null = null;
  loginData: any;
  localStorageInterviewData: any = [];
  isSpecRound: boolean = false;
  queryParams: any = {};
  communicationRating: number = 0;
  technicalRating: number = 0;
  attitudeRating: number = 0;
  presentationRating: number = 0;
  interviewRoundType: string = 'virtual';

  // New properties for multiple interviewers
  multipleInterviewers: any[] = [];
  selectedInterviewerIndex: number = 0;
  showTabs: boolean = false;

  fitAssessmentOptions: any[] = [];
  backgroundExperienceCharCount: number = 0;
  improvementsCharCount: number = 0;
  readonly MIN_CHAR_COUNT = 200;
  private readonly TOAST_LIFE_MS = 6000;

  @Input() hideAIButton: boolean = false;
  isAILoading: boolean = false;
  aiFeedback: AIFeedbackResponse | null = null;
  showAIFeedback: boolean = false;

  rating = [ {
    value: 1,
    label: '1'
  }, {
    value: 2,
    label: '2'
  }, {
    value: 3,
    label: '3'
  }, {
    value: 4,
    label: '4'
  }, {
    value: 5,
    label: '5'
  } ]

  categories = [ {
    catagoriesCode: '1',
    catagoriesID: 1

  },
  {
    catagoriesCode: '2',
    catagoriesID: 2
  },
  {
    catagoriesCode: '3',
    catagoriesID: 3
  },
  {
    catagoriesCode: '4',
    catagoriesID: 4
  },
  {
    catagoriesCode: '5',
    catagoriesID: 5
  } ]

  constructor(
    private formBuilder: FormBuilder,
    private interviewerService: InterviewerService,
    private candidateService: CandidateService,
    private userService: UserService,
    private messageService: MessageService,
    private loadingService: LoadingSpinnerService,
    private commonService: CommonService,
    private route: ActivatedRoute,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes[ 'feedbackData' ] && changes[ 'feedbackData' ].currentValue) {
      this.feedbackData = changes[ 'feedbackData' ].currentValue;

      if (this.mode === 'view' && this.userType.toLowerCase() === 'interviewer') {
        this.populateInterviewerFormForView();
      }
    }

    if (changes[ 'mode' ]) {
      setTimeout(() => {
        this.initializeTextareaHeights();
      }, 100);
    }
  }

  ngOnInit() {
    this.loginData = this.userService.getLoginData();

    this.route.paramMap.subscribe((params: any) => {
      if (params?.params?.id) {
        this.interviewId = params.params.id;
      }
    });

    this.route.queryParams.subscribe((params: any) => {
      this.token = params[ 'token' ];
      this.mode = params[ 'mode' ] || 'edit';
      this.userType = params[ 'userType' ] || 'interviewer';

      if (this.token) {
        this.isSpecRound = params[ 'IsSpecialRound' ] === 'true';
        this.queryParams = params;
        this.interviewRoundType = this.isSpecRound ? 'special' : 'virtual';
        this.initializeFitAssessmentOptions();
      }
    });

    if (isPlatformBrowser(this.platformId)) {
      const localDataRaw = localStorage.getItem('interviewFeedDefaultValue');
      if (localDataRaw) {
        this.localStorageInterviewData = JSON.parse(localDataRaw);
        this.isSpecRound = this.localStorageInterviewData?.isSpecialRound || false;
      }
    }

    if (this.mode === 'view') {
      this.loadFeedbackForView();
    } else {
      this.initializeForEdit();
    }
    if (this.fitAssessmentOptions.length === 0) {
      this.initializeFitAssessmentOptions();
    }
    this.reinitializeSliders();
  }

  private loadFeedbackForView() {
    // First check if we have localStorage data available
    if (this.localStorageInterviewData && Object.keys(this.localStorageInterviewData).length > 0) {
      this.feedbackData = this.localStorageInterviewData;

      if (this.userType.toLowerCase() === 'interviewer') {
        this.handleMultipleInterviewers();
        this.populateInterviewerFormForView();
        setTimeout(() => {
          this.reinitializeSliders();
        }, 200);
      } else {
        this.populateCandidateFormForView();
        setTimeout(() => {
          this.reinitializeSliders();
        }, 200);
      }
      return;
    }

    // Fallback to API call if no localStorage data
    if (this.userType.toLowerCase() === 'interviewer') {
      this.loadInterviewerFeedbackForView();
    } else {
      this.loadCandidateFeedbackForView();
    }

    if (!this.interviewId || !this.loginData?.user?.userID) {
      this.initializeFormFromLocalStorage();
    }
  }

  private loadInterviewerFeedbackForView() {
    if (this.interviewId && this.loginData?.user?.userID) {
      this.loadingService.showLoading();

      this.candidateService.getcandidatefeedbackbyid(this.interviewId, this.loginData.user.userID).subscribe({
        next: (res: any) => {
          this.loadingService.hideLoading();

          if (res.success && res.data) {
            // Handle both array and object responses
            if (Array.isArray(res.data) && res.data.length > 0) {
              this.feedbackData = res.data[ 0 ]; // Take the first item if it's an array
            } else if (typeof res.data === 'object') {
              this.feedbackData = res.data;
            } else {
              this.handleViewModeFallback('interviewer');
              return;
            }

            if (this.validateFeedbackData(this.feedbackData, 'interviewer')) {
              this.populateInterviewerFormForView();
              setTimeout(() => {
                this.reinitializeSliders();
              }, 200);
            } else {
              this.handleViewModeFallback('interviewer');
            }
          } else {
            this.handleViewModeFallback('interviewer');
          }
        },
        error: (err: any) => {
          this.loadingService.hideLoading();
          const msg = err?.error?.message || err?.message;
          if (msg) {
            this.notifyToast('error', 'Error', msg);
          }
          this.handleViewModeFallback('interviewer');
        }
      });
    } else {
      this.handleViewModeFallback('interviewer');
    }
  }

  private loadCandidateFeedbackForView() {
    if (this.interviewId && this.loginData?.user?.userID) {
      this.loadingService.showLoading();

      this.candidateService.getcandidatefeedbackbyid(this.interviewId, this.loginData.user.userID).subscribe({
        next: (res: any) => {
          this.loadingService.hideLoading();

          if (res.success && res.data) {
            this.feedbackData = res.data;

            if (this.validateFeedbackData(this.feedbackData, 'candidate')) {
              this.populateCandidateFormForView();
              setTimeout(() => {
                this.reinitializeSliders();
              }, 200);
            } else {
              this.handleViewModeFallback('candidate');
            }
          } else {
            this.handleViewModeFallback('candidate');
          }
        },
        error: (err: any) => {
          this.loadingService.hideLoading();
          const msg = err?.error?.message || err?.message;
          if (msg) {
            this.notifyToast('error', 'Error', msg);
          }
          this.handleViewModeFallback('candidate');
        }
      });
    } else {
      this.handleViewModeFallback('candidate');
    }
  }

  private initializeForEdit() {
    if (!this.roomDetails) {
      this.initializeFormFromLocalStorageForEdit();
      return;
    }
    try {
      this.roomInfo = JSON.parse(this.roomDetails.roomDetails);
      this.interviewRoundType = this.roomDetails.isSpecialRound ? 'special' : 'virtual';
      let feedbackData: any = this.userType.toLowerCase() === 'interviewer' ? sessionStorage.getItem('candidate-feedback') : sessionStorage.getItem('interviewer-feedback')
      if (feedbackData) {
        this.feedbackData = JSON.parse(feedbackData)
        if (this.userType.toLowerCase() === 'interviewer' && !this.feedbackData.overallopinions) {
          this.feedbackData.overallopinions = [
            this.feedbackData.overallopinion
          ]
        }
      }

      if (!this.roomDetails.userList || !Array.isArray(this.roomDetails.userList)) {
        return;
      }

      let candidateName = this.decodeName(this.roomDetails.userList.find((u: any) => u?.userType?.toLowerCase() === 'candidate')?.userName);
      let candidateID = this.roomDetails.userList.find((u: any) => u?.userType?.toLowerCase() === 'candidate')?.userID;
      let interviewer = this.decodeName(this.roomDetails.userList.find((u: any) => u?.userID === this.roomDetails?.userID)?.userName);
      let interviewerID = this.roomDetails.userList.find((u: any) => u?.userID === this.roomDetails?.userID)?.userID;

      if (this.userType.toLowerCase() === 'interviewer') {
        this.feedFormCandidate = this.formBuilder.group({
          interviewScheduleID: [ this.roomDetails?.interviewScheduleID || this.interviewId || this.queryParams?.[ 'InterviewScheduleID' ] || null ],
          evaluator: [ interviewer || this.decodeName(this.localStorageInterviewData?.interviewer) || this.decodeName(this.queryParams?.[ 'InterviewerName' ]) || '' ],
          jobseekerName: [ candidateName || this.decodeName(this.localStorageInterviewData?.candidate) || this.decodeName(this.queryParams?.[ 'CandidateName' ]) || '' ],
          candidateID: [ candidateID || this.localStorageInterviewData?.candidateID || this.queryParams?.[ 'CandidateID' ] || null ],
          date: [ this.getInterviewDate() ],
          overallopinions: [ this.feedbackData?.overallopinions || null ],
          overallopinion: [ this.feedbackData?.overallopinions?.[ 0 ] || this.feedbackData?.overallopinion || null ],
          communication: [ this.feedbackData?.communication || null, Validators.required ],
          technicalAbilty: [ this.feedbackData?.technicalAbilty || null, Validators.required ],
          attitude: [ this.feedbackData?.attitude || null, Validators.required ],
          presentation: [ this.feedbackData?.presentation || null, Validators.required ],
          personalityFeedback: [ this.feedbackData?.personalityFeedback || null ],
          skillsFeedback: [ this.feedbackData?.skillsFeedback || null ],
          backgroundExperience: [ this.feedbackData?.backgroundExperience || null, [ Validators.required, this.minLengthValidator.bind(this) ] ],
          fitAssessment: [ this.feedbackData?.fitAssessment ? this.convertFitAssessmentToNumeric(this.feedbackData.fitAssessment) : null, Validators.required ],
          isActive: true,
          isDeleted: false,
          token: [ this.token || '' ],
          interviewerID: [ interviewerID || this.localStorageInterviewData?.interviewerID || this.queryParams?.[ 'InterviewerID' ] || null ]
        })

        if (this.feedbackData) {
          this.communicationRating = this.feedbackData.communication || 0;
          this.technicalRating = this.feedbackData.technicalAbilty || 0;
          this.attitudeRating = this.feedbackData.attitude || 0;
          this.presentationRating = this.feedbackData.presentation || 0;
        } else {
          this.communicationRating = 0;
          this.technicalRating = 0;
          this.attitudeRating = 0;
          this.presentationRating = 0;
        }

        this.feedFormCandidate.get('evaluator')?.disable();
        this.feedFormCandidate.get('jobseekerName')?.disable();
        this.feedFormCandidate.get('date')?.disable();
        this.backgroundExperienceCharCount = this.feedFormCandidate.get('backgroundExperience')?.value?.length || 0;

        if (this.mode === 'view' || this.feedbackData) {
          this.disableCandidateFeedbackFields();
        } else {
          this.setDefaultRadio();
          setTimeout(() => {
            this.initializeSliderBackground();
          }, 100);
        }
      } else {
        this.feedForm = this.formBuilder.group({
          question: [ this.feedbackData?.question || null ],
          feedback: [ this.feedbackData?.feedback || null ],
          rating: [ this.feedbackData?.rating || null, Validators.required ],
          experienceRating: [ this.feedbackData?.experienceRating || null, Validators.required ],
          relevanceRating: [ this.feedbackData?.relevanceRating || null, Validators.required ],
          interestLevel: [ this.feedbackData?.interestLevel || null, Validators.required ],
          processSmoothness: [ this.feedbackData?.processSmoothness || null, Validators.required ],
          backgroundExperience: [ this.feedbackData?.backgroundExperience || this.feedbackData?.improvements || null, [ Validators.required, this.minLengthValidator.bind(this) ] ],
          interviewScheduleID: [ this.roomDetails?.interviewScheduleID || this.interviewId || null ],
          token: [ this.token || '' ]
        })
        this.improvementsCharCount = this.feedForm.get('backgroundExperience')?.value?.length || 0;

        if (this.mode === 'view' || this.feedbackData) {
          this.disableInterviewerFeedbackFields();
        } else {
          setTimeout(() => {
            this.initializeCandidateSlidersDefault();
          }, 100);
        }
      }
    } catch (error) {
    }
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.initializeSliderBackground();
      this.initializeCandidateSlidersDefault();
      this.initializeTextareaHeights();

      const currentFitValue = this.feedFormCandidate.get('fitAssessment')?.value || 0;
      this.updateValidationBasedOnFitAssessment(currentFitValue);
    }, 100);
  }

  reinitializeSliders() {
    setTimeout(() => {
      this.initializeSliderBackground();
      this.initializeCandidateSlidersDefault();
    }, 100);
  }

  public onFeedbackCandidateSubmit(): void {
    if (this.feedbackData) {
      this.notifyToast('error', 'Error', 'Feedback form has already been submitted!');
      return;
    }


    if (!this.feedFormCandidate.valid) {
      this.notifyToast('error', 'Error', 'Please fill all required fields. Check the form for missing information.');
      return;
    }
    this.pendingSubmitType = 'interviewer';
    this.showConfirmPopup = true;
  }

  confirmSubmit(): void {
    this.showConfirmPopup = false;

    if (this.pendingSubmitType === 'interviewer') {
      this.submitCandidateFeedback();

    } else if (this.pendingSubmitType === 'candidate') {
      this.submitCandidateFeedbackForm();
    }

    this.pendingSubmitType = null;
  }

  cancelSubmit(): void {
    this.showConfirmPopup = false;
    this.pendingSubmitType = null;

    setTimeout(() => {
      this.initializeSliderBackground();
      this.initializeCandidateSlidersDefault();
    }, 100);
  }

  getFormValidationErrors() {
    const formErrors: any = {};
    Object.keys(this.feedFormCandidate.controls).forEach(key => {
      const controlErrors = this.feedFormCandidate.get(key)?.errors;
      if (controlErrors) {
        formErrors[ key ] = controlErrors;
      }
    });
    return formErrors;
  }

  updateValidationBasedOnFitAssessment(fitValue: number | null) {
    const communicationControl = this.feedFormCandidate.get('communication');
    const technicalControl = this.feedFormCandidate.get('technicalAbilty');
    const attitudeControl = this.feedFormCandidate.get('attitude');
    const presentationControl = this.feedFormCandidate.get('presentation');
    const backgroundControl = this.feedFormCandidate.get('backgroundExperience');

    communicationControl?.clearValidators();
    technicalControl?.clearValidators();
    attitudeControl?.clearValidators();
    presentationControl?.clearValidators();
    backgroundControl?.clearValidators();

    if (fitValue === null || fitValue === 0) {
    } else {
      const starValidator = (control: any) => {
        const value = control.value;
        return value > 0 ? null : { required: true };
      };

      const textValidator = (control: any) => {
        const value = control.value;
        return value && value.trim().length > 0 ? null : { required: true };
      };

      communicationControl?.setValidators([ starValidator ]);
      technicalControl?.setValidators([ starValidator ]);
      attitudeControl?.setValidators([ starValidator ]);
      presentationControl?.setValidators([ starValidator ]);
      backgroundControl?.setValidators([ textValidator ]);
    }

    communicationControl?.updateValueAndValidity();
    technicalControl?.updateValueAndValidity();
    attitudeControl?.updateValueAndValidity();
    presentationControl?.updateValueAndValidity();
    backgroundControl?.updateValueAndValidity();
  }


  public feedFormSubmit(): void {
    if (this.feedbackData) {
      this.notifyToast('error', 'Error', 'Feedback form has already been submitted!');
      return;
    }


    if (!this.feedForm.valid) {
      this.notifyToast('error', 'Error', 'Please fill all the fields.');
      return;
    }

    this.pendingSubmitType = 'candidate';
    this.showConfirmPopup = true;
  }

  back() {
    this.onBack.emit();
  }

  agree(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Agree' : '' ]
    })
    this.enableRatingFields();
  }

  swAgree(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Somewhat Agree' : '' ]
    })
    this.enableRatingFields();
  }

  neutral(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Neutral' : '' ]
    })
    this.enableRatingFields();
  }

  swDisagree(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Somewhat Disagree' : '' ]
    })
    this.enableRatingFields();
  }

  disagree(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Disagree' : '' ]
    })
    this.enableRatingFields();
  }

  select(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Shortlist' : '' ]
    })
    this.enableRatingFields();
  }

  reject(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Rejected' : '' ]
    })
    this.enableRatingFields();
  }

  waiting(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Waiting List' : '' ]
    })
    this.enableRatingFields();
  }

  onhold(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Onhold' : '' ]
    })
    this.enableRatingFields();
  }

  onboard(event: any) {
    this.feedFormCandidate.patchValue({
      overallopinion: [ event ? 'Onboard' : '' ]
    })
    this.enableRatingFields();
  }
  noShow(event: any) {
    if (event.checked) {
      this.feedFormCandidate.patchValue({
        overallopinion: [ 'No Show' ],
        communication: 0,
        technicalAbilty: 0,
        attitude: 0,
        presentation: 0,
        personalityFeedback: ''
      });

      this.disableRatingFields();
    } else {
      this.feedFormCandidate.patchValue({
        overallopinion: [ '' ]
      });

      this.enableRatingFields();
    }
  }

  private disableRatingFields() {
    this.feedFormCandidate.get('communication')?.disable();
    this.feedFormCandidate.get('technicalAbilty')?.disable();
    this.feedFormCandidate.get('attitude')?.disable();
    this.feedFormCandidate.get('presentation')?.disable();
    this.feedFormCandidate.get('personalityFeedback')?.disable();
    this.feedFormCandidate.get('backgroundExperience')?.disable();
  }

  private enableRatingFields() {
    this.feedFormCandidate.get('communication')?.enable();
    this.feedFormCandidate.get('technicalAbilty')?.enable();
    this.feedFormCandidate.get('attitude')?.enable();
    this.feedFormCandidate.get('presentation')?.enable();
    this.feedFormCandidate.get('personalityFeedback')?.enable();
    this.feedFormCandidate.get('backgroundExperience')?.enable();
  }

  private submitInterviewerFeedback() {
    this.showSpinner.emit();
    this.candidateService.candidatefeedback(this.feedForm.getRawValue()).subscribe((res: any) => {
      this.hideSpinner.emit();
      if (res.success) {
        if (res.message) {
          this.notifyToast('success', 'Success', res.message);
        }
        sessionStorage.setItem('interviewer-feedback', JSON.stringify(this.feedForm.value));
        this.disableInterviewerFeedbackFields();
        setTimeout(() => {
          this.redirectAfterSuccess();
        }, 1500);
      } else {
        if (res.message) {
          this.notifyToast('error', 'Error', res.message);
        }
        if (this.isAlreadySubmittedMessage(res?.message)) {
          setTimeout(() => this.redirectAfterSuccess(), this.TOAST_LIFE_MS);
        }
      }
    }, (error: any) => {
      this.hideSpinner.emit();
      const msg = error?.error?.message || error?.message;
      if (msg) {
        this.notifyToast('error', 'Error', msg);
      }
    });
  }

  private submitCandidateFeedback() {
    let formDataToSend = { ...this.feedFormCandidate.getRawValue() };

    delete formDataToSend.evaluator;
    delete formDataToSend.jobseekerName;
    delete formDataToSend.date;
    delete formDataToSend.overallopinions;

    formDataToSend.createdDate = new Date();
    formDataToSend.modifiedBy = this.loginData?.user?.email || '';
    formDataToSend.isDeleted = false;

    if (!formDataToSend.token) {
      formDataToSend.token = this.token || this.queryParams?.[ 'token' ] || this.userService.getToken() || '';
    }

    if (!formDataToSend.interviewerID || formDataToSend.interviewerID === null) {
      formDataToSend.interviewerID = this.loginData?.userID || this.queryParams?.[ 'InterviewerID' ] || null;
    }

    if (formDataToSend.overallopinion && Array.isArray(formDataToSend.overallopinion)) {
      formDataToSend.overallopinion = formDataToSend.overallopinion[ 0 ] || '';
    }

    formDataToSend.personalityFeedback = formDataToSend.personalityFeedback || '';
    formDataToSend.skillsFeedback = formDataToSend.skillsFeedback || '';
    formDataToSend.overallopinion = formDataToSend.overallopinion || '';
    formDataToSend.backgroundExperience = formDataToSend.backgroundExperience || '';
    formDataToSend.token = formDataToSend.token || '';
    formDataToSend.modifiedBy = formDataToSend.modifiedBy || '';

    const fitAssessmentValue = this.feedFormCandidate.get('fitAssessment')?.value || 0;
    const selectedOption = this.fitAssessmentOptions.find(option => option.value === fitAssessmentValue);
    formDataToSend.fitAssessment = selectedOption?.backendValue || 'NoShow';

    this.showSpinner.emit();

    const hasLinkToken = !!(this.token || this.queryParams?.[ 'token' ]);
    const submit$ = hasLinkToken
      ? this.interviewerService.candidatefeedback(formDataToSend)
      : this.interviewerService.interviewerfeedback(formDataToSend);

    submit$.subscribe({
      next: (res: any) => {
        this.hideSpinner.emit();
        if (res.success) {
          sessionStorage.setItem('candidate-feedback', JSON.stringify(this.feedFormCandidate.value));
          this.disableCandidateFeedbackFields();
          if (res.message) {
            this.notifyToast('success', 'Success', res.message);
          }
          setTimeout(() => {
            this.redirectAfterSuccess();
          }, 1500);
        } else {
          if (res.message) {
            this.notifyToast('error', 'Error', res.message);
          }
          if (this.isAlreadySubmittedMessage(res?.message)) {
            setTimeout(() => this.redirectAfterSuccess(), this.TOAST_LIFE_MS);
          }
        }
      },
      error: (error: any) => {
        this.hideSpinner.emit();

        if (error.status === 401) {
          this.handleTokenExpiration();
        } else {
          const msg = error?.error?.message || error?.message;
          if (msg) {
            this.notifyToast('error', 'Error', msg);
          }
        }
      }
    });
  }

  private submitCandidateFeedbackForm() {
    let formDataToSend = {
      feedback: this.feedForm.get('feedback')?.value || '',
      interviewScheduleID: this.feedForm.get('interviewScheduleID')?.value,
      question: this.feedForm.get('question')?.value || '',
      rating: this.feedForm.get('rating')?.value,
      token: this.feedForm.get('token')?.value || '',
      experienceRating: this.feedForm.get('experienceRating')?.value,
      relevanceRating: this.feedForm.get('relevanceRating')?.value,
      interestLevel: this.feedForm.get('interestLevel')?.value,
      processSmoothness: this.feedForm.get('processSmoothness')?.value,
      improvements: this.feedForm.get('backgroundExperience')?.value || ''
    };

    this.showSpinner.emit();

    this.candidateService.candidatefeedback(formDataToSend).subscribe({
      next: (res: any) => {
        this.hideSpinner.emit();
        if (res.success) {
          sessionStorage.setItem('interviewer-feedback', JSON.stringify(this.feedForm.value));
          this.disableInterviewerFeedbackFields();
          if (res.message) {
            this.notifyToast('success', 'Success', res.message);
          }
          setTimeout(() => {
            this.redirectAfterSuccess();
          }, 1500);
        } else {
          if (res.message) {
            this.notifyToast('error', 'Error', res.message);
          }
          if (this.isAlreadySubmittedMessage(res?.message)) {
            setTimeout(() => this.redirectAfterSuccess(), this.TOAST_LIFE_MS);
          }
        }
      },
      error: (error: any) => {
        this.hideSpinner.emit();

        if (error.status === 401) {
          this.handleTokenExpiration();
        } else {
          const msg = error?.error?.message || error?.message;
          if (msg) {
            this.notifyToast('error', 'Error', msg);
          }
        }
      }
    });
  }

  disableCandidateFeedbackFields() {
    this.feedFormCandidate.get('overallopinions')?.disable();
    this.feedFormCandidate.get('communication')?.disable();
    this.feedFormCandidate.get('technicalAbilty')?.disable();
    this.feedFormCandidate.get('attitude')?.disable();
    this.feedFormCandidate.get('presentation')?.disable();
    this.feedFormCandidate.get('personalityFeedback')?.disable();
    this.feedFormCandidate.get('skillsFeedback')?.disable();
    this.feedFormCandidate.get('backgroundExperience')?.disable();
  }

  disableInterviewerFeedbackFields() {
    this.feedForm.get('question')?.disable();
    this.feedForm.get('feedback')?.disable();
    this.feedForm.get('rating')?.disable();
    this.feedForm.get('experienceRating')?.disable();
    this.feedForm.get('relevanceRating')?.disable();
    this.feedForm.get('interestLevel')?.disable();
    this.feedForm.get('processSmoothness')?.disable();
    this.feedForm.get('backgroundExperience')?.disable();
  }

  setDefaultRadio() {
    this.communicationRating = 0;
    this.technicalRating = 0;
    this.attitudeRating = 0;
    this.presentationRating = 0;

    this.feedFormCandidate.get('communication')?.setValue(null);
    this.feedFormCandidate.get('technicalAbilty')?.setValue(null);
    this.feedFormCandidate.get('attitude')?.setValue(null);
    this.feedFormCandidate.get('presentation')?.setValue(null);

    this.feedFormCandidate.get('fitAssessment')?.setValue(null);
  }

  setCommunicationRating(rating: number) {
    if (this.communicationRating === rating) {
      this.communicationRating = 0;
      this.feedFormCandidate.get('communication')?.setValue(null);
    } else {
      this.communicationRating = rating;
      this.feedFormCandidate.get('communication')?.setValue(rating);
    }
    this.feedFormCandidate.get('communication')?.markAsTouched();
  }

  setTechnicalRating(rating: number) {
    if (this.technicalRating === rating) {
      this.technicalRating = 0;
      this.feedFormCandidate.get('technicalAbilty')?.setValue(null);
    } else {
      this.technicalRating = rating;
      this.feedFormCandidate.get('technicalAbilty')?.setValue(rating);
    }
    this.feedFormCandidate.get('technicalAbilty')?.markAsTouched();
  }

  setAttitudeRating(rating: number) {
    if (this.attitudeRating === rating) {
      this.attitudeRating = 0;
      this.feedFormCandidate.get('attitude')?.setValue(null);
    } else {
      this.attitudeRating = rating;
      this.feedFormCandidate.get('attitude')?.setValue(rating);
    }
    this.feedFormCandidate.get('attitude')?.markAsTouched();
  }

  setPresentationRating(rating: number) {
    if (this.presentationRating === rating) {
      this.presentationRating = 0;
      this.feedFormCandidate.get('presentation')?.setValue(null);
    } else {
      this.presentationRating = rating;
      this.feedFormCandidate.get('presentation')?.setValue(rating);
    }
    this.feedFormCandidate.get('presentation')?.markAsTouched();
  }

  onFitSliderChange(event: any) {
    if (this.mode === 'view') {
      return;
    }

    const value = parseInt(event.target.value);
    this.feedFormCandidate.get('fitAssessment')?.setValue(value);
    this.feedFormCandidate.get('fitAssessment')?.markAsTouched();

    this.updateValidationBasedOnFitAssessment(value);

    const slider = event.target;

    if (this.interviewRoundType === 'special') {
      if (value === 0) {
        slider.style.background = '#E1E1E1';
      } else if (value === 1) {
        slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 25%, #E1E1E1 25%, #E1E1E1 100%)';
      } else if (value === 2) {
        slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 50%, #E1E1E1 50%, #E1E1E1 100%)';
      } else if (value === 3) {
        slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 75%, #E1E1E1 75%, #E1E1E1 100%)';
      } else if (value === 4) {
        slider.style.background = '#004D73';
      }
    } else {
      if (value === 0) {
        slider.style.background = '#E1E1E1';
      } else if (value === 1) {
        slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 33.33%, #E1E1E1 33.33%, #E1E1E1 100%)';
      } else if (value === 2) {
        slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 66.66%, #E1E1E1 66.66%, #E1E1E1 100%)';
      } else if (value === 3) {
        slider.style.background = '#004D73';
      }
    }
  }

  initializeSliderBackground() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const slider = document.getElementById('fitAssessmentSlider') as HTMLInputElement;
    if (slider) {
      const maxValue = this.interviewRoundType === 'special' ? 4 : 3;
      slider.max = maxValue.toString();

      const currentValue = this.feedFormCandidate.get('fitAssessment')?.value || 0;
      slider.value = currentValue.toString();
      if (this.interviewRoundType === 'special') {
        if (currentValue === 0) {
          slider.style.background = '#E1E1E1';
        } else if (currentValue === 1) {
          slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 25%, #E1E1E1 25%, #E1E1E1 100%)';
        } else if (currentValue === 2) {
          slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 50%, #E1E1E1 50%, #E1E1E1 100%)';
        } else if (currentValue === 3) {
          slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 75%, #E1E1E1 75%, #E1E1E1 100%)';
        } else if (currentValue === 4) {
          slider.style.background = '#004D73';
        }
      } else {
        if (currentValue === 0) {
          slider.style.background = '#E1E1E1';
        } else if (currentValue === 1) {
          slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 33.33%, #E1E1E1 33.33%, #E1E1E1 100%)';
        } else if (currentValue === 2) {
          slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 66.66%, #E1E1E1 66.66%, #E1E1E1 100%)';
        } else if (currentValue === 3) {
          slider.style.background = '#004D73';
        }
      }
    }
  }

  setInterviewRoundType(type: 'virtual' | 'special') {
    this.interviewRoundType = type;
  }

  setCandidateRating(rating: number) {
    if (this.feedForm.get('rating')?.value === rating) {
      this.feedForm.get('rating')?.setValue(null);
    } else {
      this.feedForm.get('rating')?.setValue(rating);
    }
  }

  setExperienceRating(rating: number) {
    if (this.feedForm.get('experienceRating')?.value === rating) {
      this.feedForm.get('experienceRating')?.setValue(null);
    } else {
      this.feedForm.get('experienceRating')?.setValue(rating);
    }
  }

  setRelevanceRating(rating: number) {
    if (this.feedForm.get('relevanceRating')?.value === rating) {
      this.feedForm.get('relevanceRating')?.setValue(null);
    } else {
      this.feedForm.get('relevanceRating')?.setValue(rating);
    }
  }

  onInterestSliderChange(event: any) {
    if (this.mode === 'view') {
      return;
    }

    const value = parseInt(event.target.value);
    this.feedForm.get('interestLevel')?.setValue(value);
    this.feedForm.get('interestLevel')?.markAsTouched();

    const slider = event.target;

    if (value === 0) {
      slider.style.background = '#E1E1E1';
    } else if (value === 1) {
      slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 25%, #E1E1E1 25%, #E1E1E1 100%)';
    } else if (value === 2) {
      slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 50%, #E1E1E1 50%, #E1E1E1 100%)';
    } else if (value === 3) {
      slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 75%, #E1E1E1 75%, #E1E1E1 100%)';
    } else if (value === 4) {
      slider.style.background = '#004D73';
    }
  }

  onSmoothnessSliderChange(event: any) {
    if (this.mode === 'view') {
      return;
    }

    const value = parseInt(event.target.value);
    this.feedForm.get('processSmoothness')?.setValue(value);
    this.feedForm.get('processSmoothness')?.markAsTouched();

    const slider = event.target;

    if (value === 0) {
      slider.style.background = '#E1E1E1';
    } else if (value === 1) {
      slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 25%, #E1E1E1 25%, #E1E1E1 100%)';
    } else if (value === 2) {
      slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 50%, #E1E1E1 50%, #E1E1E1 100%)';
    } else if (value === 3) {
      slider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 75%, #E1E1E1 75%, #E1E1E1 100%)';
    } else if (value === 4) {
      slider.style.background = '#004D73';
    }
  }

  initializeCandidateSlidersDefault() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const interestSlider = document.getElementById('interestSlider') as HTMLInputElement;
    if (interestSlider) {
      const currentValue = this.feedForm.get('interestLevel')?.value ?? 0;
      interestSlider.value = currentValue.toString();

      if (currentValue === 0) {
        interestSlider.style.background = '#E1E1E1';
      } else if (currentValue === 1) {
        interestSlider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 25%, #E1E1E1 25%, #E1E1E1 100%)';
      } else if (currentValue === 2) {
        interestSlider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 50%, #E1E1E1 50%, #E1E1E1 100%)';
      } else if (currentValue === 3) {
        interestSlider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 75%, #E1E1E1 75%, #E1E1E1 100%)';
      } else if (currentValue === 4) {
        interestSlider.style.background = '#004D73';
      }
    }

    const smoothnessSlider = document.getElementById('smoothnessSlider') as HTMLInputElement;
    if (smoothnessSlider) {
      const currentValue = this.feedForm.get('processSmoothness')?.value ?? 0;
      smoothnessSlider.value = currentValue.toString();

      if (currentValue === 0) {
        smoothnessSlider.style.background = '#E1E1E1';
      } else if (currentValue === 1) {
        smoothnessSlider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 25%, #E1E1E1 25%, #E1E1E1 100%)';
      } else if (currentValue === 2) {
        smoothnessSlider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 50%, #E1E1E1 50%, #E1E1E1 100%)';
      } else if (currentValue === 3) {
        smoothnessSlider.style.background = 'linear-gradient(to right, #004D73 0%, #004D73 75%, #E1E1E1 75%, #E1E1E1 100%)';
      } else if (currentValue === 4) {
        smoothnessSlider.style.background = '#004D73';
      }
    }
  }

  private initializeFormFromLocalStorageForEdit() {
    if (this.localStorageInterviewData) {
      if (this.userType.toLowerCase() === 'interviewer') {
        const evaluator = this.decodeName(this.queryParams[ 'InterviewerName' ]) || this.decodeName(this.localStorageInterviewData.interviewer) || this.getCurrentUserFullName() || '';
        const jobseekerName = this.decodeName(this.queryParams[ 'CandidateName' ]) || this.decodeName(this.localStorageInterviewData.candidate) || this.decodeName(this.localStorageInterviewData.jobseekerName) || '';
        const interviewerID = this.queryParams[ 'InterviewerID' ] ? Number(this.queryParams[ 'InterviewerID' ]) : (this.localStorageInterviewData.interviewerID || null);
        const candidateID = this.queryParams[ 'CandidateID' ] ? Number(this.queryParams[ 'CandidateID' ]) : (this.localStorageInterviewData.candidateID || null);
        const interviewScheduleID = this.queryParams[ 'InterviewScheduleID' ] ? Number(this.queryParams[ 'InterviewScheduleID' ]) : (this.localStorageInterviewData.interviewScheduleID || this.interviewId || null);

        // Set interview round type BEFORE converting fit assessment
        if (this.localStorageInterviewData.isSpecialRound !== undefined) {
          this.interviewRoundType = this.localStorageInterviewData.isSpecialRound ? 'special' : 'virtual';
        }

        // Convert fitAssessment string to numeric value
        const fitAssessmentValue = this.convertFitAssessmentToNumeric(this.localStorageInterviewData.fitAssessment);

        this.feedFormCandidate = this.formBuilder.group({
          interviewScheduleID: [ interviewScheduleID ],
          evaluator: [ evaluator ],
          jobseekerName: [ jobseekerName ],
          candidateID: [ candidateID ],
          date: [ this.getInterviewDate() ],
          overallopinions: [ this.localStorageInterviewData.overallopinion ? [ this.localStorageInterviewData.overallopinion ] : null ],
          overallopinion: [ this.localStorageInterviewData.overallopinion || null ],
          communication: [ this.localStorageInterviewData.communication || null, Validators.required ],
          technicalAbilty: [ this.localStorageInterviewData.technicalAbilty || null, Validators.required ],
          attitude: [ this.localStorageInterviewData.attitude || null, Validators.required ],
          presentation: [ this.localStorageInterviewData.presentation || null, Validators.required ],
          personalityFeedback: [ this.localStorageInterviewData.personalityFeedback || null ],
          skillsFeedback: [ this.localStorageInterviewData.skillsFeedback || null ],
          backgroundExperience: [ this.localStorageInterviewData.backgroundExperience || null, [ Validators.required, this.minLengthValidator.bind(this) ] ],
          fitAssessment: [ fitAssessmentValue || null, Validators.required ],
          isActive: true,
          isDeleted: false,
          token: [ this.token || '' ],
          interviewerID: [ interviewerID ]
        });

        this.communicationRating = this.localStorageInterviewData.communication || 0;
        this.technicalRating = this.localStorageInterviewData.technicalAbilty || 0;
        this.attitudeRating = this.localStorageInterviewData.attitude || 0;
        this.presentationRating = this.localStorageInterviewData.presentation || 0;
      } else {
        this.feedForm = this.formBuilder.group({
          question: [ this.localStorageInterviewData.question || null ],
          feedback: [ this.localStorageInterviewData.feedback || null ],
          rating: [ this.localStorageInterviewData.rating || null, Validators.required ],
          experienceRating: [ this.localStorageInterviewData.experienceRating || null, Validators.required ],
          relevanceRating: [ this.localStorageInterviewData.relevanceRating || null, Validators.required ],
          interestLevel: [ this.localStorageInterviewData.interestLevel || null, Validators.required ],
          processSmoothness: [ this.localStorageInterviewData.processSmoothness || null, Validators.required ],
          backgroundExperience: [ this.localStorageInterviewData.backgroundExperience || this.localStorageInterviewData.improvements || null, [ Validators.required, this.minLengthValidator.bind(this) ] ],
          interviewScheduleID: [ this.localStorageInterviewData.interviewScheduleID || this.interviewId || null ],
          token: [ this.token || '' ]
        });
        this.improvementsCharCount = this.feedForm.get('backgroundExperience')?.value?.length || 0;
      }

      setTimeout(() => {
        this.reinitializeSliders();
      }, 200);
    }
  }

  private initializeFormFromLocalStorage() {
    if (this.localStorageInterviewData) {
      if (this.userType.toLowerCase() === 'interviewer') {
        this.feedFormCandidate = this.formBuilder.group({
          interviewScheduleID: [ { value: this.localStorageInterviewData.interviewScheduleID || this.interviewId || null, disabled: true } ],
          evaluator: [ { value: this.decodeName(this.localStorageInterviewData.interviewer) || this.getCurrentUserFullName() || '', disabled: true } ],
          jobseekerName: [ { value: this.decodeName(this.localStorageInterviewData.candidate) || this.decodeName(this.localStorageInterviewData.jobseekerName) || '', disabled: true } ],
          candidateID: [ { value: this.localStorageInterviewData.candidateID || null, disabled: true } ],
          date: [ { value: this.getInterviewDate(), disabled: true } ],
          overallopinions: [ { value: this.localStorageInterviewData.overallopinion ? [ this.localStorageInterviewData.overallopinion ] : null, disabled: true } ],
          overallopinion: [ { value: this.localStorageInterviewData.overallopinion || null, disabled: true } ],
          communication: [ { value: this.localStorageInterviewData.communication || null, disabled: true } ],
          technicalAbilty: [ { value: this.localStorageInterviewData.technicalAbilty || null, disabled: true } ],
          attitude: [ { value: this.localStorageInterviewData.attitude || null, disabled: true } ],
          presentation: [ { value: this.localStorageInterviewData.presentation || null, disabled: true } ],
          personalityFeedback: [ { value: this.localStorageInterviewData.personalityFeedback || null, disabled: true } ],
          skillsFeedback: [ { value: this.localStorageInterviewData.skillsFeedback || null, disabled: true } ],
          backgroundExperience: [ { value: this.localStorageInterviewData.backgroundExperience || null, disabled: true } ],
          fitAssessment: [ { value: this.localStorageInterviewData.fitAssessment || null, disabled: true } ],
          isActive: [ { value: true, disabled: true } ],
          isDeleted: [ { value: false, disabled: true } ],
          token: [ { value: this.token || '', disabled: true } ],
          interviewerID: [ { value: this.localStorageInterviewData.interviewerID || null, disabled: true } ]
        });

        this.communicationRating = this.localStorageInterviewData.communication || 0;
        this.technicalRating = this.localStorageInterviewData.technicalAbilty || 0;
        this.attitudeRating = this.localStorageInterviewData.attitude || 0;
        this.presentationRating = this.localStorageInterviewData.presentation || 0;
      } else {
        this.feedForm = this.formBuilder.group({
          question: [ { value: this.localStorageInterviewData.question || null, disabled: true } ],
          feedback: [ { value: this.localStorageInterviewData.feedback || null, disabled: true } ],
          rating: [ { value: this.localStorageInterviewData.rating || null, disabled: true } ],
          experienceRating: [ { value: this.localStorageInterviewData.experienceRating || null, disabled: true } ],
          relevanceRating: [ { value: this.localStorageInterviewData.relevanceRating || null, disabled: true } ],
          interestLevel: [ { value: this.localStorageInterviewData.interestLevel || null, disabled: true } ],
          processSmoothness: [ { value: this.localStorageInterviewData.processSmoothness || null, disabled: true } ],
          improvements: [ { value: this.localStorageInterviewData.improvements || null, disabled: true } ],
          interviewScheduleID: [ { value: this.localStorageInterviewData.interviewScheduleID || this.interviewId || null, disabled: true } ],
          token: [ { value: this.token || '', disabled: true } ]
        });
      }

      setTimeout(() => {
        this.reinitializeSliders();
      }, 200);
    }
  }

  private validateFeedbackData(data: any, userType: 'interviewer' | 'candidate'): boolean {
    if (!data) {
      return false;
    }

    if (userType === 'interviewer') {
      // Check if we have at least some rating data
      const hasRatingData = data.communication !== undefined ||
        data.technicalAbilty !== undefined ||
        data.attitude !== undefined ||
        data.presentation !== undefined;

      if (!hasRatingData) {
        return false;
      }

      return true;
    } else {
      const requiredFields = [ 'interviewScheduleID', 'rating', 'feedback' ];
      const missingFields = requiredFields.filter(field => data[ field ] === undefined || data[ field ] === null);

      if (missingFields.length > 0) {
        return false;
      }
    }

    return true;
  }

  private handleViewModeFallback(userType: 'interviewer' | 'candidate') {
    if (this.localStorageInterviewData && Object.keys(this.localStorageInterviewData).length > 0) {
      this.initializeFormFromLocalStorage();
    } else {
      this.notifyToast('warn', 'No Data Available', 'No feedback data found. Please ensure the interview ID is correct and try again.');

      if (userType === 'interviewer') {
        this.initializeEmptyInterviewerForm();
      } else {
        this.initializeEmptyCandidateForm();
      }
    }
  }

  private initializeEmptyInterviewerForm() {
    this.feedFormCandidate = this.formBuilder.group({
      interviewScheduleID: [ { value: this.interviewId || null, disabled: true } ],
      evaluator: [ { value: this.getCurrentUserFullName() || 'N/A', disabled: true } ],
      jobseekerName: [ { value: 'N/A', disabled: true } ],
      candidateID: [ { value: null, disabled: true } ],
      date: [ { value: this.getInterviewDate(), disabled: true } ],
      overallopinions: [ { value: null, disabled: true } ],
      overallopinion: [ { value: null, disabled: true } ],
      communication: [ { value: null, disabled: true } ],
      technicalAbilty: [ { value: null, disabled: true } ],
      attitude: [ { value: null, disabled: true } ],
      presentation: [ { value: null, disabled: true } ],
      personalityFeedback: [ { value: null, disabled: true } ],
      skillsFeedback: [ { value: null, disabled: true } ],
      backgroundExperience: [ { value: null, disabled: true } ],
      fitAssessment: [ { value: null, disabled: true } ],
      isActive: [ { value: true, disabled: true } ],
      isDeleted: [ { value: false, disabled: true } ],
      token: [ { value: this.token || '', disabled: true } ],
      interviewerID: [ { value: null, disabled: true } ]
    });

    this.communicationRating = 0;
    this.technicalRating = 0;
    this.attitudeRating = 0;
    this.presentationRating = 0;
  }

  private initializeEmptyCandidateForm() {
    this.feedForm = this.formBuilder.group({
      question: [ { value: null, disabled: true } ],
      feedback: [ { value: null, disabled: true } ],
      rating: [ { value: null, disabled: true } ],
      experienceRating: [ { value: null, disabled: true } ],
      relevanceRating: [ { value: null, disabled: true } ],
      interestLevel: [ { value: null, disabled: true } ],
      processSmoothness: [ { value: null, disabled: true } ],
      improvements: [ { value: null, disabled: true } ],
      interviewScheduleID: [ { value: this.interviewId || null, disabled: true } ],
      token: [ { value: this.token || '', disabled: true } ]
    });
  }

  private populateInterviewerFormForView() {
    if (this.feedbackData) {
      try {
        this.feedFormCandidate = this.formBuilder.group({
          interviewScheduleID: [ { value: this.feedbackData.interviewScheduleID || this.interviewId || null, disabled: true } ],
          evaluator: [ { value: this.decodeName(this.feedbackData.interviewerName) || this.decodeName(this.feedbackData.evaluator) || this.getCurrentUserFullName() || '', disabled: true } ],
          jobseekerName: [ { value: this.decodeName(this.feedbackData.jobseekerName) || '', disabled: true } ],
          candidateID: [ { value: this.feedbackData.candidateID || null, disabled: true } ],
          date: [ { value: this.getInterviewDate(), disabled: true } ],
          overallopinions: [ { value: this.feedbackData.overallopinions || (this.feedbackData.overallopinion ? [ this.feedbackData.overallopinion ] : null), disabled: true } ],
          overallopinion: [ { value: this.feedbackData.overallopinion || null, disabled: true } ],
          communication: [ { value: this.feedbackData.communication || null, disabled: true } ],
          technicalAbilty: [ { value: this.feedbackData.technicalAbilty || null, disabled: true } ],
          attitude: [ { value: this.feedbackData.attitude || null, disabled: true } ],
          presentation: [ { value: this.feedbackData.presentation || null, disabled: true } ],
          personalityFeedback: [ { value: this.feedbackData.personalityFeedback || null, disabled: true } ],
          skillsFeedback: [ { value: this.feedbackData.skillsFeedback || null, disabled: true } ],
          backgroundExperience: [ { value: this.feedbackData.backgroundExperience || '', disabled: true } ],
          fitAssessment: [ { value: this.convertFitAssessmentToNumeric(this.feedbackData.fitAssessment), disabled: true } ],
          isActive: [ { value: true, disabled: true } ],
          isDeleted: [ { value: false, disabled: true } ],
          token: [ { value: this.token || '', disabled: true } ],
          interviewerID: [ { value: this.feedbackData.interviewerID || null, disabled: true } ]
        });

        // Set rating values for display
        this.communicationRating = this.feedbackData.communication || 0;
        this.technicalRating = this.feedbackData.technicalAbilty || 0;
        this.attitudeRating = this.feedbackData.attitude || 0;
        this.presentationRating = this.feedbackData.presentation || 0;

        // Set interview round type BEFORE converting fit assessment
        if (this.feedbackData.isSpecialRound !== undefined) {
          this.interviewRoundType = this.feedbackData.isSpecialRound ? 'special' : 'virtual';
        }

        // Convert fitAssessment string to numeric value
        const fitAssessmentValue = this.convertFitAssessmentToNumeric(this.feedbackData.fitAssessment);

        // Force form update to ensure values are properly set
        this.feedFormCandidate.patchValue({
          communication: this.feedbackData.communication || null,
          technicalAbilty: this.feedbackData.technicalAbilty || null,
          attitude: this.feedbackData.attitude || null,
          presentation: this.feedbackData.presentation || null,
          personalityFeedback: this.feedbackData.personalityFeedback || null,
          skillsFeedback: this.feedbackData.skillsFeedback || null,
          backgroundExperience: this.feedbackData.backgroundExperience || null,
          fitAssessment: fitAssessmentValue
        });

        this.disableCandidateFeedbackFields();
        this.feedFormCandidate.get('evaluator')?.disable();
        this.feedFormCandidate.get('jobseekerName')?.disable();
        this.feedFormCandidate.get('date')?.disable();

        setTimeout(() => {
          this.initializeSliderBackground();
        }, 100);

      } catch (error) {
        this.notifyToast('error', 'Form Error', 'Error populating interviewer feedback form');
      }
    } else {
      this.handleViewModeFallback('interviewer');
    }
  }

  private populateCandidateFormForView() {
    if (this.feedbackData) {
      try {
        this.feedForm = this.formBuilder.group({
          question: [ { value: this.feedbackData.question || null, disabled: true } ],
          backgroundExperience: [ { value: this.feedbackData.backgroundExperience || this.feedbackData.improvements || null, disabled: true } ],
          rating: [ { value: this.feedbackData.rating || null, disabled: true } ],
          experienceRating: [ { value: this.feedbackData.experienceRating || null, disabled: true } ],
          relevanceRating: [ { value: this.feedbackData.relevanceRating || null, disabled: true } ],
          interestLevel: [ { value: this.feedbackData.interestLevel || null, disabled: true } ],
          processSmoothness: [ { value: this.feedbackData.processSmoothness || null, disabled: true } ],
          interviewScheduleID: [ { value: this.feedbackData.interviewScheduleID || this.interviewId || null, disabled: true } ],
          token: [ { value: this.token || '', disabled: true } ]
        });
        setTimeout(() => {
          this.initializeCandidateSlidersDefault();
        }, 100);

      } catch (error) {
        this.notifyToast('error', 'Form Error', 'Error populating candidate feedback form');
      }
    } else {
      this.handleViewModeFallback('candidate');
    }
  }
  handleBack() {
    window.history.back();
  }

  private handleTokenExpiration() {
    const refreshToken = this.userService.getRefreshToken();

    if (refreshToken) {
      this.toastMessage.emit({
        severity: 'info',
        summary: 'Token Expired',
        detail: 'Refreshing your session...'
      });

      this.userService.getNewToken(refreshToken).subscribe({
        next: (res: any) => {
          if (res.success && res.data) {
            this.userService.saveToken(res.data);
            this.toastMessage.emit({
              severity: 'success',
              summary: 'Session Refreshed',
              detail: 'Please try submitting again.'
            });
          } else {
            this.handleTokenRefreshFailure();
          }
        },
        error: (error: any) => {
          this.handleTokenRefreshFailure();
        }
      });
    } else {
      this.handleTokenRefreshFailure();
    }
  }

  private handleTokenRefreshFailure() {
    this.toastMessage.emit({
      severity: 'error',
      summary: 'Session Expired',
      detail: 'Please login again to continue.'
    });

    this.userService.clearLoginUser();
    setTimeout(() => {
      window.location.href = '/login/company';
    }, 2000);
  }

  private redirectAfterSuccess() {
    const hasLinkToken = !!(this.token || this.queryParams?.[ 'token' ]);
    if (hasLinkToken) {
      this.router.navigate([ '/home' ]);
    } else {
      window.history.back();
    }
  }

  private notifyToast(severity: 'success' | 'info' | 'warn' | 'error', summary: string, detail: string, life: number = 6000) {
    this.toastMessage.emit({ severity, summary, detail, life });
    this.messageService.add({ severity, summary, detail, life });
  }

  private isAlreadySubmittedMessage(message?: string): boolean {
    return !!(message && message.toLowerCase().includes('already submitted'));
  }

  private convertFitAssessmentToNumeric(fitAssessment: string): number | null {
    if (!fitAssessment) {
      return null;
    }

    // Define the mapping for virtual interviews (matches backend enum exactly)
    const virtualMapping: { [ key: string ]: number } = {
      'NoShow': 0,
      'Reject': 1,
      'OnHold': 2,
      'Shortlist': 3
    };

    // Define the mapping for special interviews (matches backend enum exactly)
    const specialMapping: { [ key: string ]: number } = {
      'NoShow': 0,
      'Reject': 1,
      'OnHold': 2,
      'Shortlist': 3,
      'Onboard': 4
    };

    const mapping = this.interviewRoundType === 'special' ? specialMapping : virtualMapping;
    const numericValue = mapping[ fitAssessment ];
    return numericValue !== undefined ? numericValue : null;
  }

  // New methods for handling multiple interviewers
  private handleMultipleInterviewers() {
    if (this.localStorageInterviewData && this.localStorageInterviewData.multipleInterviewers) {
      this.multipleInterviewers = this.localStorageInterviewData.multipleInterviewers;
      this.showTabs = this.multipleInterviewers.length > 1;

      if (this.showTabs) {
        // Set the first interviewer's feedback as default
        this.feedbackData = this.multipleInterviewers[ 0 ];
      }
    }
  }

  onTabChange(index: number) {
    this.selectedInterviewerIndex = index;
    this.feedbackData = this.multipleInterviewers[ index ];

    // Re-populate the form with the selected interviewer's feedback
    if (this.userType.toLowerCase() === 'interviewer') {
      this.populateInterviewerFormForView();

      // Update rating values for display
      this.communicationRating = this.feedbackData.communication || 0;
      this.technicalRating = this.feedbackData.technicalAbilty || 0;
      this.attitudeRating = this.feedbackData.attitude || 0;
      this.presentationRating = this.feedbackData.presentation || 0;

      setTimeout(() => {
        this.reinitializeSliders();
      }, 200);
    }
  }

  getCurrentInterviewerName(): string {
    if (this.showTabs && this.multipleInterviewers.length > 0) {
      return this.decodeName(this.multipleInterviewers[ this.selectedInterviewerIndex ]?.interviewerName) || this.getCurrentUserFullName() || 'N/A';
    }
    return this.decodeName(this.feedbackData?.interviewerName) || this.getCurrentUserFullName() || 'N/A';
  }

  getCurrentInterviewerFeedback(): any {
    if (this.showTabs && this.multipleInterviewers.length > 0) {
      return this.multipleInterviewers[ this.selectedInterviewerIndex ];
    }
    return this.feedbackData;
  }

  private decodeName(name: string): string {
    if (!name) return name;
    return decodeURIComponent(name.replace(/\+/g, ' '));
  }

  private getCurrentUserFullName(): string {
    if (this.loginData?.user?.firstName && this.loginData?.user?.lastname) {
      const fullName = `${this.loginData.user.firstName} ${this.loginData.user.lastname}`;
      return fullName;
    }
    return '';
  }

  private getInterviewDate(): Date {
    // Try to get date from localStorage interview data first
    if (this.localStorageInterviewData?.inteviewDate) {
      return new Date(this.localStorageInterviewData.inteviewDate);
    }
    if (this.localStorageInterviewData?.date) {
      return new Date(this.localStorageInterviewData.date);
    }

    // Try to get date from feedback data
    if (this.feedbackData?.date) {
      return new Date(this.feedbackData.date);
    }
    if (this.feedbackData?.inteviewDate) {
      return new Date(this.feedbackData.inteviewDate);
    }

    // Try to get date from roomDetails
    if (this.roomDetails?.inteviewDate) {
      return new Date(this.roomDetails.inteviewDate);
    }
    if (this.roomDetails?.date) {
      return new Date(this.roomDetails.date);
    }

    // Try to get date from roomInfo (parsed from roomDetails.roomDetails)
    if (this.roomInfo?.inteviewDate) {
      return new Date(this.roomInfo.inteviewDate);
    }
    if (this.roomInfo?.date) {
      return new Date(this.roomInfo.date);
    }

    // Fallback to today's date only if no interview date is found
    return new Date();
  }

  onBackgroundExperienceChange(event: any): void {
    const value = event.target.value || '';
    if (this.userType.toLowerCase() === 'candidate') {
      this.improvementsCharCount = value.length;
    } else {
      this.backgroundExperienceCharCount = value.length;
    }
    this.updateTextareaValidation('backgroundExperience', value);
  }

  onImprovementsChange(event: any): void {
    const value = event.target.value || '';
    this.improvementsCharCount = value.length;
    this.updateTextareaValidation('improvements', value);
  }

  autoResize(event: any): void {
    const textarea = event.target;
    this.resizeTextarea(textarea);
  }

  private resizeTextarea(textarea: HTMLTextAreaElement): void {
    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const currentScrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
    const originalScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
    window.scrollTo(currentScrollLeft, currentScrollTop);
    document.documentElement.style.scrollBehavior = originalScrollBehavior;
  }
  private initializeTextareaHeights(): void {
    setTimeout(() => {
      const textareas = document.querySelectorAll('.feedback-textarea.auto-resize');
      textareas.forEach((textarea: any) => {
        this.resizeTextarea(textarea);
      });
    }, 100);
  }



  private updateTextareaValidation(fieldName: string, value: string): void {
    let control;
    if (fieldName === 'backgroundExperience') {
      if (this.userType.toLowerCase() === 'candidate') {
        control = this.feedForm.get('backgroundExperience');
      } else {
        control = this.feedFormCandidate.get('backgroundExperience');
      }
    } else {
      control = this.feedForm.get('improvements');
    }

    if (control) {
      const isValid = value.length >= this.MIN_CHAR_COUNT;
      control.clearValidators();
      if (isValid) {
        control.setValidators([ Validators.required ]);
      } else {
        control.setValidators([ Validators.required, this.minLengthValidator.bind(this) ]);
      }
      control.updateValueAndValidity();
    }
  }

  private minLengthValidator(control: any): { [ key: string ]: any } | null {
    const value = control.value || '';
    return value.length >= this.MIN_CHAR_COUNT ? null : { minLength: true };
  }

  getCharCountDisplay(fieldName: string): string {
    let count: number;
    if (fieldName === 'backgroundExperience') {
      count = this.userType.toLowerCase() === 'candidate' ? this.improvementsCharCount : this.backgroundExperienceCharCount;
    } else {
      count = this.improvementsCharCount;
    }
    return `${count} / ${this.MIN_CHAR_COUNT} Word limit`;
  }

  getCharCountColor(fieldName: string): string {
    let count: number;
    if (fieldName === 'backgroundExperience') {
      count = this.userType.toLowerCase() === 'candidate' ? this.improvementsCharCount : this.backgroundExperienceCharCount;
    } else {
      count = this.improvementsCharCount;
    }

    if (count === 0) {
      return '#797979';
    } else if (count < this.MIN_CHAR_COUNT) {
      return '#dc3545';
    } else {
      return '#797979';
    }
  }

  writeWithAI(): void {
    const interviewID = this.roomDetails?.interviewScheduleID ?? this.interviewId ?? this.feedFormCandidate.get('interviewScheduleID')?.value;
    if (interviewID == null || interviewID === '') {
      this.notifyToast('warn', 'Unable to Generate Feedback',
        'Interview ID is required. Please open this form with a valid interview to use Write with AI.');
      return;
    }

    this.isAILoading = true;
    this.showSpinner?.emit();

    this.commonService.getFeedbackPrompt(Number(interviewID)).subscribe({
      next: (response: any) => {
        this.isAILoading = false;
        this.hideSpinner?.emit();

        if (!response || response.success === false || (response.success !== undefined && !response.success)) {
          this.notifyToast('warn', 'Unable to Generate Feedback',
            'The meeting has not ended yet. Please end the meeting before generating AI feedback.');
          return;
        }

        const responseMessage = this.extractMessage(response);
        if (responseMessage?.toLowerCase().includes('error retrieving transcriptions: notfound')) {
          this.notifyToast('warn', 'Unable to Generate Feedback',
            'The meeting has not ended yet. Please end the meeting before generating AI feedback.');
          return;
        }

        const parsedResponse = this.parseAIResponse(response);
        if (!parsedResponse || Object.keys(parsedResponse).length === 0) {
          this.notifyToast('warn', 'Unable to Generate Feedback',
            'The meeting has not ended yet. Please end the meeting before generating AI feedback.');
          return;
        }

        const formattedResponse = this.formatAIResponse(parsedResponse);
        if (!formattedResponse?.trim()) {
          this.notifyToast('warn', 'Unable to Generate Feedback',
            'The meeting has not ended yet. Please end the meeting before generating AI feedback.');
          return;
        }

        this.feedFormCandidate.get('backgroundExperience')?.setValue(formattedResponse);
        this.backgroundExperienceCharCount = formattedResponse.length;
        this.updateTextareaValidation('backgroundExperience', formattedResponse);
      },
      error: (error: any) => {
        this.isAILoading = false;
        this.hideSpinner?.emit();
        const errorMessage = this.extractMessage(error);
        if (errorMessage?.toLowerCase().includes('error retrieving transcriptions: notfound')) {
          this.notifyToast('warn', 'Unable to Generate Feedback',
            'The meeting has not ended yet. Please end the meeting before generating AI feedback.');
        } else {
          this.notifyToast('warn', 'Unable to Generate Feedback',
            'The meeting has not ended yet. Please end the meeting before generating AI feedback.');
        }
      }
    });
  }

  private extractMessage(payload: any): string | null {
    if (!payload) return null;
    if (typeof payload === 'string') return payload;
    if (payload?.message && payload?.message !== payload) {
      const nested = this.extractMessage(payload.message);
      if (nested) return nested;
    }
    if (payload?.error && payload?.error !== payload) {
      const nested = this.extractMessage(payload.error);
      if (nested) return nested;
    }
    if (payload?.detail && payload?.detail !== payload) {
      const nested = this.extractMessage(payload.detail);
      if (nested) return nested;
    }
    if (payload?.statusText) return payload.statusText;
    if (payload?.status && payload?.status !== 200) return `${payload.status}`;
    try {
      return JSON.stringify(payload);
    } catch {
      return null;
    }
  }

  private parseAIResponse(response: any): any {
    if (!response) return null;
    if (typeof response === 'string') {
      try {
        return JSON.parse(response);
      } catch {
        return { overallEvaluation: { Message: response } };
      }
    }
    return response;
  }

  private formatAIResponse(response: any): string {
    if (!response) return '';

    const {
      strengthsObserved,
      areasForImprovement,
      overallEvaluation,
      finalRecommendation
    } = response;

    let formattedText = '';

    if (strengthsObserved && typeof strengthsObserved === 'object') {
      formattedText += 'STRENGTHS OBSERVED:\n';
      Object.entries(strengthsObserved).forEach(([ key, value ]) => {
        const formattedKey = String(key).replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        formattedText += `• ${formattedKey}: ${value}\n`;
      });
      formattedText += '\n';
    }

    if (areasForImprovement && typeof areasForImprovement === 'object') {
      formattedText += 'AREAS FOR IMPROVEMENT:\n';
      Object.entries(areasForImprovement).forEach(([ key, value ]) => {
        const formattedKey = String(key).replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        formattedText += `• ${formattedKey}: ${value}\n`;
      });
      formattedText += '\n';
    }

    if (overallEvaluation && typeof overallEvaluation === 'object') {
      formattedText += 'OVERALL EVALUATION:\n';
      Object.entries(overallEvaluation).forEach(([ key, value ]) => {
        const formattedKey = String(key).replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        formattedText += `• ${formattedKey}: ${value}\n`;
      });
      formattedText += '\n';
    }

    if (finalRecommendation && typeof finalRecommendation === 'object') {
      formattedText += 'FINAL RECOMMENDATION:\n';
      Object.entries(finalRecommendation).forEach(([ key, value ]) => {
        const formattedKey = String(key).replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        formattedText += `• ${formattedKey}: ${value}\n`;
      });
    }

    return formattedText.trim();
  }

  private initializeFitAssessmentOptions(): void {
    const isSpecialRound = this.interviewRoundType === 'special' ||
      this.isSpecRound ||
      this.localStorageInterviewData?.isSpecialRound ||
      this.queryParams?.[ 'IsSpecialRound' ] === 'true';

    if (isSpecialRound) {
      this.fitAssessmentOptions = [
        { value: 0, label: 'No Show', backendValue: 'NoShow' },
        { value: 1, label: 'Reject', backendValue: 'Reject' },
        { value: 2, label: 'On Hold', backendValue: 'OnHold' },
        { value: 3, label: 'Shortlist', backendValue: 'Shortlist' },
        { value: 4, label: 'Onboard', backendValue: 'Onboard' }
      ];
    } else {
      this.fitAssessmentOptions = [
        { value: 0, label: 'No Show', backendValue: 'NoShow' },
        { value: 1, label: 'Reject', backendValue: 'Reject' },
        { value: 2, label: 'On Hold', backendValue: 'OnHold' },
        { value: 3, label: 'Shortlist', backendValue: 'Shortlist' }
      ];
    }
  }

  onFitAssessmentChange(value: number): void {
    if (this.mode === 'view') {
      return;
    }

    this.feedFormCandidate.get('fitAssessment')?.setValue(value);
    this.feedFormCandidate.get('fitAssessment')?.markAsTouched();
    this.updateValidationBasedOnFitAssessment(value);
  }
}