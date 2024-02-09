import { Directive, HostListener, ElementRef } from '@angular/core';

@Directive({
  selector: '[appNumbersOnly]'
})
export class NumbersOnlyDirective {

  constructor(private el: ElementRef) {}

  @HostListener('input', ['$event']) onInput(event: any): void {
    const initialValue = this.el.nativeElement.value;
    const sanitizedValue = this.getSanitizedValue(initialValue);
    if (initialValue !== sanitizedValue) {
      this.el.nativeElement.value = sanitizedValue;
      event.stopPropagation();
    }
  }

  private getSanitizedValue(inputValue: string): string {
    // Regular expression to match whole numbers
    const regex = /^[0-9]*$/;
    return regex.test(inputValue) ? inputValue : '';
  }
}
