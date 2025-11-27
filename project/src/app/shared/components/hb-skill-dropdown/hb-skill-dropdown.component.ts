import { Component, EventEmitter, Input, Output, OnInit, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';
import { CommonService } from '../../services/common.service';
import { PostJobService } from '../../../features/company/job-post/post-job.service';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { SkillCacheService } from '../../services/skill-cache.service';
@Component({
  selector: 'hb-skill-dropdown',
  templateUrl: './hb-skill-dropdown.component.html',
  styleUrls: [ './hb-skill-dropdown.component.scss' ]
})
export class HbSkillDropdownComponent implements OnInit, OnDestroy, OnChanges {
  @Input() selectedOption: any;
  @Input() placeholder: string = 'Skill Name';
  @Input() customClass: string = '';
  @Input() error: boolean = false;
  @Input() disabled: boolean = false;
  @Input() allowAddNew: boolean = true;
  @Input() createdBy: string = '';
  @Input() skillName: string = '';
  @Output() selectionChange = new EventEmitter<any>();
  skillOptions: any[] = [];
  filteredOptions: any[] = [];
  initialSkillsLoaded: boolean = false;
  resolvedSelectedOption: any = null;
  private searchSubject = new Subject<string>();
  private destroy$ = new Subject<void>();
  constructor(
    private commonService: CommonService,
    private postJobService: PostJobService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService,
    private skillCacheService: SkillCacheService
  ) { }
  ngOnInit(): void {
    this.loadInitialSkills();
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(searchText => {
      this.onSkillSearch(searchText);
    });
    this.resolveSelectedOption();
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes[ 'selectedOption' ] || changes[ 'skillName' ]) {
      this.resolveSelectedOption();
    }
  }
  private resolveSelectedOption(): void {
    if (!this.selectedOption) {
      this.resolvedSelectedOption = null;
      return;
    }
    if (typeof this.selectedOption === 'object' && this.selectedOption.skillID && this.selectedOption.skillName) {
      this.resolvedSelectedOption = this.selectedOption;
      this.ensureSkillInOptions(this.selectedOption);
      return;
    }
    const skillID = typeof this.selectedOption === 'object' ? this.selectedOption.skillID : this.selectedOption;
    if (skillID) {
      const cachedSkills = this.skillCacheService.getCachedSkills();
      let existingSkill = cachedSkills.find((s: any) => s.skillID == skillID);
      if (!existingSkill) {
        existingSkill = this.skillOptions.find((s: any) => s.skillID == skillID);
      }
      if (existingSkill) {
        this.resolvedSelectedOption = existingSkill;
        this.ensureSkillInOptions(existingSkill);
      } else if (this.skillName) {
        this.resolvedSelectedOption = {
          skillID: skillID,
          skillName: this.skillName
        };
        this.ensureSkillInOptions(this.resolvedSelectedOption);
        this.skillCacheService.addSkillToCache(this.resolvedSelectedOption);
      } else {
        this.fetchSkillById(skillID);
      }
    } else {
      this.resolvedSelectedOption = null;
    }
  }
  private ensureSkillInOptions(skill: any): void {
    if (!this.skillOptions.find((s: any) => s.skillID == skill.skillID)) {
      this.skillOptions.push(skill);
      this.filteredOptions = [ ...this.skillOptions ];
    }
  }
  private fetchSkillById(skillID: any): void {
    const found = this.skillOptions.find((s: any) => s.skillID == skillID);
    if (found) {
      this.resolvedSelectedOption = found;
      return;
    }
    if (this.skillName) {
      this.resolvedSelectedOption = {
        skillID: skillID,
        skillName: this.skillName
      };
      this.ensureSkillInOptions(this.resolvedSelectedOption);
      return;
    }
    this.resolvedSelectedOption = skillID;
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchSubject.complete();
  }
  loadInitialSkills(): void {
    if (!this.initialSkillsLoaded) {
      this.skillCacheService.getSkills().subscribe({
        next: (skills: any[]) => {
          this.skillOptions = skills;
          this.filteredOptions = [ ...this.skillOptions ];
          this.initialSkillsLoaded = true;
          this.resolveSelectedOption();
        },
        error: (error) => {
          console.error('Error loading initial skills:', error);
          this.skillOptions = [];
          this.filteredOptions = [];
        }
      });
    }
  }
  onSkillSearch(searchText: string): void {
    if (!searchText || searchText.trim() === '') {
      if (!this.initialSkillsLoaded) {
        this.loadInitialSkills();
      } else {
        this.skillOptions = this.skillCacheService.getCachedSkills();
        this.filteredOptions = [ ...this.skillOptions ];
      }
      return;
    }
    this.skillCacheService.searchSkills(searchText.trim()).subscribe({
      next: (skills: any[]) => {
        this.updateSkillOptions(skills);
        this.filteredOptions = skills.length > 0 ? skills : this.skillOptions;
      },
      error: (error) => {
        console.error('Error searching skills:', error);
        this.filteredOptions = [ ...this.skillOptions ];
      }
    });
  }
  private updateSkillOptions(newSkills: any[]): void {
    const existingSkillIDs = new Set(this.skillOptions.map((s: any) => s.skillID));
    const uniqueNewSkills = newSkills.filter((s: any) => !existingSkillIDs.has(s.skillID));
    this.skillOptions = [ ...this.skillOptions, ...uniqueNewSkills ];
    newSkills.forEach(skill => {
      this.skillCacheService.addSkillToCache(skill);
    });
  }
  onSearchChange(searchText: string): void {
    this.searchSubject.next(searchText);
  }
  onSelectionChange(event: any): void {
    if (event && event.isNew) {
      this.addNewSkill(event.label);
    } else {
      this.selectionChange.emit(event);
    }
  }
  addNewSkill(skillName: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!skillName || !skillName.trim()) {
        resolve();
        return;
      }
      const lowerSearched = skillName.toLowerCase();
      const alreadyExists = this.skillOptions.some(
        (skill: { skillName: string }) => skill.skillName.toLowerCase() === lowerSearched
      );
      if (alreadyExists) {
        const existingSkill = this.skillOptions.find(
          (skill: { skillName: string }) => skill.skillName.toLowerCase() === lowerSearched
        );
        if (existingSkill) {
          this.selectionChange.emit(existingSkill);
        }
        resolve();
        return;
      }
      this.loadingService.showLoading();
      const payload = {
        skillName: skillName,
        skillCategoryID: 0,
        createdBy: this.createdBy || '',
      };
      this.postJobService.getAddSkill(payload).subscribe({
        next: (response) => {
          if (response?.success) {
            const tempSkill = {
              skillID: response.data?.skillID || Date.now(),
              skillName: skillName,
            };
            this.skillOptions = [ ...this.skillOptions, tempSkill ];
            this.commonService.getSkills(skillName.trim()).subscribe({
              next: (refreshResponse: any) => {
                this.loadingService.hideLoading();
                const updatedSkills = refreshResponse?.data || [];
                const matchedSkill = updatedSkills.find(
                  (e: any) =>
                    e?.skillName?.trim().toLowerCase() === skillName.trim().toLowerCase()
                );
                if (matchedSkill) {
                  this.skillOptions = this.skillOptions.map((skill: any) =>
                    skill.skillName === skillName ? matchedSkill : skill
                  );
                  this.skillCacheService.addSkillToCache(matchedSkill);
                  this.selectionChange.emit(matchedSkill);
                } else {
                  this.skillCacheService.addSkillToCache(tempSkill);
                  this.selectionChange.emit(tempSkill);
                }
                resolve();
              },
              error: () => {
                this.loadingService.hideLoading();
                this.toastService.add({
                  severity: 'error',
                  summary: 'Error',
                  detail: 'Failed to refresh skills.',
                });
                this.selectionChange.emit(tempSkill);
                resolve();
              },
            });
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Failed to add skill.',
            });
            reject();
          }
        },
        error: (error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to add skill.',
          });
          reject();
        },
      });
    });
  }
  getFilteredSkills(): any[] {
    return this.filteredOptions.length > 0 ? this.filteredOptions : this.skillOptions;
  }
}
