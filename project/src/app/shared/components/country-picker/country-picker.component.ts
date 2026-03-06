import { HttpClient } from '@angular/common/http';
import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  signal,
  SimpleChanges,
  ViewChild,
  ViewEncapsulation,
  forwardRef,
  Inject,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { debounceTime, filter, Observable, Subject, take, takeUntil, shareReplay } from 'rxjs';
import * as libphonenumber from 'google-libphonenumber';
import { NgSelectComponent } from '@ng-select/ng-select';
import { InterviewerService } from '../../../features/interviewer/interviewer.service';
import { FormControl, FormGroup, Validators, NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectCountries } from '../../../core/store/master-data/master-data.selectors';
import { countryListAll } from '../../models/countryListAll';
import { ICountry } from '../../models/ICountry';
// import { OtpVerificationService } from '../otp-verification/otp-verification.service';
import { MessageService } from 'primeng/api';
import { UserService } from '../../services/user.service';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';

@Component({
  selector: 'app-country-picker',
  templateUrl: './country-picker.component.html',
  styleUrls: ['./country-picker.component.scss'],
  encapsulation: ViewEncapsulation.None,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: CountryPickerComponent,
      multi: true
    }
  ]
})
export class CountryPickerComponent implements OnInit, OnChanges, ControlValueAccessor {
  @Input() notDisableForVerifiedToo: boolean = false;
  @ViewChild('Selecter') ngselect!: NgSelectComponent;
  @ViewChild('phoneNumberSection') phoneNumberSection: ElementRef | undefined;
  @Input() formControlTouched: any = false;
  @Input() defaultCountry: any;
  @Input() defaultNumber: any;
  @Input() selectedCountryNameInput: string = ''; // Add this input property
  // @Input() placeHolder: any = 'Enter the phone number'
  @Input() placeHolder: any = 'Phone Number'
  @Input() fromSignUp: boolean = false
  @Input() fromResumeUpload: boolean = false
  @Input() isCanada: boolean = false
  @Input() isRequired: boolean = false
  @Input() disableBothField: boolean = false
  @Output() updateValue = new EventEmitter<any>();
  @Output() verify = new EventEmitter<any>();
  @Output() isValidNumber = new EventEmitter<any>();
  @Input() showFlag: boolean = true;
  @Input() verifybutton: string = '';
  @Input() disabledCountryPicker: boolean = false;
  @Input() countries?: any;
  @Input() hideVerifyForIndia: boolean = false;
  @Input() hideVerifyButton: boolean = false;
  @Input() isPhoneVerified: boolean = false;
  @Input() suppressValidationError: boolean = false;
  get computedValid(): boolean {
    const dialCode = this.selectedCountry?.dial_code;
    const digits = (this.fb.get('searchControl')?.value ?? '').replace(/\D/g, '');
    if (!digits) return true;
    if (dialCode === '+971') {
      return digits.length === 9 || (digits.length === 10 && digits.startsWith('0'));
    }
    return digits.length === 10;
  }

