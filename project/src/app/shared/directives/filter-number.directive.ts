import { Directive, ElementRef, HostListener, Input } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({
  selector: '[hbFilterNumber]'
})
export class FilterNumberDirective {
  @Input() greaterThanZero?:boolean = false;
  @Input() onlyNumbers?:boolean= false;
  @Input() onlyDiscount?:boolean = false;
  constructor(private ngControl: NgControl) {

   }

   @HostListener('input', ['$event']) onInput(event: Event): void {
    const inputValue = this.ngControl.value;
    if(this.onlyDiscount) {
      if (inputValue !== null && inputValue !== undefined && inputValue !== '') {
        // Sanitize to allow only numbers and decimal point
        let sanitizedValue = inputValue.toString().replace(/[^0-9.]/g, '');
        
        // Handle multiple decimal points (keep only the first one)
        const parts = sanitizedValue.split('.');
        if (parts.length > 2) {
          sanitizedValue = parts[0] + '.' + parts.slice(1).join('');
        }
        
        // Handle empty input after sanitization
        if (sanitizedValue === '') {
          this.ngControl.control?.setValue('');
          return;
        }
        
        // Special case for decimal point only
        if (sanitizedValue === '.') {
          this.ngControl.control?.setValue('0.');
          return;
        }
        
        // If there's a decimal part, limit it to 2 decimal places
        if (sanitizedValue.includes('.')) {
          const [whole, decimal] = sanitizedValue.split('.');
          sanitizedValue = whole + '.' + (decimal.length > 2 ? decimal.substring(0, 2) : decimal);
        }
        
        // Convert to number to check range (only if it's a complete number)
        if (!sanitizedValue.endsWith('.')) {
          const numValue = parseFloat(sanitizedValue);
          
          // Enforce maximum value of 100
          if (numValue > 100) {
            // Keep decimal part if present
            if (sanitizedValue.includes('.')) {
              const decimalPart = sanitizedValue.split('.')[1];
              sanitizedValue = '100.' + (decimalPart.length > 2 ? decimalPart.substring(0, 2) : decimalPart);
            } else {
              sanitizedValue = '100';
            }
          }
        }
        
        this.ngControl.control?.setValue(sanitizedValue);
      } else {
        this.ngControl.control?.setValue('');
      }
    }
  }
  // @HostListener('input', ['$event']) onInput(event: Event): void {
  //     const inputValue = this.ngControl.value;
  //     const sanitizedValue = inputValue.toString().replace(/[^0-9.]/g, ''); // Allow only whole numeric characters
  //     this.ngControl.control?.setValue(sanitizedValue);
  // }

  @HostListener('keydown', ['$event']) onKeyDown(event: KeyboardEvent): void {
    if (this.onlyNumbers && this.isNonNumericKey(event)) {
      event.preventDefault();
    }
  }

  private isNonNumericKey(event: KeyboardEvent): boolean {
    return (
      event.key !== 'Delete' &&
      event.key !== 'Backspace' &&
      event.key !== 'ArrowLeft' &&
      event.key !== 'ArrowRight' &&
      event.key !== 'Tab' &&
      event.key !== 'Home' &&
      event.key !== 'End' &&
      isNaN(Number(event.key))
    );
  }
}

