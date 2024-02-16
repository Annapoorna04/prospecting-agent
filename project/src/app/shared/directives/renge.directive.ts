import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({
  selector: '[appNumberRange]'
})
export class NumberRangeDirective {

  @Input() range: 'normal' | 'extended' = 'normal';

  constructor(private el: ElementRef) { }

  @HostListener('input', ['$event']) onInput(event: any) {
    const inputVal = event.target.value;
    const parsedVal = parseInt(inputVal, 10);

    let min = 0;
    let max = 100;

    if (this.range === 'extended') {
      max = 1000;
    }

    if (isNaN(parsedVal) || parsedVal < min || parsedVal > max) {
      event.target.value = this.clamp(parsedVal, min, max).toString();
    }
  }

  clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
  }

}
