import { Directive, ElementRef, HostListener, Input } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({
  selector: '[hbFilterNumber]'
})
export class FilterNumberDirective {

  @Input() onlyNumbers?:boolean= false;
  constructor(private ngControl: NgControl) {

   }

  @HostListener('input', ['$event']) onInput(event: Event): void {
    if (!this.onlyNumbers) {
      return;
    }
    const inputValue = this.ngControl.value;
    const sanitizedValue = inputValue.replace(/[^0-9]/g, ''); // Allow only numeric characters
    if (inputValue !== sanitizedValue) {
      this.ngControl.control?.setValue(sanitizedValue);
    }
  }
}

