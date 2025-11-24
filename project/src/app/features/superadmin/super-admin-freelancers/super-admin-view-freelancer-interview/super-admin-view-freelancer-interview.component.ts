import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';

interface FreelancerProfile {
    userID: number;
    userProfileID: number;
    firstName: string;
    lastName: string;
    email: string;
    mobile?: string;
    phone?: string;
    profilePhoto?: string;
    containerName?: string;
    jobTitle?: string;
    professionalSummary?: string;
    overallExperience?: number;
    approvalFlowStatus?: string;
    isVerified: boolean;
    isActive: boolean;
    registrationDate?: Date;
    lastModifiedDate?: Date;
}

interface UserSkill {
    userSkillID: number;
    skillID: number;
    skillName: string;
    yearsOfExperience?: number;
    isPrimary: boolean;
}

interface InterviewSchedule {
    interviewScheduleID: number;
    title: string;
    inteviewDate: Date;
    startTime?: string;
    endTime?: string;
    status: string;
    currentRound?: number;
    createdDate?: Date;
    modifiedDate?: Date;
}

interface BotInterviewResult {
    botInterviewResultID: number;
    interviewScheduleID: number;
    totalMarks: number;
    obtainedMarks: number;
    passingMarks: number;
    isPassed: boolean;
    startTime?: Date;
    endTime?: Date;
    timeTaken?: string;
    createdDate?: Date;
}

interface StatusTimeline {
    status: string;
    timestamp: Date;
    triggeredBy?: string;
    notes?: string;
}

interface FreelancerInterviewDetails {
    freelancerProfile: FreelancerProfile;
    skills: UserSkill[];
    interviews: InterviewSchedule[];
    currentInterviewResult?: BotInterviewResult;
    statusTimeline: StatusTimeline[];
}

@Component({
    selector: 'hb-super-admin-view-freelancer-interview',
    templateUrl: './super-admin-view-freelancer-interview.component.html',
    styleUrls: ['./super-admin-view-freelancer-interview.component.scss']
})
export class SuperAdminViewFreelancerInterviewComponent implements OnInit {

    userID!: number;
    interviewDetails: FreelancerInterviewDetails | null = null;
    loading: boolean = false;
    activeTab: number = 0; // 0: Overview, 1: Interview Results, 2: Timeline

    images = {
        dummy: `/assets/app-images/dummy-user.png`,
        nodata: `/assets/app-images/nodata.png`,
    };

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private superAdminService: SuperAdminServiceService,
        private messageService: MessageService,
        private loadingService: LoadingSpinnerService
    ) { }

    ngOnInit(): void {
        this.route.params.subscribe(params => {
            this.userID = +params['userID'];
            if (this.userID) {
                this.loadFreelancerInterviewDetails();
            }
        });
    }

    loadFreelancerInterviewDetails(): void {
        this.loading = true;
        this.loadingService.showLoading();

        this.superAdminService.getFreelancerInterviewDetails(this.userID).subscribe({
            next: (response: any) => {
                this.loading = false;
                this.loadingService.hideLoading();

                if (response.isSuccess && response.data) {
                    this.interviewDetails = response.data;
                } else {
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Error',
                        detail: response.message || 'Failed to load freelancer interview details'
                    });
                }
            },
            error: (error) => {
                this.loading = false;
                this.loadingService.hideLoading();
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: 'Failed to load freelancer interview details'
                });
                console.error('Error loading freelancer interview details:', error);
            }
        });
    }

    getProfileImage(): string {
        if (this.interviewDetails?.freelancerProfile?.profilePhoto &&
            this.interviewDetails?.freelancerProfile?.containerName) {
            return `${this.interviewDetails.freelancerProfile.containerName}/${this.interviewDetails.freelancerProfile.profilePhoto}`;
        }
        return this.images.dummy;
    }

    getStatusClass(status: string): string {
        const statusMap: { [key: string]: string } = {
            'Registered': 'status-registered',
            'Email Verified': 'status-verified',
            'Bot Interview Scheduled': 'status-scheduled',
            'Interview Started': 'status-in-progress',
            'Bot Interview Passed': 'status-passed',
            'Bot Interview Failed': 'status-failed',
            'Approved': 'status-approved',
            'Rejected': 'status-rejected',
            'FreelancerRegistered': 'status-registered',
            'EbotInterviewScheduled': 'status-scheduled',
            'EbotInterviewPassed': 'status-passed',
            'EbotInterviewFailed': 'status-failed',
            'ApprovalPending': 'status-pending',
            'Completed': 'status-completed'
        };
        return statusMap[status] || 'status-default';
    }

    getScorePercentage(): number {
        if (!this.interviewDetails?.currentInterviewResult) return 0;
        const result = this.interviewDetails.currentInterviewResult;
        return (result.obtainedMarks / result.totalMarks) * 100;
    }

    getScoreClass(): string {
        const percentage = this.getScorePercentage();
        if (percentage >= 80) return 'score-excellent';
        if (percentage >= 60) return 'score-good';
        if (percentage >= 40) return 'score-average';
        return 'score-poor';
    }

    formatDate(date: Date | string | undefined): string {
        if (!date) return 'N/A';
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    formatDuration(duration: string | undefined): string {
        if (!duration) return 'N/A';
        return duration;
    }

    goBack(): void {
        this.router.navigate(['/superadmin/freelancers']);
    }

    changeTab(tabIndex: number): void {
        this.activeTab = tabIndex;
    }
}
