import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { take } from 'rxjs/operators';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { PostJobService } from '../../../features/company/job-post/post-job.service';
import { Router } from '@angular/router';
@Component({
  selector: 'hb-ai-hiring-assistant-popup',
  templateUrl: './ai-hiring-assistant-popup.component.html',
  styleUrls: [ './ai-hiring-assistant-popup.component.scss' ]
})
export class AiHiringAssistantPopupComponent implements OnInit {
  @Input() visible: boolean = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() continueWithAI = new EventEmitter<any>();
  @Output() addJobManually = new EventEmitter<void>();
  jobForm: FormGroup;
  freeFormPrompt: string = '';
  locationOptions: any[] = [];
  workModeOptions: any[] = [];
  showLocationField: boolean = false;
  remoteWorkplaceCode: number = 2; // Remote = 2 from workPlace enum
  isLoading: boolean = false;
  attemptedSubmit: boolean = false;
  constructor(
    private fb: FormBuilder,
    private store: Store<IAppState>,
    private postJobService: PostJobService,
    private router: Router
  ) {
    this.jobForm = this.fb.group({
      jobTitle: [ '', Validators.required ],
      yearsOfExperience: [ '', Validators.required ],
      location: [ '' ],
      workMode: [ 2, Validators.required ] // Default to Remote (2)
    });
  }
  ngOnInit(): void {
    // Set default work mode without checking master data
    this.jobForm.get('workMode')?.setValue(2); // Remote = 2
    this.showLocationField = false;
    
    this.loadMasterData();
    this.loadLocationOptions();
    // Subscribe to form value changes to trigger validation
    this.jobForm.valueChanges.subscribe(() => {
      // Form values changed - this will trigger change detection for the button
    });
  }
  loadMasterData(): void {
    // Load work mode options for dropdown
    this.workModeOptions = this.postJobService.getWorkPlaceMasterData();
    
    this.store.select(selectMasterData).subscribe((masterData) => {
      if (masterData) {
        // Load location options initially
        this.loadLocationOptions();
      }
    });
  }
  onContinueWithAI(): void {
    this.isLoading = true;
    if (this.freeFormPrompt.trim()) {
      // Use free-form prompt - call copilot API
      this.callCopilotAPI({
        jobDescription: this.freeFormPrompt.trim(),
        title: '',
        workMode: 'remote',
        location: '',
        yearsofExperience: 0
      });
    } else {
      // Use structured form data - call copilot API
      this.attemptedSubmit = true;
      if (this.isFormValid()) {
        const formData = this.jobForm.value;
        // Map workplace code to API format: Remote=2, Onsite=1, Hybrid=3, Others=4
        const workModeCode = formData.workMode || 2;
        const workMode = this.mapWorkModeCodeToApiFormat(workModeCode);
        const location = workModeCode === this.remoteWorkplaceCode ? '' : formData.location || '';
        this.callCopilotAPI({
          jobDescription: null,
          title: formData.jobTitle || '',
          workMode: workMode,
          location: location,
          yearsofExperience: parseInt(formData.yearsOfExperience || '0')
        });
      } else {
        this.isLoading = false;
      }
    }
  }
  private callCopilotAPI(payload: any): void {
    this.postJobService.getCopilotJobPost(payload).subscribe({
      next: (response) => {
        // Get master data for mapping
        this.store.select(selectMasterData).pipe(take(1)).subscribe((masterData) => {
          // Map the copilot response to job post form data
          const mappedJobData = this.postJobService.mapCopilotResponseToJobPostForm(response, masterData);
          // Store both original response and mapped data
          sessionStorage.setItem('copilotJobData', JSON.stringify(response));
          sessionStorage.setItem('mappedJobData', JSON.stringify(mappedJobData));
          // Navigate to job post with AI mode
          this.router.navigate([ '/company/jobs/post-job' ], {
            queryParams: { aiMode: 'true' }
          });
          this.isLoading = false;
          this.closePopup();
        });
      },
      error: (error) => {
        // Fallback to manual job post
        this.router.navigate([ '/company/jobs/post-job' ]);
        this.isLoading = false;
        this.closePopup();
      }
    });
  }
  canContinueWithAI(): boolean {
    // Disable if loading
    if (this.isLoading) {
      return false;
    }
    // Enable if free-form prompt has text
    if (this.freeFormPrompt.trim()) {
      return true;
    }
    // Enable if job title is typed (regardless of other fields)
    const jobTitle = this.jobForm.get('jobTitle')?.value;
    if (jobTitle && jobTitle.trim()) {
      return true;
    }
    return false;
  }
  showLocationRequiredError(): boolean {
    if (!this.showLocationField) return false;
    const location = this.jobForm.get('location')?.value;
    const isEmpty = !location || (typeof location === 'string' && !location.trim());
    return this.attemptedSubmit && isEmpty;
  }

