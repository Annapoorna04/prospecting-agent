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
} from '@angular/core';
import { debounceTime, filter, Observable, Subject, take, takeUntil } from 'rxjs';
import * as libphonenumber from 'google-libphonenumber';
import { NgSelectComponent } from '@ng-select/ng-select';
import { InterviewerService } from '../../../features/interviewer/interviewer.service';
import { FormControl, FormGroup, Validators, NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectCountries } from '../../../core/store/master-data/master-data.selectors';
import { countryListAll } from '../../models/countryListAll';
import { ICountry } from '../../models/ICountry';
import { OtpVerificationService } from '../otp-verification/otp-verification.service';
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
  private initializedFromDefaultCountry = false;
  hasStoppedTyping: boolean = false;

  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};
  private isDisabled: boolean = false;

  
  constructor(
    private http: HttpClient, 
    private interviewerService: InterviewerService, 
    private store: Store<IAppState>,
    private otpVerificationService: OtpVerificationService,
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
      take(1) // Completes after the first non-null emission
    ).subscribe(countries => {
      this.countryListAll = this.countryListAll.filter((itemA: any) =>
        countries?.some((itemB: any) => itemA.name.toLowerCase() === itemB.countryName.toLowerCase())
      );
    });
    this.getCountryDataAll().subscribe((countryData: any) => {
      let mappedData: any[] = [];
      for (let i = 0; i < countryData.length; i++) {
        for (let j = 0; j < this.countryListAll.length; j++) {
          if (countryData[i].cca2 === this.countryListAll[j].code) {
            let formObject = <any>{ ...countryData[i] };
            formObject.dial_code = this.countryListAll[j].dial_code;
            mappedData.push(formObject);
          }
        }
      }
      this.countryList = mappedData;
      this.updateSelectedCountryFromDefault();
      
      this.filteredCountryList = [...this.countryList];
    });
  }

  private updateSelectedCountryFromDefault(): void {
    if (this.defaultCountry && this.countryList.length > 0) {
      if (typeof this.defaultCountry === 'string' && !this.defaultCountry.startsWith('+')) {
        this.defaultCountry = `+${this.defaultCountry}`;
      }
      let temp = [...this.countryList];
      
      console.log('[updateSelectedCountryFromDefault] Starting with:', {
        defaultCountry: this.defaultCountry,
        selectedCountryName: this.selectedCountryName,
        isCanada: this.isCanada,
        countryListLength: this.countryList.length
      });
      
      // First, try to find by both country code and country name if available
      if (this.selectedCountryName) {
        temp = temp.filter((e: any) => {
          return e.dial_code == this.defaultCountry && e.name.common == this.selectedCountryName;
        });
        console.log('[updateSelectedCountryFromDefault] After filtering by country code and name:', temp.length, 'results');
      }
      
      // If no match found or no selectedCountryName, try to find by country code only
      if (temp.length === 0) {
        temp = temp.filter((e: any) => {
          return e.dial_code == this.defaultCountry;
        });
        console.log('[updateSelectedCountryFromDefault] After filtering by country code only:', temp.length, 'results');
        
        // If multiple countries found with same dial code, prioritize based on common scenarios
        if (temp.length > 1) {
          console.log('[updateSelectedCountryFromDefault] Multiple countries found with dial code', this.defaultCountry, ':', temp.map(t => t.name.common));
          
          // For +1, prioritize Canada if isCanada flag is set, otherwise prefer US
          if (this.defaultCountry === '+1') {
            if (this.isCanada) {
              temp = temp.filter((e: any) => e.name.common === 'Canada');
              console.log('[updateSelectedCountryFromDefault] Filtered for Canada:', temp.length, 'results');
            } else {
              // Default to US for +1 if no specific preference
              temp = temp.filter((e: any) => e.name.common === 'United States');
              console.log('[updateSelectedCountryFromDefault] Filtered for United States:', temp.length, 'results');
            }
          }
        }
      }
      
      // Special handling for Canada if isCanada flag is set (fallback)
      if (this.isCanada && temp.length === 0) {
        temp = temp.filter((e: any) => {
          return e.name.common == "Canada";
        });
        console.log('[updateSelectedCountryFromDefault] After filtering for Canada (fallback):', temp.length, 'results');
      }
      
      if (temp.length > 0) {
        this.selectedCountry = temp[0];
        this.selectedCountryName = temp[0]?.name?.common || '';
        console.log('[updateSelectedCountryFromDefault] Selected country:', {
          name: this.selectedCountryName,
          dial_code: temp[0]?.dial_code,
          cca2: temp[0]?.cca2
        });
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
      } else {
        console.log('[updateSelectedCountryFromDefault] No matching country found');
      }
    }
  }


  getCountryDataAll(): Observable<any> {
  const filePath = 'assets/country.json';
    return this.http.get(filePath);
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
      this.fb.get('searchControl')?.setValidators([Validators.required]);
      this.fb.get('searchControl')?.updateValueAndValidity();
    }
    this.hasStoppedTyping = false;
    this.fb.get('searchControl')?.setValue(null)
    if (this.phoneNumberSection) {
      setTimeout(() => {
        this.phoneNumberSection?.nativeElement.focus();
      });
    }
  }
  
  // Update value and propagate to Angular forms
  validateInput(e: any) {
    const control = this.fb.get('searchControl');
    const currentVal = control?.value;
    const dialCode = this.selectedCountry?.dial_code?.replace('+', '');
  
    // Store the previous value to check if number changed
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
    
    // Reset verification status if phone number changed
    if (previousValue !== currentVal && this.buttonverify() === 'verified') {
      this.buttonverify.set('notverified');
      this.mobileVerifiedStatus.emit(false);
    }
    
    this.onChange(currentVal); // propagate value to Angular forms
    this.onTouched(); // mark as touched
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
  }

  // Call onTouched on blur
  handleBlur(event: any) {
    this.elementBlurred = true;
    this.fb.get('searchControl')?.markAsTouched();
    this.fb.get('searchControl')?.updateValueAndValidity();
    this.onTouched();

    const value = this.fb.get('searchControl')?.value?.trim()
    setTimeout(() => {
      if (value && value.endsWith('-')) {
        this.fb.get('searchControl')?.setValue(value.slice(0, -1))
      }
    }, 100)
  }

  ngOnChanges(changes: SimpleChanges): void {

    if (changes["defaultCountry"]) {
      this.selectedCountry = changes["defaultCountry"].currentValue ? changes["defaultCountry"].currentValue : null;
      this.selectedCountryName = this.selectedCountry?.name?.common || '';
      
      // Only set initializedFromDefaultCountry to true on the first initialization
      if (!this.initializedFromDefaultCountry) {
        this.initializedFromDefaultCountry = true;
        this.ngOnInit();
      } else {
        // For subsequent changes, update the selected country without re-initializing
        if (this.defaultCountry && this.countryList.length > 0) {
          this.updateSelectedCountryFromDefault();
        }
      }
    }
    
    // Handle selectedCountryNameInput changes
    if (changes['selectedCountryNameInput'] && changes['selectedCountryNameInput'].currentValue) {
      this.selectedCountryName = changes['selectedCountryNameInput'].currentValue;
      console.log('[ngOnChanges] Setting selectedCountryName from input:', this.selectedCountryName);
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

    // Handle phone verification status changes
    if (changes['isPhoneVerified'] && changes['isPhoneVerified'].currentValue !== undefined) {
      this.buttonverify.set(changes['isPhoneVerified'].currentValue ? 'verified' : 'notverified');
    }

  }

  verifyClick() {
    this.verify.emit()
  }

  // OTP Moved code
  onVerifyClick() {
    if (this.fb?.get('searchControl')?.value)  {
      this.loadingService.showLoading();
      let countryName = this.selectedCountryName ? this.selectedCountryName : this.selectedCountry?.name.common ?? '';
      this.otpVerificationService.sendotp(`${this.selectedCountry.dial_code}-${this.fb?.get('searchControl')?.value}`,
        countryName
      ).subscribe(res => {
        this.otpPopup = true;
        this.toastService.add({
          severity: 'success',
          summary: 'Send OTP',
          detail: `OTP has been send successfully.`
        });
        this.loadingService.hideLoading();
      }, (error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Send OTP',
          severity: 'error',
          detail: `Error ${error.message}`,
        })
      })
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
    const phone = `${this.selectedCountry.dial_code}-${this.fb?.get('searchControl')?.value}`.replace(/^\+/, '');
    this.otpVerificationService.ismobileverified(phone).subscribe(
      (res) => {
        this.buttonverify.set(res.data ? 'verified' : 'notverified');
        this.mobileVerifiedStatus.emit(res.data);
      },
      (error) => {
        this.toastService.add({
          summary: 'Mobile Verification',
          severity: 'error',
          detail: `Error ${this.userService.getErrorMassage()}`,
        });
      }
    );
  }

  onVerifyClickInternal() {
    if (this.fb?.get('searchControl')?.value) {
      this.loadingService.showLoading();
  
      const countryName = this.selectedCountry?.name?.common ?? '';
      const phone = `${this.selectedCountry.dial_code}-${this.fb?.get('searchControl')?.value}`;
  
      this.otpVerificationService.sendotp(phone, countryName).subscribe(
        (res) => {
          this.otpPopup = true;
          this.loadingService.hideLoading();
        },
        (error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Send OTP',
            severity: 'error',
            detail: `Error ${error.message}`,
          });
        }
      );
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