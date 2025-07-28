import { Injectable } from '@angular/core';
import { FormArray, FormGroup } from '@angular/forms';
import { JobPostService } from '../features/company/job-post/job-post.service';
import { CommonService } from './services/common.service';
import { LoadingSpinnerService } from './services/loading-spinner.service';
import { Store } from '@ngrx/store';
import { PostJobService } from '../features/company/job-post/post-job.service';
import { loadMasterDataAction } from '../core/store/master-data/master-data.actions';
import { ISkill } from './models/master-data.model';
import { MessageService } from 'primeng/api';

@Injectable({
  providedIn: 'root'
})
export class NewSkillUtilService {
  masterData: any;

  constructor(
    private jobPostService: PostJobService,
    private commonService: CommonService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService,
    private store: Store
  ) {}

  async addNewSkill(
    searchedSkill: string,
    formIndex: number,
    formArray: FormArray,
    loginData: any
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!searchedSkill?.trim()) return resolve();

      const payload = {
        skillName: searchedSkill.trim(),
        skillCategoryID: 0,
        createdBy: loginData?.email || 'system',
      };

      this.loadingService.showLoading();

      this.jobPostService.getAddSkill(payload).subscribe({
        next: (response) => {
          if (response?.success) {
            this.commonService.getMasterData().subscribe({
              next: (masterData) => {
                this.store.dispatch(loadMasterDataAction({ masterData }));
                this.loadingService.hideLoading();

                // Update the masterData property in the service
                this.masterData = masterData;

                setTimeout(() => {
                  let localState: any = localStorage.getItem('hiperbrains-state');
                  if (localState) localState = JSON.parse(localState);
                  const updatedSkills = localState?.core?.masterData?.skills || [];

                  const matchedSkill = updatedSkills.find(
                    (e: any) =>
                      e?.skillName?.trim().toLowerCase() === searchedSkill.trim().toLowerCase()
                  );

                  if (!matchedSkill) {
                    this.toastService.add({
                      severity: 'error',
                      summary: 'Error',
                      detail: 'Skill not found in updated master data.',
                    });
                    return reject();
                  }

                  const newSkill: ISkill = {
                    skillID: matchedSkill.skillID,
                    skillName: matchedSkill.skillName,
                    createdBy: loginData?.email || 'system',
                    createdDate: new Date().toISOString(),
                    modifiedBy: loginData?.email || 'system',
                    modifiedDate: new Date().toISOString(),
                    isActive: true,
                    isDeleted: false,
                  };

                  const formControlGroup = formArray.at(formIndex) as FormGroup;

                  if (formControlGroup) {
                    formControlGroup.get('skillID')?.setValue(newSkill.skillID);
                    formControlGroup.get('userSkillID')?.setValue(0);
                    formControlGroup.get('userProfileID')?.setValue(loginData?.userDetail?.userProfileID);
                    formControlGroup.get('isPrimary')?.setValue(true);
                  }

                  resolve();
                }, 300);
              },
              error: () => {
                this.loadingService.hideLoading();
                this.toastService.add({
                  severity: 'error',
                  summary: 'Error',
                  detail: 'Failed to refresh master data.',
                });
                reject();
              },
            });
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Add skill failed.',
            });
            reject();
          }
        },
        error: (error) => {
          this.loadingService.hideLoading();
          
          // Check if the error is due to duplicate skill
          const errorMessage = error?.error?.message || error?.message || '';
          const isDuplicateError = errorMessage.toLowerCase().includes('duplicate') || 
                                  errorMessage.toLowerCase().includes('already exists') ||
                                  errorMessage.toLowerCase().includes('already exist');
          
          if (isDuplicateError) {
            this.toastService.add({
              severity: 'warn',
              summary: 'Skill Already Exists',
              detail: 'This skill already exists in the system. Please select it from the dropdown instead.',
            });
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: errorMessage || 'Failed to add skill. Please try again.',
            });
          }
          reject();
        },
      });
    });
  } 
  
  addNewSkillToForm(
    skillType: 'required' | 'desired',
    searchedSkill: string,
    skillOptions: ISkill[],
    loginData: any,
    jobPostFormGroup: FormGroup
  ): Promise<{ skillID: number; skillName: string } | null> {
    return new Promise((resolve, reject) => {
      if (!searchedSkill?.trim()) return resolve(null);

      const lowerSearched = searchedSkill.toLowerCase();
      const alreadyExists = skillOptions.some(
        (skill: ISkill) => skill.skillName.toLowerCase() === lowerSearched
      );
      if (alreadyExists) return resolve(null);

      this.loadingService.showLoading();

      const payload = {
        skillName: searchedSkill,
        skillCategoryID: 0,
        createdBy: loginData.email,
      };

      this.jobPostService.getAddSkill(payload).subscribe({
        next: (response: any) => {
          if (response?.success) {
            this.commonService.getMasterData().subscribe({
              next: (masterData: any) => {
                this.store.dispatch(loadMasterDataAction({ masterData }));
                this.loadingService.hideLoading();

                // Update the masterData property in the service
                this.masterData = masterData;

                setTimeout(() => {
                  const localStateStr = localStorage.getItem('hiperbrains-state');
                  const localState = localStateStr ? JSON.parse(localStateStr) : {};
                  const updatedSkills = localState?.core?.masterData?.skills || [];

                  const matchedSkill = updatedSkills.find(
                    (e: ISkill) =>
                      e?.skillName?.trim().toLowerCase() === searchedSkill.trim().toLowerCase()
                  );

                  if (!matchedSkill) {
                    this.toastService.add({
                      severity: 'error',
                      summary: 'Error',
                      detail: 'Skill not found in updated master data.',
                    });
                    return reject();
                  }

                  // 🟡 Bracket notation used to avoid TS error (TS4111)
                  const controlName = skillType === 'required' ? 'requiredSkills' : 'desiredSkills';
                  jobPostFormGroup.controls[controlName].setValue(matchedSkill.skillID);

                  resolve({
                    skillID: matchedSkill.skillID,
                    skillName: matchedSkill.skillName,
                  });
                }, 300);
              },
              error: () => {
                this.loadingService.hideLoading();
                this.toastService.add({
                  severity: 'error',
                  summary: 'Error',
                  detail: 'Failed to refresh master data.',
                });
                reject();
              },
            });
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Add skill failed.',
            });
            reject();
          }
        },
        error: (error: any) => {
          this.loadingService.hideLoading();
          
          // Check if the error is due to duplicate skill
          const errorMessage = error?.error?.message || error?.message || '';
          const isDuplicateError = errorMessage.toLowerCase().includes('duplicate') || 
                                  errorMessage.toLowerCase().includes('already exists') ||
                                  errorMessage.toLowerCase().includes('already exist');
          
          if (isDuplicateError) {
            this.toastService.add({
              severity: 'warn',
              summary: 'Skill Already Exists',
              detail: 'This skill already exists in the system. Please select it from the dropdown instead.',
            });
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: errorMessage || 'Failed to add skill. Please try again.',
            });
          }
          reject();
        },
      });
    });
  }

  addSkillAndUpdateMasterData(
    searchedSkill: string,
    loginData: any
  ): Promise<{ skillID: number; skillName: string } | null> {
    return new Promise((resolve, reject) => {
      if (!searchedSkill?.trim()) return resolve(null);
  
      const lowerSearched = searchedSkill.trim().toLowerCase();
  
      const payload = {
        skillName: searchedSkill,
        skillCategoryID: 0,
        createdBy: loginData?.email || 'system',
      };
  
      this.loadingService.showLoading();
  
      this.jobPostService.getAddSkill(payload).subscribe({
        next: (response: any) => {
          if (response?.success) {
            this.commonService.getMasterData().subscribe({
                            next: (masterData: any) => {
                const uniqueSkills = (masterData?.skills || []).filter(
                  (skill: ISkill, index: number, self: ISkill[]) =>
                    index === self.findIndex(
                      (s: ISkill) =>
                        s.skillName.trim().toLowerCase() === skill.skillName.trim().toLowerCase()
                    )
                );
                this.store.dispatch(
                  loadMasterDataAction({ masterData: { ...masterData, skills: uniqueSkills } })
                );

                this.loadingService.hideLoading();

                // Update the masterData property in the service
                this.masterData = { ...masterData, skills: uniqueSkills };
  
                const matchedSkill = uniqueSkills.find(
                  (s: ISkill) => s.skillName.trim().toLowerCase() === lowerSearched
                );
  
                if (!matchedSkill) {
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: 'Skill not found in updated master data.',
                  });
                  return reject();
                }
  
                resolve({
                  skillID: matchedSkill.skillID,
                  skillName: matchedSkill.skillName,
                });
              },
              error: () => {
                this.loadingService.hideLoading();
                this.toastService.add({
                  severity: 'error',
                  summary: 'Error',
                  detail: 'Failed to refresh master data.',
                });
                reject();
              },
            });
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: response?.message || 'Add skill failed.',
            });
            reject();
          }
        },
        error: (error: any) => {
          this.loadingService.hideLoading();
          
          // Check if the error is due to duplicate skill
          const errorMessage = error?.error?.message || error?.message || '';
          const isDuplicateError = errorMessage.toLowerCase().includes('duplicate') || 
                                  errorMessage.toLowerCase().includes('already exists') ||
                                  errorMessage.toLowerCase().includes('already exist');
          
          if (isDuplicateError) {
            this.toastService.add({
              severity: 'warn',
              summary: 'Skill Already Exists',
              detail: 'This skill already exists in the system. Please select it from the dropdown instead.',
            });
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: errorMessage || 'Failed to add skill. Please try again.',
            });
          }
          reject();
        },
      });
    });
  }
  
}