  isFormValid(): boolean {
    const jobTitle = this.jobForm.get('jobTitle')?.value;
    const yearsOfExperience = this.jobForm.get('yearsOfExperience')?.value;
    const workMode = this.jobForm.get('workMode')?.value;
    const location = this.jobForm.get('location')?.value;
    // Check if required fields have values
    const hasJobTitle = !!(jobTitle && jobTitle.trim());
    const hasYearsOfExperience = !!(yearsOfExperience && yearsOfExperience !== '');
    const hasWorkMode = !!(workMode && workMode !== '');
    // Location is required only if work mode is not Remote
    if (workMode !== this.remoteWorkplaceCode) {
      const hasLocation = !!(location && location !== '');
      return hasJobTitle && hasYearsOfExperience && hasWorkMode && hasLocation;
    }
    return hasJobTitle && hasYearsOfExperience && hasWorkMode;
  }
  onAddJobManually(): void {
    this.addJobManually.emit();
    this.closePopup();
  }
  onLocationChange(event: any): void {
    // Store the city name instead of city ID
    const cityName = event?.city || event?.name?.split('-')[ 0 ];
    this.jobForm.get('location')?.setValue(cityName);
  }
  onWorkModeChange(event: any): void {
    const workplaceCode = event?.workplaceCode;
    this.jobForm.get('workMode')?.setValue(workplaceCode);
    // Show location field only if work mode is not Remote
    this.showLocationField = workplaceCode !== this.remoteWorkplaceCode;
    const locationControl = this.jobForm.get('location');
    if (this.showLocationField) {
      locationControl?.setValidators(Validators.required);
    } else {
      locationControl?.clearValidators();
      locationControl?.setValue('');
    }
    locationControl?.updateValueAndValidity();
    // Load location options when work mode changes (only when needed)
    if (workplaceCode !== this.remoteWorkplaceCode) {
      this.loadLocationOptions();
    }
  }
  private loadLocationOptions(): void {
    this.store.select(selectMasterData).subscribe((masterData) => {
      if (masterData) {
        this.locationOptions = [];
        masterData.cities?.forEach((cityData: any) => {
          // Find the state for this city
          const stateTemp = masterData.states?.filter((stateData: any) => {
            return stateData.stateID == cityData.stateID;
          });
          // Find the country for this state
          const countryTemp = masterData.countries?.filter((countryData: any) => {
            return countryData.countryID == stateTemp[ 0 ]?.countryID;
          });
          // Format as "CityName-StateName-CountryName"
          if (stateTemp[ 0 ] && countryTemp[ 0 ]) {
            this.locationOptions.push({
              id: cityData.cityID,
              name: `${cityData.cityName}-${stateTemp[ 0 ].stateName}-${countryTemp[ 0 ].countryName}`,
              city: cityData.cityName
            });
          }
        });
      }
    });
  }
  closePopup(): void {
    this.visible = false;
    this.attemptedSubmit = false;
    this.visibleChange.emit(false);
  }

  /**
   * Maps workplace code to API format string
   * Remote=2 -> 'remote', Onsite=1 -> 'onsite', Hybrid=3 -> 'hybrid', Others=4 -> 'others'
   */
  private mapWorkModeCodeToApiFormat(workplaceCode: number): string {
    switch (workplaceCode) {
      case 1:
        return 'onsite';
      case 2:
        return 'remote';
      case 3:
        return 'hybrid';
      case 4:
        return 'others';
      default:
        return 'remote';
    }
  }
}
