import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';
import { MessageService } from 'primeng/api';
import { CommonModule } from '@angular/common';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { Store } from '@ngrx/store';
import { setCurrentSessionAction } from '../../../core/store/core.actions';
import { CandidateService } from '../services/candidate.service';
import { InterviewerService } from '../../interviewer/interviewer.service';
import { IAppState } from '../../../core/store/core.state';

@Component({
  selector: 'hb-linkedin-callback',
  standalone: true,
  imports: [CommonModule, ProgressSpinnerModule],
  templateUrl: './linkedin-callback.component.html',
  styleUrl: './linkedin-callback.component.scss'
})
export class LinkedinCallbackComponent {
  isLoading = true;

  constructor(
    private route: ActivatedRoute,
    private userService: UserService,
    private router: Router,
    private toastService: MessageService,
    private store: Store<IAppState>,
    private candidateService: CandidateService,
    private interviewerService: InterviewerService
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const code = params['code'];
      const error = params['error'];
      const userType = localStorage.getItem('linkedinLoginUserType') || 'CANDIDATE';
  
      if (error || !code) {
        this.isLoading = false;
        if (error === 'user_cancelled_login') {
          this.toastService.add({
            severity: 'info',
            summary: 'Login Cancelled',
            detail: 'LinkedIn login was cancelled.'
          });
        }
        this.router.navigate(['/home']);
        return;
      }
  
      this.userService.exchangeLinkedInCode(code, userType as 'CANDIDATE' | 'INTERVIEWER').subscribe({
        next: (res) => {
          this.isLoading = false;
  
          if (res?.success && res?.statusCode === 200 && res?.data?.user?.userID) {
            const roleName = res?.data?.roles?.[0]?.roleName;
  
            const loginData = {
              ...res,
              user: res.data.user,
              token: res.data.token,
              refreshToken: res.data.refreshToken,
              userDetail: res.data.userDetail || {},
              userEmployments: res.data.userEmployments || [],
              roles: res.data.roles || [],
              email: res.data.email,
              userType: res.data.userType || [],
              isKYC: res.data.isKYC ?? false,
              isPaymentDoneForIDVerification: res.data.isPaymentDoneForIDVerification ?? false,
              isEmailConfirmed: res.data.isEmailConfirmed ?? false,
              isTemporaryPassword: res.data.isTemporaryPassword ?? false,
              educations: res.data.educations || []
            };
  
            localStorage.setItem('loginData', JSON.stringify(loginData));
            this.userService.saveToken(loginData.token);
            this.userService.setLoginUser(loginData.email);
  
            if (roleName === 'CANDIDATE') {
              this.store.dispatch(setCurrentSessionAction({ session: 'candidate' }));
              this.router.navigate(['/jobseeker/candidate-dashboard']);
            } else if (roleName === 'INTERVIEWER' || roleName === 'EXTERNAL_INTERVIEWER') {
              this.store.dispatch(setCurrentSessionAction({ session: 'interviewer' }));
              this.interviewerService.initializeVariables();
              this.router.navigate(['/interviewer/dashboard']);
            } else {
              this.toastService.add({
                severity: 'error',
                summary: 'Login Error',
                detail: 'Unsupported user role.',
              });
              this.router.navigate(['/login']);
            }
          } else {
            this.router.navigate(['/login']);
          }
        },
        error: () => {
          this.isLoading = false;
          this.toastService.add({
            severity: 'error',
            summary: 'Login Failed',
            detail: 'LinkedIn login failed.'
          });
          this.router.navigate(['/login']);
        }
      });
    });
  } 
}