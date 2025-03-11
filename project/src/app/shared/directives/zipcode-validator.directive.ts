import { Directive, Input, HostListener } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({
  selector: '[hbFilterZipcode]',
})
export class ZipCodeValidatorDirective {
  @Input() zipCodeValidator: boolean = false;
  @Input() isCanadaZip: boolean = false; // New input to allow alphabets if true

  constructor(private ngControl: NgControl) {}

  @HostListener('input', ['$event.target.value'])
  onInput(value: string): void {
    if (!this.zipCodeValidator || value === undefined) {
      return;
    }

    let transformedInput: string;

    if (this.isCanadaZip) {
      // Allow letters (A-Z, a-z), numbers (0-9), and at most one hyphen
      transformedInput = value.replace(/[^A-Za-z0-9-]/g, '');
    } else {
      // Allow only numbers and at most one hyphen
      transformedInput = value.replace(/[^\d-]/g, '');
    }

    const hyphenIndex = transformedInput.indexOf('-');
    if (hyphenIndex !== -1) {
      const afterHyphen = transformedInput.substring(hyphenIndex + 1);
      if (afterHyphen.includes('-')) {
        // If more than one hyphen, remove the last entered character
        transformedInput = transformedInput.slice(0, -1);
      }
    }

    this.ngControl.control?.setValue(transformedInput);
  }
}
