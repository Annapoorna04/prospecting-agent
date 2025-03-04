import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({
  selector: '[hbMaxNumber]',
})
export class MaxNumberDirective {

  @Input('hbMaxNumber') maxNumber!: number | string;

  constructor(private el: ElementRef) {}

  @HostListener('input', ['$event']) onInput(event: Event) {
    const input = event.target as HTMLInputElement;
    let value = parseFloat(input.value);

    if (!isNaN(value) && value > +this.maxNumber) {
      input.value = this.maxNumber.toString();
      event.preventDefault();
    }
  }

}
