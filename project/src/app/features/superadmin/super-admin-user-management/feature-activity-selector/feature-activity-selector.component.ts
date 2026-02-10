import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { FormGroup, FormBuilder, FormControl } from '@angular/forms';

@Component({
  selector: 'hb-feature-activity-selector',
  templateUrl: './feature-activity-selector.component.html',
  styleUrl: './feature-activity-selector.component.scss'
})
export class FeatureActivitySelectorComponent implements OnInit, OnChanges {
  @Input() features: any[] = [];
  @Input() selectedFeatureActivities: any[] = [];
  @Output() selectionChange = new EventEmitter<any[]>();

  featureActivityForm: FormGroup = new FormGroup({});

  constructor(private fb: FormBuilder) {}

  ngOnInit() {
    this.initializeForm();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['features'] || changes['selectedFeatureActivities']) {
      if (this.features.length > 0) {
        this.initializeForm();
      }
    }
  }

  initializeForm() {
    const formControls: any = {};
    this.features.forEach((feature: any) => {
      const selected = this.selectedFeatureActivities.find(
        (fa: any) => fa.featureName === feature.superAdminFeatureName
      );
      formControls[`feature_${feature.superAdminFeatureId}`] = [selected ? selected.activity : null];
    });
    this.featureActivityForm = this.fb.group(formControls);
  }

  onActivityChange(feature: any, activity: string) {
    const currentActivities = this.getCurrentFeatureActivities();
    
    // Remove existing activity for this feature
    const filtered = currentActivities.filter(
      (fa: any) => fa.featureName !== feature.superAdminFeatureName
    );

    // Add new activity if not "No Access"
    if (activity && activity !== 'No Access') {
      filtered.push({
        featureName: feature.superAdminFeatureName,
        activity: activity
      });
    }

    this.selectionChange.emit(filtered);
  }

  getCurrentFeatureActivities(): any[] {
    const activities: any[] = [];
    this.features.forEach((feature: any) => {
      const control = this.featureActivityForm.get(`feature_${feature.superAdminFeatureId}`);
      if (control && control.value && control.value !== 'No Access') {
        activities.push({
          featureName: feature.superAdminFeatureName,
          activity: control.value
        });
      }
    });
    return activities;
  }

  getFeatureValue(feature: any): string | null {
    const selected = this.selectedFeatureActivities.find(
      (fa: any) => fa.featureName === feature.superAdminFeatureName
    );
    return selected ? selected.activity : null;
  }

  getFormControl(featureId: number): FormControl {
    const control = this.featureActivityForm.get(`feature_${featureId}`);
    return control as FormControl;
  }
}

