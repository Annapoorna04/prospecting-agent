import { AbstractControl, ValidatorFn, Validators } from '@angular/forms';

export class PostalCodeValidators {
  /**
   * Validates postal code based on country
   * For Canada: Allows alphanumeric characters (e.g., A1A 1A1)
   * For India: Only allows exactly 6 digits
   * For other countries: Only allows numbers
   */
  static postalCodeValidator(countryId?: number): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const value = control.value;
      
      if (!value) {
        return null; // Let required validator handle empty values
      }

      // Country IDs
      const CANADA_COUNTRY_ID = 39;
      const INDIA_COUNTRY_ID = 101;
      
      if (countryId === CANADA_COUNTRY_ID) {
        // For Canada: Allow alphanumeric characters with optional space
        // Format: A1A 1A1 (letter-number-letter space number-letter-number)
        const canadaPostalCodeRegex = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
        if (!canadaPostalCodeRegex.test(value)) {
          return { 'invalidCanadaPostalCode': true };
        }
      } else if (countryId === INDIA_COUNTRY_ID) {
        // For India: Only allow exactly 6 digits
        const indiaPostalCodeRegex = /^\d{6}$/;
        if (!indiaPostalCodeRegex.test(value)) {
          return { 'invalidIndiaPostalCode': true };
        }
      } else {
        // For other countries: Only allow numbers
        const numericRegex = /^\d+$/;
        if (!numericRegex.test(value)) {
          return { 'invalidNumericPostalCode': true };
        }
      }
      
      return null;
    };
  }

  /**
   * Updates postal code validation based on country selection
   */
  static updatePostalCodeValidation(control: AbstractControl, countryId?: number): void {
    const postalCodeControl = control.get('postalCode');
    if (postalCodeControl) {
      const validators: ValidatorFn[] = [];
      
      if (postalCodeControl.hasValidator(Validators.required)) {
        validators.push(Validators.required);
      }
      
      validators.push(this.postalCodeValidator(countryId));
      
      postalCodeControl.setValidators(validators);
      postalCodeControl.updateValueAndValidity();
    }
  }
}
