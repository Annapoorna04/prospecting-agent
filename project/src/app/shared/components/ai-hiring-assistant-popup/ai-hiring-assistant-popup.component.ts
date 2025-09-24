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
  styleUrls: ['./ai-hiring-assistant-popup.component.scss']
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
  remoteWorkplaceCode: string = 'REMOTE';
  isLoading: boolean = false;

  constructor(
    private fb: FormBuilder,
    private store: Store<IAppState>,
    private postJobService: PostJobService,
    private router: Router
  ) {
    this.jobForm = this.fb.group({
      jobTitle: ['', Validators.required],
      yearsOfExperience: ['', Validators.required],
      location: [''],
      workMode: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadMasterData();
    // Show location field initially based on default work mode
    this.showLocationField = this.jobForm.get('workMode')?.value !== this.remoteWorkplaceCode;
    
    // Subscribe to form value changes to trigger validation
    this.jobForm.valueChanges.subscribe(() => {
      // Form values changed - this will trigger change detection for the button
    });
  }

  loadMasterData(): void {
    this.store.select(selectMasterData).subscribe((masterData) => {
      if (masterData) {
        // Load work mode options
        this.workModeOptions = this.postJobService.getWorkPlaceMasterData();
        
        
        // Set default work mode to the first Remote option if available
        const remoteOption = this.workModeOptions.find(option => 
          option.workplaceType?.toLowerCase().includes('remote')
        );
        if (remoteOption) {
          this.remoteWorkplaceCode = remoteOption.workplaceCode;
          this.jobForm.get('workMode')?.setValue(remoteOption.workplaceCode);
          this.showLocationField = false;
        }
        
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
      if (this.isFormValid()) {
        const formData = this.jobForm.value;
        const workMode = formData.workMode === 'REMOTE' ? 'remote' : 'onsite';
        const location = formData.workMode === 'REMOTE' ? '' : formData.location || '';
        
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
          this.router.navigate(['/company/jobs/post-job'], { 
            queryParams: { aiMode: 'true' } 
          });
          
          this.isLoading = false;
          this.closePopup();
        });
      },
      error: (error) => {
        // Fallback to manual job post
        this.router.navigate(['/company/jobs/post-job']);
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
    const cityName = event?.city || event?.name?.split('-')[0];
    this.jobForm.get('location')?.setValue(cityName);
  }

  onWorkModeChange(event: any): void {
    const workplaceCode = event?.workplaceCode;
    this.jobForm.get('workMode')?.setValue(workplaceCode);
    
    // Show location field only if work mode is not Remote
    this.showLocationField = workplaceCode !== this.remoteWorkplaceCode;
    
    // Clear location if switching to Remote
    if (workplaceCode === this.remoteWorkplaceCode) {
      this.jobForm.get('location')?.setValue('');
    }
    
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
            return countryData.countryID == stateTemp[0]?.countryID;
          });
          
          // Format as "CityName-StateName-CountryName"
          if (stateTemp[0] && countryTemp[0]) {
            this.locationOptions.push({
              id: cityData.cityID,
              name: `${cityData.cityName}-${stateTemp[0].stateName}-${countryTemp[0].countryName}`,
              city: cityData.cityName
            });
          }
        });
      }
    });
  }

  closePopup(): void {
    this.visible = false;
    this.visibleChange.emit(false);
  }

}
