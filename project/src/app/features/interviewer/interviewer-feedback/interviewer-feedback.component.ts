import { Component, EventEmitter, Inject, Input, OnDestroy, OnInit, Output, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { SharedModule } from "../../../shared/shared.module";
import { FormGroup } from '@angular/forms';
import { CheckboxChangeEvent } from 'primeng/checkbox';
import { FormBuilder, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { InterviewerService } from '../interviewer.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { ActivatedRoute, Router } from '@angular/router';


@Component({
  selector: 'hb-interviewer-feedback',

  templateUrl: './interviewer-feedback.component.html',
  styleUrl: './interviewer-feedback.component.scss',

})
export class InterviewerFeedbackComponent implements OnInit, OnDestroy{
  @Input() userType: string = '';
  @Input() hideCandelButton: boolean = false;
  loginData: any;
  interviewId: number | null = null;
  feedFormInterview: FormGroup = new FormGroup({});
  localStorageInterviewData:any = [];
  categories = [{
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
  }]
  masterService: any;
  roomInfo: any | undefined;
  token: any;

  isSpecRound : boolean = false;

  constructor(
    private formBuilder: FormBuilder,
    private interviewerService :InterviewerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private toastMessage:MessageService,
    private loadingService: LoadingSpinnerService,
    private userService: UserService,
    private route: ActivatedRoute,
    private router: Router,
  ) {
      this.feedFormInterview = this.formBuilder.group({
        interviewScheduleID: [null],
        evaluator: [{value:'', disabled: true }],
        jobseekerName: [{value:'', disabled: true }],
        candidateID: [null],
        createdDate: [{value:new Date(),disabled: true}],
        modifiedBy: [{value:new Date(),disabled: true}],
        overallopinion: [null, Validators.required],
        communication: [null, Validators.required],
        technicalAbilty: [null, Validators.required],
        attitude: [null, Validators.required],
        presentation: [null, Validators.required],
        personalityFeedback: [null, Validators.required],
        skillsFeedback: [null],
        isActive: true,
        isDeleted: false,
        token: [''],
        interviewerID: [null]
      })
   }

  ngOnInit(): void {
    this.loginData = this.userService.getLoginData();
  
   
    this.route.paramMap.subscribe((params: any) => {
      if (params?.params?.id) {
        this.interviewId = params.params.id;
      }
    });
  
    
    this.route.queryParams.subscribe((params: any) => {
      this.token = params['token'];
      if (this.token) {
        this.isSpecRound = params['IsSpecialRound'] === 'true';
        this.feedFormInterview.patchValue({
          evaluator: params['InterviewerName'] || '',
          jobseekerName: params['CandidateName'] || '',
          createdDate: new Date(),
          modifiedBy: '',
          interviewerID: Number(params['InterviewerID']) || 0,
          candidateID: Number(params['CandidateID']) || 0,
          interviewScheduleID: Number(params['InterviewScheduleID']) || 0,
          token: this.token
        });
      }
    });
    if (isPlatformBrowser(this.platformId)) {
      const localDataRaw = localStorage.getItem('interviewFeedDefaultValue');
      if (localDataRaw) {
        this.localStorageInterviewData = JSON.parse(localDataRaw);
  
        
        this.isSpecRound = this.localStorageInterviewData?.isSpecialRound || false;
        this.feedFormInterview.patchValue({
          evaluator: this.localStorageInterviewData.interviewer || '',
          jobseekerName: this.localStorageInterviewData.candidate || '',
          createdDate: new Date(this.localStorageInterviewData.inteviewDate) || '',
          modifiedBy: this.loginData?.user?.email || '',
          interviewerID: this.localStorageInterviewData.interviewerID || '',
          candidateID: this.localStorageInterviewData.candidateID || '',
          interviewScheduleID: this.localStorageInterviewData.interviewScheduleID || ''
        });
      }
    }
  }
  
  onBack() {
    const firstPathSegment = this.router.url.split('/')[1]; // 'company' or 'interviewer'
  
    if (firstPathSegment === 'interviewer') {
      this.router.navigateByUrl('interviewer/interviews');
    } else {
      this.router.navigateByUrl('company/interviews');
    }
  }
  
  

  agree(event: any) {
    this.feedFormInterview.patchValue({
      overallopinion: [event ? 'Agree' : '']
    })
        this.enableRatingFields();
  }

swAgree(event: any) {
  this.feedFormInterview.patchValue({
    overallopinion: [event ? 'Somewhat Agree' : '']
  })
      this.enableRatingFields();
}

neutral(event: any) {
  this.feedFormInterview.patchValue({
    overallopinion: [event ? 'Neutral' : '']
  })
      this.enableRatingFields();
}

swDisagree(event: any) {
  this.feedFormInterview.patchValue({
    overallopinion: [event ? 'Somewhat Disagree' : '']
  })
      this.enableRatingFields();
}

disagree(event: any) {
  this.feedFormInterview.patchValue({
    overallopinion: [event ? 'Disagree' : '']
  })
      this.enableRatingFields();
}


select(event: any) {
  this.feedFormInterview.patchValue({
    overallopinion: [event ? 'Shortlisted' : '']
  })
      this.enableRatingFields();
}

reject(event: any) {
  this.feedFormInterview.patchValue({
    overallopinion: [event ? 'Rejected' : '']
  })
      this.enableRatingFields();
}

onhold(event: any) {
  this.feedFormInterview.patchValue({
    overallopinion: [event ? 'Onhold' : '']
  })
      this.enableRatingFields();
}
onboard(event: any) {
  this.feedFormInterview.patchValue({
    overallopinion: [event ? 'Onboard' : '']
  })
      this.enableRatingFields();
}
noShow(event: any) {
    // When checked - set No Show and disable other fields
    this.feedFormInterview.patchValue({
      overallopinion: [event ? 'No Show' : ''],
      communication: 0,
      technicalAbilty: 0,
      attitude: 0,
      presentation: 0,
      personalityFeedback: ''
    });
    
    this.disableRatingFields();
}

// Helper methods
private disableRatingFields() {
  this.feedFormInterview.get('communication')?.disable();
  this.feedFormInterview.get('technicalAbilty')?.disable();
  this.feedFormInterview.get('attitude')?.disable();
  this.feedFormInterview.get('presentation')?.disable();
  this.feedFormInterview.get('personalityFeedback')?.disable();
}

private enableRatingFields() {
  this.feedFormInterview.get('communication')?.enable();
  this.feedFormInterview.get('technicalAbilty')?.enable();
  this.feedFormInterview.get('attitude')?.enable();
  this.feedFormInterview.get('presentation')?.enable();
  this.feedFormInterview.get('personalityFeedback')?.enable();
}

onFeedbackInterviewSubmit() {
  if (!this.feedFormInterview.valid) {
    this.toastMessage.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Please fill all the fields.'
    })
    return;
  }
  this.feedFormInterview.patchValue({
    overallopinion: this.feedFormInterview.get('overallopinion')?.value[0]
  });
  let formDataToSend = { ...this.feedFormInterview.getRawValue() };

  delete formDataToSend.evaluator;
  delete formDataToSend.jobseekerName;

if (this.token) {
  formDataToSend.token = this.token
  this.interviewerService.candidatefeedback(formDataToSend).subscribe((res: any) => {
    if (res.success) {
      this.loadingService.hideLoading();
      this.toastMessage.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Candidate feedback recorded successfully.'
      })
      this.onBack();
    } else {
      this.loadingService.hideLoading();
      this.toastMessage.add({
        severity: 'error',
        summary: 'Error - Interview Feedback',
        detail: 'Candidate feedback failed.'

      })
    }
  }, (error: any) => {
    this.loadingService.hideLoading();
    this.toastMessage.add({
      severity: 'error',
      summary: 'Error - Interview Feedback',
      detail: this.userService.getErrorMassage()

    })
  })
} else {
  console.log("submitting from old api")

  this.interviewerService.interviewerfeedback(formDataToSend).subscribe((res: any) => {
    if (res.success) {
      this.loadingService.hideLoading();
        this.toastMessage.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Candidate feedback recorded successfully.'
        })
      this.onBack();
    } else {
      this.loadingService.hideLoading();
      this.toastMessage.add({
        severity: 'error',
        summary: 'Error - Interview Feedback',
        detail: 'Candidate feedback failed.'

      })
    }
  }, (error: any) => {
    this.loadingService.hideLoading();
    this.toastMessage.add({
      severity: 'error',
      summary: 'Error - Interview Feedback',
      detail: this.userService.getErrorMassage()

    })
  })
  }
 }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId) && localStorage.getItem('interviewFeedDefaultValue')) {
      localStorage.removeItem('interviewFeedDefaultValue');
    }
  }
}