import { Directive, HostListener, ElementRef } from '@angular/core';

@Directive({
  selector: '[appNumbersOnly]'
})
export class NumbersOnlyDirective {

  constructor(private el: ElementRef) {}

  @HostListener('keydown', ['$event']) onKeyDown(event: KeyboardEvent) {
    const allowedKeys = [
      'Backspace', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'Delete', 'Control', 'Meta'
    ];

    // Allow only numeric characters and the specified allowed keys
    if (allowedKeys.includes(event.key) || /\d/.test(event.key)) {
      return; // Allow the key to be pressed
    } else {
      event.preventDefault(); // Prevent the key from being pressed
    }
  }
}
