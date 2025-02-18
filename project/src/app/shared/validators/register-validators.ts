import { ValidationErrors, AbstractControl, ValidatorFn } from "@angular/forms";

export class RegisterValidators {
    static match(controlName: string, matchingControlName: string): ValidatorFn {
        return (group: AbstractControl): ValidationErrors | null => {
            const control = group.get(controlName);
            const matchingControl = group.get(matchingControlName);
    
            if ( !control || !matchingControl ) {
                //console.log('Form controls can not be found in the form group.');
                return { controlNotFound: false }
            }
            if (control.value === matchingControl.value) {
                // If the values match, clear the error on the matching control
                if (matchingControl.hasError('noMatch')) {
                  matchingControl.setErrors(null);
                }
                return null; // Validation passes
              } else {
                // If the values do not match, set the `noMatch` error on the matching control
                matchingControl.setErrors({ noMatch: true });
                return { noMatch: true }; // Validation fails
              }
            };
        }
    
        //     const error = (control.value === matchingControl.value) ? null : { noMatch: true };

        //     matchingControl.setErrors(error);
        //     return error;
        // }
    }


