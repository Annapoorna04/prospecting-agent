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
      take(1)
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

  // ✅ NEW: Method to detect country from phone number format
  private detectCountryFromPhoneNumber(phoneNumber: string): any {
    if (!phoneNumber || phoneNumber.length < 10) return null;
    const usPattern = /^[2-9]\d{9}$/;
    if (usPattern.test(phoneNumber)) {
      const areaCode = phoneNumber.substring(0, 3);
      const specificUsAreaCodes = [
        '201', '202', '203', '205', '206', '207', '208', '209', '210', '212',
        '213', '214', '215', '216', '217', '218', '219', '220', '223', '224',
        '225', '228', '229', '231', '234', '239', '240', '248', '251', '252',
        '253', '254', '256', '260', '262', '267', '269', '270', '272', '301',
        '302', '303', '304', '305', '307', '308', '309', '310', '312', '313',
        '314', '315', '316', '317', '318', '319', '320', '321', '323', '330',
        '331', '334', '336', '337', '339', '340', '341', '347', '351', '352',
        '360', '361', '364', '380', '385', '386', '401', '402', '404', '405',
        '406', '407', '408', '409', '410', '412', '413', '414', '415', '417',
        '419', '423', '424', '425', '430', '432', '434', '435', '440', '443',
        '445', '447', '458', '463', '469', '470', '475', '478', '479', '480',
        '484', '501', '502', '503', '504', '505', '507', '508', '509', '510',
        '512', '513', '515', '516', '517', '518', '520', '530', '531', '534',
        '539', '540', '541', '551', '559', '561', '562', '563', '564', '567',
        '570', '571', '573', '574', '575', '580', '585', '586', '614', '615',
        '616', '617', '618', '619', '620', '623', '626', '628', '629', '630',
        '631', '636', '641', '646', '650', '651', '657', '660', '661', '662',
        '667', '669', '678', '681', '682', '701', '702', '703', '704', '706',
        '707', '708', '712', '713', '714', '715', '716', '717', '718', '719',
        '720', '724', '725', '727', '731', '732', '734', '737', '740', '743',
        '747', '754', '757', '760', '762', '763', '765', '769', '770', '772',
        '773', '774', '775', '781', '785', '786', '801', '802', '803', '804',
        '805', '806', '808', '810', '812', '813', '814', '815', '816', '817',
        '818', '828', '830', '831', '832', '843', '845', '847', '848', '850',
        '856', '857', '858', '859', '860', '862', '863', '864', '865', '870',
        '872', '878', '901', '903', '904', '906', '907', '908', '909', '910',
        '912', '913', '914', '915', '916', '917', '918', '919', '920', '925',
        '928', '929', '930', '931', '934', '936', '937', '938', '940', '941',
        '947', '949', '951', '952', '954', '956', '959', '970', '971', '972',
        '973', '975', '978', '979', '980', '984', '985', '989'
      ];
      
      if (specificUsAreaCodes.includes(areaCode)) {
        const detectedCountry = this.countryList.find((country: any) => country.cca2 === 'US');
        return detectedCountry;
      }
      const canadianAreaCodes = [
        '204', '226', '236', '249', '250', '289', '306', '343', '354', '365',
        '403', '416', '418', '431', '437', '438', '450', '506', '514', '519',
        '548', '579', '581', '587', '613', '639', '647', '705', '709',
        '778', '780', '782', '807', '819', '825', '867', '873', '902'
      ];
      
      if (canadianAreaCodes.includes(areaCode)) {
        const detectedCountry = this.countryList.find((country: any) => country.cca2 === 'CA');
        return detectedCountry;
      }
    }
    const indianPattern = /^[6-9]\d{9}$/;
    if (indianPattern.test(phoneNumber)) {
      const detectedCountry = this.countryList.find((country: any) => country.cca2 === 'IN');
      return detectedCountry;
    }
    return null;
  }

  private updateSelectedCountryFromDefault(): void {
    if (this.defaultCountry && this.countryList.length > 0) {
      if (typeof this.defaultCountry === 'string' && !this.defaultCountry.startsWith('+')) {
        this.defaultCountry = `+${this.defaultCountry}`;
      }
      let temp = [...this.countryList];
      
      console.log('[CountryPicker] updateSelectedCountryFromDefault:', {
        defaultCountry: this.defaultCountry,
        selectedCountryName: this.selectedCountryName,
        countryListLength: this.countryList.length
      });
      
      // ✅ CRITICAL FIX: Fixed the filtering logic
      if (this.selectedCountryName) {
        temp = temp.filter((e: any) => {
          return e.dial_code == this.defaultCountry && e.name.common == this.selectedCountryName;
        });
        console.log('[CountryPicker] Filtered by name and dial code:', temp.length);
      }
      
      // ✅ CRITICAL FIX: Fixed the empty array filtering issue
      if (temp.length === 0) {
        temp = [...this.countryList].filter((e: any) => {
          return e.dial_code == this.defaultCountry;
        });
        console.log('[CountryPicker] Filtered by dial code only:', temp.length);
        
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
        temp = [...this.countryList].filter((e: any) => {
          return e.name.common == "Canada";
        });
      }
      
      if (temp.length > 0) {
        this.selectedCountry = temp[0];
        this.selectedCountryName = temp[0]?.name?.common || '';
        console.log('[CountryPicker] Selected country:', {
          name: this.selectedCountry?.name?.common,
          dial_code: this.selectedCountry?.dial_code,
          cca2: this.selectedCountry?.cca2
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
        console.log('[CountryPicker] No country found for:', this.defaultCountry);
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
  
  validateInput(e: any) {
    const control = this.fb.get('searchControl');
    const currentVal = control?.value;
    const dialCode = this.selectedCountry?.dial_code?.replace('+', '');
  
    const previousValue = this.fb.get('searchControl')?.value;
    
    console.log('[CountryPicker] validateInput called:', {
      currentVal,
      selectedCountry: this.selectedCountry?.name?.common,
      selectedCountryDialCode: this.selectedCountry?.dial_code,
      selectedCountryCca2: this.selectedCountry?.cca2
    });
  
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
      // ✅ ENHANCED: Intelligent validation that detects the correct country based on phone number format
      if (currentVal && currentVal.length >= 10) {
        // First, try to detect the country based on the phone number format
        let detectedCountry = this.detectCountryFromPhoneNumber(currentVal);
        
        if (detectedCountry && detectedCountry.cca2 !== this.selectedCountry.cca2) {
          console.log('[CountryPicker] Phone number format suggests different country:', {
            phoneNumber: currentVal,
            currentCountry: this.selectedCountry.cca2,
            detectedCountry: detectedCountry.cca2,
            detectedCountryName: detectedCountry.name?.common
          });
          
          // Update the selected country to match the detected country
          this.selectedCountry = detectedCountry;
          this.selectedCountryName = detectedCountry.name?.common || '';
        }
      }
      
      // Now validate based on the (potentially updated) selected country
      if (this.selectedCountry.cca2 === 'IN' && currentVal) {
        const indianPattern = /^[6-9]\d{9}$/;
        this.valid = indianPattern.test(currentVal);
        console.log('[CountryPicker] Custom Indian validation:', {
          phoneNumber: currentVal,
          pattern: indianPattern.toString(),
          isValid: this.valid
        });
      } else if (this.selectedCountry.cca2 === 'US' && currentVal) {
        // Custom US validation
        const usPattern = /^[2-9]\d{9}$/;
        this.valid = usPattern.test(currentVal);
        console.log('[CountryPicker] Custom US validation:', {
          phoneNumber: currentVal,
          pattern: usPattern.toString(),
          isValid: this.valid
        });
      } else {
        // Use Google libphonenumber for other countries
        try {
          this.valid = this.phoneUtil.isValidNumberForRegion(
            this.phoneUtil.parse(control?.value, this.selectedCountry.cca2),
            this.selectedCountry.cca2
          );
        } catch (_) {
          this.valid = false;
        }
      }
  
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
      const emitData = {
        countryCode: this.selectedCountry?.dial_code,
        countryName: this.selectedCountry?.name?.common ?? '',
        number: control?.value,
        validNumber: this.valid,
        countryDetail: this.selectedCountry,
      };
      
      console.log('[CountryPicker] Emitting updateValue:', emitData);
      this.updateValue.emit(emitData);
    } else {
      this.valid = false;
    }
    
    if (previousValue !== currentVal && this.buttonverify() === 'verified') {
      this.buttonverify.set('notverified');
      this.mobileVerifiedStatus.emit(false);
    }
    
    this.onChange(currentVal);
    this.onTouched();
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
      
      if (!this.initializedFromDefaultCountry) {
        this.initializedFromDefaultCountry = true;
        this.ngOnInit();
      } else {
        if (this.defaultCountry && this.countryList.length > 0) {
          this.updateSelectedCountryFromDefault();
        }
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