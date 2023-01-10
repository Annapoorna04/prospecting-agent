import { NgModule } from '@angular/core';
import { CandidateComponent } from './candidate.component';
import { CandidateRoutingModule } from './candidate-routing.module';
import { SharedModule } from "../../shared/shared.module";
import { CandidateProfileComponent } from './candidate-profile/candidate-profile.component';
import { CreateCandidateProfileComponent } from './candidate-profile/create-candidate-profile/create-candidate-profile.component';
import { CandidateAccountVerificationComponent } from './candidate-profile/candidate-account-verification/candidate-account-verification.component';
import { CandidateVerifiedComponent } from './candidate-profile/candidate-verified/candidate-verified.component';
import { CandidateBasicDetailsComponent } from './candidate-profile/create-candidate-profile/basic-details/basic-details.component';
import { CandidateKeySkillsComponent } from './candidate-profile/create-candidate-profile/key-skills/key-skills.component';
import { CandidateEmploymentDetailsComponent } from './candidate-profile/create-candidate-profile/employment-details/employment-details.component';
import { CandidateInterviewPreferenceComponent } from './candidate-profile/create-candidate-profile/interview-preference/interview-preference.component';
import { CandidateBankDetailsComponent } from './candidate-profile/create-candidate-profile/bank-details/bank-details.component';
import { VerifyCandidateDocumentComponent } from './candidate-profile/candidate-account-verification/verify-document/verify-document.component';
import { VerifyCandidateIdentityComponent } from './candidate-profile/candidate-account-verification/verify-identity/verify-identity.component';
import { VerifyCandidateReferenceComponent } from './candidate-profile/candidate-account-verification/verify-reference/verify-reference.component';
import { CandidateDashboardComponent } from './candidate-dashboard/candidate-dashboard.component';



@NgModule({
    declarations: [
        CandidateComponent,
        CandidateProfileComponent,
        CreateCandidateProfileComponent,
        CandidateAccountVerificationComponent,
        CandidateVerifiedComponent,
        CandidateBasicDetailsComponent,
        CandidateKeySkillsComponent,
        CandidateEmploymentDetailsComponent,
        CandidateInterviewPreferenceComponent,
        CandidateBankDetailsComponent,
        VerifyCandidateDocumentComponent,
        VerifyCandidateIdentityComponent,
        VerifyCandidateReferenceComponent,
        CandidateDashboardComponent
    ],
    imports: [
        SharedModule,
        CandidateRoutingModule
    ]
})
export class CandidateModule { }
