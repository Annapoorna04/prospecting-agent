import { Component, OnInit } from '@angular/core';
import { NavbarComponent } from '../../../shared/components/layout/navbar/navbar.component';
import { FormsModule, FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormArray } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { CustomDropdownComponent } from '../../../shared/custom-dropdown/custom-dropdown.component';

@Component({
  selector: 'app-create-company-profile',
  standalone: true,
  imports: [NavbarComponent, FormsModule, ReactiveFormsModule, CommonModule, CustomDropdownComponent],
  templateUrl: './create-company-profile.component.html',
  styleUrls: ['./create-company-profile.component.scss']
})
export class CreateCompanyProfileComponent implements OnInit {
  currentPage = 1;
  companyForm: FormGroup;
  locationForm: FormGroup;
  submitted = false;

  countries = [
    { value: 'US', label: 'United States', dial: '+1' },
    { value: 'CA', label: 'Canada', dial: '+1' },
    { value: 'IN', label: 'India', dial: '+91' }
  ];
  industries = [
    { value: 'tech', label: 'Technology' },
    { value: 'finance', label: 'Finance' },
    { value: 'health', label: 'Health' },
  ];
  companySizes = [
    { value: '1-10', label: '1-10 employees' },
    { value: '11-50', label: '11-50 employees' },
    { value: '51-200', label: '51-200 employees' },
  ];
  revenues = [
    { value: '0-1M', label: '0 - 1M' },
    { value: '1M-10M', label: '1M - 10M' },
    { value: '10M+', label: '10M+' },
  ];

  states = [
    { value: 'AL', label: 'Alabama' },
    { value: 'AK', label: 'Alaska' },
    // Add more states...
  ];

  companyLocations: any[] = [
    {
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      country: '',
      postalCode: '',
      isHeadquarter: false
    }
  ];

  constructor(private fb: FormBuilder) {
    this.companyForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      fullName: ['', Validators.required],
      companyName: ['', Validators.required],
      phone: ['', Validators.required],
      phoneCountry: [this.countries[0]],
      industry: [''],
      companySize: [''],
      websiteUrl: ['', Validators.required],
      description: [''],
      revenue: [''],
      companyBenefits: this.fb.array([
        this.fb.group({
          title: [''],
          description: ['']
        })
      ])
    });

    this.locationForm = this.fb.group({
      locations: this.fb.array([])
    });
  }

  // Getters for form arrays
  get companyBenefits() {
    return this.companyForm.get('companyBenefits') as FormArray;
  }

  get locations() {
    return this.locationForm.get('locations') as FormArray;
  }

  ngOnInit(): void {
    this.addLocation();
  }

  get isBasicDetailsValid(): boolean {
    return this.companyForm.valid;
  }

  addLocation() {
    const locationGroup = this.fb.group({
      addressLine1: ['', Validators.required],
      addressLine2: [''],
      city: ['', Validators.required],
      state: ['', Validators.required],
      country: ['', Validators.required],
      postalCode: ['', Validators.required],
      isHeadquarter: [false]
    });

    this.locations.push(locationGroup);
  }

  removeLocation(index: number) {
    this.locations.removeAt(index);
  }

  onNext() {
    this.submitted = true;
    if (this.currentPage === 1) {
      if (this.isBasicDetailsValid) {
        this.currentPage = 2;
        this.submitted = false;
      }
    } else if (this.currentPage === 2) {
      // Assume location validation is handled elsewhere or add as needed
      this.currentPage = 3;
      this.submitted = false;
    }
  }

  onBack() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.submitted = false;
    }
  }

  skipForNow() {
    this.currentPage = 3;
    this.submitted = false;
  }

  onPhoneCountryChange(country: any) {
    this.companyForm.patchValue({ phoneCountry: country });
  }

  onIndustryChange(industry: any) {
    this.companyForm.patchValue({ industry: industry });
  }

  onCompanySizeChange(size: any) {
    this.companyForm.patchValue({ companySize: size });
  }

  onRevenueChange(revenue: any) {
    this.companyForm.patchValue({ revenue: revenue });
  }

  addCompanyBenefit() {
    const benefit = this.fb.group({
      title: [''],
      description: ['']
    });
    this.companyBenefits.push(benefit);
  }

  removeCompanyBenefit(index: number) {
    this.companyBenefits.removeAt(index);
  }
} 
