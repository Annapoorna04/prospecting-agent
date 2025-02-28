import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({
  selector: '[appNumberRange]'
})
export class NumberRangeDirective {

  @Input() range: 'normal' | 'extended' | 'yearexperience' | 'monthexperience' | 'percentage' | 'sacle10' | 'scale4' | 'salary' = 'normal';
 
  constructor(private el: ElementRef) { }

  @HostListener('keydown', ['$event']) onKeyDown(event: KeyboardEvent) {
    const inputValue = event.key;
    const cursorPosition = this.el.nativeElement.selectionStart;

    if ((inputValue === '.' && this.el.nativeElement.value.includes('.') && cursorPosition > this.el.nativeElement.value.indexOf('.')) || 
        ((this.range === 'extended' || this.range === 'percentage' ||this.range === 'salary' ) && inputValue === '.')) {
      event.preventDefault();
      event.stopPropagation();
    } else if (inputValue === '0' && cursorPosition === this.el.nativeElement.value.indexOf('.') + 1) {
      event.preventDefault();
      event.stopPropagation();

    }
  }

  @HostListener('keyup', ['$event']) onKeyup(event: any) {
    let inputVal = event.target.value;
    const parsedVal = parseFloat(inputVal); 

    let min = 0;
    let max = 100;

    if (this.range === 'extended') {
      min = 1;
      max = 1000;
    }

    if (this.range === 'percentage') {
      max = 100;
    }

    if (this.range === 'sacle10') {
      max = 10;
    }

    if (this.range === 'scale4') {
      max = 4;
    }

    if (this.range === 'salary') {
      max = 10000000;
    }

    if(this.range === 'normal'){
      min = 1
    }

    if (this.range === 'monthexperience') {
      min = 0;
      max = 11;
    }

    if (this.range === 'yearexperience') {
      min = 0;
      max = 100;
    }

    if (isNaN(parsedVal) || parsedVal < min || parsedVal > max) {
      event.target.value = this.clamp(parsedVal, min, max).toString();
    } else if (this.range === 'normal' ) {
      const decimalCount = this.getDecimalCount(parsedVal);
      if (decimalCount > 1) {
        event.target.value = parsedVal.toFixed(1);
      } else if ((decimalCount === 1 && inputVal.endsWith('.0')) || (decimalCount === 2 && inputVal.endsWith('.00'))) {
        inputVal = parsedVal.toFixed(0);
        event.target.value = inputVal;
      }
    }
    else if ( this.range === 'sacle10' || this.range === 'scale4') {
      const decimalCount = this.getDecimalCount(parsedVal);
      if (decimalCount > 2) {
        event.target.value = parsedVal.toFixed(1);
      } else if ((decimalCount === 1 && inputVal.endsWith('.0')) || (decimalCount === 2 && inputVal.endsWith('.00'))) {
        inputVal = parsedVal.toFixed(0);
        event.target.value = inputVal;
      }
    }
  }

  clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
  }

  getDecimalCount(num: number): number {
    if (Math.floor(num) === num) return 0;
    return num.toString().split('.')[1]?.length || 0;
  }

}
