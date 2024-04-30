import { Directive, ElementRef, HostListener } from '@angular/core';

@Directive({
  selector: '[onlyAlphabets]'
})
export class OnlyAlphabetsDirective {

  constructor(private el: ElementRef) { }

  @HostListener('input', ['$event'])
  onInput(event: any) {
    const input = event.target;
    const cleanedValue = input.value.replace(/[^a-zA-Z\s]/g, ''); // Remove non-alphabetic characters except spaces
    input.value = cleanedValue;
  }
}
