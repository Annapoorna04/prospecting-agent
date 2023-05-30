import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { ICompanyCandidate } from '../models/company.model';
import { IInviteCandidateFormGroup } from '../../../shared/models/candidate.model';
import { CompanyService } from '../services/company.service';
import { environment } from 'src/environments/environment';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { ICompany } from 'src/app/core/interfaces/company';
import { LoadingSpinnerService } from 'src/app/shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
@Component({
  selector: 'hb-manage-candidates',
  templateUrl: './manage-candidates.component.html',
  styleUrls: ['./manage-candidates.component.scss']
})
export class ManageCandidatesComponent {

  constructor(private companyService: CompanyService, private fb: FormBuilder,private loadingService: LoadingSpinnerService,
    private toastService: MessageService, private store: Store<IAppState>) {}

  candidates: ICompanyCandidate[] = [];
  gridColumns: any = [];
  gridActions: any[] = [];
  inviteModalDisplay: boolean = false;
  inviteSuccessModal: boolean = false;
  currentCompany!: ICompany | null;
  inviteCandidateForm!: FormGroup<IInviteCandidateFormGroup>;

//  candidates: any[] = [
//     { CandidateName: 'Syamini Venugopal', EmailId: 'syamini.venugop...', mbno: '+91 8976543210', InterviewRound: '1', CurrentStatus: '', Skillset: 'HTML,CS...' },
//     { CandidateName: 'test User', EmailId: 'test@gma...', mbno: '+91 8976543210', InterviewRound: '2', CurrentStatus: '', Skillset: '' }
//   ];

  ngOnInit() {
    // this.companyService.getCandidates().subscribe(response => {
    //   this.candidates = [];
    // });

    this.store.select(selectCurrentCompany).subscribe((response: ICompany | null) => {
      this.currentCompany = response;
    })

    this.gridColumns = [
      { title: 'First Name', field: 'firstName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Last Name', field: 'lastName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Mobile No', field: 'mobile', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Email', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Status', field: 'status', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
    ];

    this.gridActions = [
      { text: 'View', action: 'VIEW', icon: 'pi pi-eye', classList: 'hb-action-icon hb-view-action' },
      { text: 'Edit', action: 'EDIT', icon: 'pi pi-file-edit', classList: 'hb-action-icon hb-edit-action' },
      { text: 'Delete', action: 'DELETE', icon: 'pi pi-trash', classList: 'hb-action-icon hb-danger-action' }
    ];

    this.inviteCandidateForm = this.companyService.inviteCandidateFormGroup();
    this.getAllInviteCandidate();
  }

  showinviteModal() {
    this.inviteModalDisplay = true;
  }

  handleActionEvents(event: any) {
    console.log('Active Event:', event);
  }

  onInvite() {  
    console.log('Invite Candidate Form:', this.inviteCandidateForm.value);
    const invitation = {
      companyId: this.currentCompany?.companyID,
      invitation: {
        ...this.inviteCandidateForm.value,
      }
    }; 
    this.loadingService.showLoading(); 
    this.companyService.inviteCandidate(invitation).subscribe(
      response => {
        console.log('Invite Response:', response);
        if (response.statusCode === 200) {
          this.toggleInviteCandidateModal();
          this.inviteSuccessModal = true;
        }
      },
      error => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'An error occurred while inviting the candidate.'
        });
      }
    );
  }

  toggleInviteCandidateModal() {
    this.inviteCandidateForm.reset();
    this.inviteModalDisplay = false;
  }

  toggleInviteSuccessModal() {
    this.inviteSuccessModal = false;
    this.getAllInviteCandidate();
  }

  getAllInviteCandidate(){
    this.companyService.getAllInviteCanditate(this.currentCompany?.companyID).subscribe(response => {
      console.log('Invite Response:', response);
      if(response.success == true){
        this.inviteSuccessModal = false;
        this.candidates = response.result;
      }
    })
  }

  images = {
    success: `${environment.imageSrc}/success.png`,
  }
}
