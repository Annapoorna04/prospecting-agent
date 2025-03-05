import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({
  selector: '[hbMaxNumber]',
})
export class MaxNumberDirective {
  @Input('hbMaxNumber') maxNumber!: string; // Accepts max value with decimal format

  constructor(private el: ElementRef) {}

  @HostListener('input', ['$event']) onInput(event: Event) {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Extract max value and decimal precision from hbMaxNumber
    const [maxValueStr, decimalPart] = this.maxNumber.split('.');
    const maxValue = parseFloat(maxValueStr);
    const decimalPlaces = decimalPart ? decimalPart.length : 0;

    // Allow only numbers and decimals
    value = value.replace(/[^0-9.]/g, '');

    // Prevent multiple decimals
    const decimalCount = (value.match(/\./g) || []).length;
    if (decimalCount > 1) {
      value = value.slice(0, -1);
    }

    // Restrict decimal places
    if (value.includes('.')) {
      const [integer, decimals] = value.split('.');
      if (decimals.length > decimalPlaces) {
        value = `${integer}.${decimals.substring(0, decimalPlaces)}`;
      }
    }

    // Convert to number and check max value
    let numericValue = parseFloat(value);
    if (!isNaN(numericValue) && numericValue > maxValue) {
      numericValue = maxValue;
      value = numericValue.toFixed(decimalPlaces); // Format to defined decimal places
    }

    // Update input value
    input.value = value;
  }
}