  buttonverify = signal('notverified');
  fb: FormGroup = new FormGroup({
    searchControl: new FormControl('', [Validators.required])
  })
  selectedCountry: any = null;
  countryList: any[] = [];
  filteredCountryList: any[] = [];
  textVal: any;
  phoneUtil = libphonenumber.PhoneNumberUtil.getInstance();
  valid: boolean = false;
  elementBlurred: boolean = false;
  elementKeydownErrorShow: boolean = false;
  countryListAll: ICountry[] = countryListAll;
  countryListFiltered: ICountry[] = countryListAll;
  otpPopup: boolean = false; 
  selectedCountryName: string = ''; 
  @Output() mobileVerifiedStatus = new EventEmitter<boolean>();
  @Output() userInteraction = new EventEmitter<void>();
  hasStoppedTyping: boolean = false;
  private static countryDataCache$: Observable<any[]> | null = null;

  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};
  private isDisabled: boolean = false;
  isChangingCountry: boolean = false;

  
  constructor(
    private http: HttpClient, 
    private interviewerService: InterviewerService, 
    private store: Store<IAppState>,
    @Inject(PLATFORM_ID) private platformId: Object,
    // private otpVerificationService: OtpVerificationService,
    private toastService: MessageService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService
  ) {
    
    if(!this.isRequired) {
      this.fb.get('searchControl')?.setValidators([]);
    }
    else {
      this.fb.get('searchControl')?.setValidators([Validators.required]);
    }
    this.fb.get('searchControl')?.updateValueAndValidity();
    this.fb.get('searchControl')?.valueChanges
      .pipe(debounceTime(500))
      .subscribe((value: any) => {
        this.hasStoppedTyping = !!value;
        this.validateInput(value)
      });
    

  }

  ngOnInit(): void {
    this.store.pipe(
      select(selectCountries),
      filter(countries => !!countries),
      take(1)
    ).subscribe(countries => {
      this.countryListAll = this.countryListAll.filter((itemA: any) =>
        countries?.some((itemB: any) => itemA.name.toLowerCase() === itemB.countryName.toLowerCase())
      );
    });
    this.getCountryDataAll().subscribe((countryData: any[]) => {
      const dialCodeByCode = new Map(
        this.countryListAll.map((country: ICountry) => [country.code, country.dial_code])
      );
      const mappedData = countryData
        .filter((country: any) => dialCodeByCode.has(country.cca2))
        .map((country: any) => ({
          ...country,
          dial_code: dialCodeByCode.get(country.cca2),
        }));
      this.countryList = mappedData;
      this.updateSelectedCountryFromDefault();
      
      this.filteredCountryList = [...this.countryList];
      
      this.preloadFlagImages();
    });
  }

  private updateSelectedCountryFromDefault(): void {
    if (this.defaultCountry && this.countryList.length > 0) {
      if (typeof this.defaultCountry === 'string' && !this.defaultCountry.startsWith('+')) {
        this.defaultCountry = `+${this.defaultCountry}`;
      }
      let temp: any[] = [];
      
      if (this.selectedCountryName) {
        temp = this.countryList.filter((e: any) => {
          return e.dial_code == this.defaultCountry && e.name.common == this.selectedCountryName;
        });
      }
      
      if (temp.length === 0) {
        temp = this.countryList.filter((e: any) => {
          return e.dial_code == this.defaultCountry;
        });
        
        if (temp.length > 1) {
          
          if (this.defaultCountry === '+1') {
            if (this.isCanada) {
              temp = temp.filter((e: any) => e.name.common === 'Canada');
            } else {
              temp = temp.filter((e: any) => e.name.common === 'United States');
            }
          }
        }
      }
      
      if (this.isCanada && temp.length === 0) {
        temp = this.countryList.filter((e: any) => {
          return e.name.common == "Canada";
        });
      }
      
      if (temp.length > 0) {
        this.selectedCountry = temp[0];
        this.selectedCountryName = temp[0]?.name?.common || '';
        if (this.defaultNumber) {
          if(!this.isRequired) {
            this.fb.get('searchControl')?.setValidators([]);
          }
          else {
            this.fb.get('searchControl')?.setValidators([Validators.required]);
          }
          this.fb.get('searchControl')?.setValue(this.defaultNumber)
          this.validateInput(this.defaultNumber);
        }
      }
    }
  }


  getCountryDataAll(): Observable<any> {
    if (!CountryPickerComponent.countryDataCache$) {
      const filePath = 'assets/country.json';
      CountryPickerComponent.countryDataCache$ = this.http.get<any[]>(filePath).pipe(
        shareReplay(1)
      );
    }
    return CountryPickerComponent.countryDataCache$;
  }

  private preloadFlagImages(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    
    this.countryList.forEach((country: any) => {
      if (country?.flags?.svg) {
        const img = new Image();
        img.src = country.flags.svg;
        img.onerror = () => {
          console.warn(`Failed to preload flag for ${country.name?.common}: ${country.flags.svg}`);
        };
      }
    });
  }

  onCountryChange(country: any) {
    this.isChangingCountry = true;
    this.selectedCountry = country;
    this.userInteraction.emit();
    this.focusTextField();
    
    // Reset the flag after a short delay to allow the country change to complete
    setTimeout(() => {
      this.isChangingCountry = false;
    }, 300);
  }

  focusTextField() {
    this.buttonverify.set('');
    if (!this.selectedCountry) {
      this.valid = false;
      this.filteredCountryList = [...this.countryList];
      this.updateValue.emit({
        countryCode: null,
        number: null,
        validNumber: this.valid,
        countryDetail: null
      });
    }
    else {
      this.updateValue.emit({
        countryCode: this.selectedCountry?.dial_code,
        countryName: this.selectedCountry?.name,
        number: null,
        validNumber: this.valid,
        countryDetail: null,
      });
      this.buttonverify.set('notverified');
      
      // Clear any existing validation errors when switching countries
      this.fb.get('searchControl')?.markAsUntouched();
      this.fb.get('searchControl')?.markAsPristine();
      
      // Set validators but don't trigger validation immediately
      if (this.isRequired) {
        this.fb.get('searchControl')?.setValidators([Validators.required]);
      } else {
        this.fb.get('searchControl')?.clearValidators();
      }
      
      // Clear validation errors without triggering validation
      this.fb.get('searchControl')?.setErrors(null);
    }
    this.hasStoppedTyping = false;
    this.fb.get('searchControl')?.setValue(null)
    if (this.phoneNumberSection) {
      setTimeout(() => {
        this.phoneNumberSection?.nativeElement.focus();
      });
    }
  }
  
  validateInput(e: any) {
    const control = this.fb.get('searchControl');
    const currentVal = control?.value;
    const dialCode = this.selectedCountry?.dial_code?.replace('+', '');
  
    const previousValue = this.fb.get('searchControl')?.value;
  
    if (currentVal && currentVal.startsWith('0') && currentVal.length > 1) {
      const withoutZero = currentVal.substring(1);
      control?.setValue(withoutZero, { emitEvent: false });
      return;
    }
    if (currentVal?.startsWith(dialCode) && currentVal.length > 15) {
      const trimmed = currentVal.slice(dialCode.length);
      control?.setValue(trimmed, { emitEvent: false });
    }
  
    if (this.selectedCountry) {
      try {
        this.valid = this.phoneUtil.isValidNumberForRegion(
          this.phoneUtil.parse(control?.value, this.selectedCountry.cca2),
          this.selectedCountry.cca2
        );
  
        if (this.valid) {
          this.updateValue.emit({
            countryCode: this.selectedCountry.dial_code,
            countryName: this.selectedCountry?.name?.common ?? '',
            number: control?.value,
            validNumber: this.valid,
            countryDetail: this.selectedCountry,
          });
          this.isValidNumber.emit(this.valid);
        }
      } catch (_) {
        this.valid = false;
      }
      this.updateValue.emit({
        countryCode: this.selectedCountry?.dial_code,
        countryName: this.selectedCountry?.name?.common ?? '',
        number: control?.value,
        validNumber: this.valid,
        countryDetail: this.selectedCountry,
      });
    } else {
      this.valid = false;
    }
    
    if (previousValue !== currentVal && this.buttonverify() === 'verified') {
      this.buttonverify.set('notverified');
      this.mobileVerifiedStatus.emit(false);
    }
    
    this.onChange(currentVal);
    
    // Don't mark as touched if we're in the middle of changing countries
    if (!this.isChangingCountry) {
      this.onTouched();
    }
  }
  
  onSearch(e: any) {
    this.filteredCountryList = [...this.countryList];
    let temp: any[] = [];
    temp = this.filteredCountryList.filter((data: any) => {
      if (isNaN(+e.term)) {
        return data.name.common.toLowerCase().includes(e.term.toLowerCase());
      } else {
        return data.dial_code.includes("+" + e.term.replace('+', ''))
      }
    });
    let sortedArray = [];
    if (temp.length > 0) {
      if (isNaN(+e.term)) {
        sortedArray = temp.sort((a: any, b: any) => {
          const nameA = a.name.common.toLowerCase();
          const nameB = b.name.common.toLowerCase();

          if (nameA.startsWith(e.term) && !nameB.startsWith(e.term)) {
            return -1;
          } else if (!nameA.startsWith(e.term) && nameB.startsWith(e.term)) {
            return 1;
          } else {
            return 0;
          }
        });
      } else {
        sortedArray = temp.sort((a: any, b: any) => {
          return +a.dial_code.slice(1) - +b.dial_code.slice(1);
        });
      }
      this.filteredCountryList = sortedArray;
    } else {
      this.filteredCountryList = [];
    }
  }

  handleClearEvent() {
    this.ngselect.open();
    this.filteredCountryList = [...this.countryList]
  }

  openDropdown() {
    this.filteredCountryList = [...this.countryList]

  }

  handleKeyDown(event: any) {
    this.elementKeydownErrorShow = true;
    this.hasStoppedTyping = false;
    this.userInteraction.emit();
  }

  handleBlur(event: any) {
    this.elementBlurred = true;
    
    // Don't mark as touched if we're in the middle of changing countries
    if (!this.isChangingCountry) {
      this.fb.get('searchControl')?.markAsTouched();
      this.fb.get('searchControl')?.updateValueAndValidity();
      this.onTouched();
    }

    const value = this.fb.get('searchControl')?.value?.trim()
    setTimeout(() => {
      if (value && value.endsWith('-')) {
        this.fb.get('searchControl')?.setValue(value.slice(0, -1))
      }
    }, 100)
  }

  ngOnChanges(changes: SimpleChanges): void {

    if (changes["defaultCountry"]) {
      if (this.defaultCountry && this.countryList.length > 0) {
        this.updateSelectedCountryFromDefault();
      }
    }
    
    if (changes['selectedCountryNameInput'] && changes['selectedCountryNameInput'].currentValue) {
      this.selectedCountryName = changes['selectedCountryNameInput'].currentValue;
      if (this.defaultCountry && this.countryList.length > 0) {
        this.updateSelectedCountryFromDefault();
      }
    }
    
    if (this.defaultNumber) {
      if(!this.isRequired) {
        this.fb.get('searchControl')?.clearValidators();
      }
      else {
        this.fb.get('searchControl')?.setValidators([Validators.required]);
      }
      this.fb.get('searchControl')?.updateValueAndValidity();
      this.fb.get('searchControl')?.setValue(this.defaultNumber)
      this.validateInput(this.defaultNumber);
    }
    if (changes['countries'] && changes['countries'].currentValue) {
      if(this.countries?.length){
        this.countryListAll = this.countryListAll.filter(itemA => this.countries?.some((itemB: any) => itemA.name.toLowerCase() === itemB.countryName.toLowerCase()));
      }
    }

    if (changes['isPhoneVerified'] && changes['isPhoneVerified'].currentValue !== undefined) {
      this.buttonverify.set(changes['isPhoneVerified'].currentValue ? 'verified' : 'notverified');
    }

  }

  verifyClick() {
    this.verify.emit()
  }

  onVerifyClick() {
    // OTP VERIFICATION - TEMPORARILY DISABLED
    // Since OTP is disabled, directly mark as verified
    if (this.fb?.get('searchControl')?.value)  {
      this.buttonverify.set('verified');
      this.mobileVerifiedStatus.emit(true);
      this.toastService.add({
        severity: 'success',
        summary: 'Phone Verified',
        detail: `Phone number has been verified successfully.`
      });
    }
  }

  closingOtpPopup(event: boolean) {
    this.otpPopup = false;
    if (event) {
      this.checkMobileVerified();
    }
  }

  handleOtpClosure(status: boolean) {
    this.otpPopup = false;
    if (status) {
      this.checkMobileVerified();
    }
  }

  checkMobileVerified() {
    // OTP VERIFICATION - TEMPORARILY DISABLED
    // Since OTP is disabled, always return verified
    this.buttonverify.set('verified');
    this.mobileVerifiedStatus.emit(true);
  }

  onVerifyClickInternal() {
    // OTP VERIFICATION - TEMPORARILY DISABLED
    // Since OTP is disabled, directly mark as verified
    if (this.fb?.get('searchControl')?.value) {
      this.buttonverify.set('verified');
      this.mobileVerifiedStatus.emit(true);
      this.toastService.add({
        severity: 'success',
        summary: 'Phone Verified',
        detail: `Phone number has been verified successfully.`
      });
    }
  }
  
  writeValue(value: any): void {
    if (value !== undefined) {
      this.fb.get('searchControl')?.setValue(value, { emitEvent: false });
    }
  }
  registerOnChange(fn: any): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
    if (isDisabled) {
      this.fb.disable();
    } else {
      this.fb.enable();
    }
  }
  

}