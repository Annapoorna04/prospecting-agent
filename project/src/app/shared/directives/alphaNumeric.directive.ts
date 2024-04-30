import { Directive, ElementRef, HostListener } from '@angular/core';

@Directive({
    selector: '[alphaNumeric]'
})
export class AlphanumericDirective {

    constructor(private el: ElementRef) { }

    @HostListener('input', ['$event'])
    onInput(event: any) {
        const input = event.target;
        const cleanedValue = input.value.replace(/[^a-zA-Z0-9\s]/g, ''); // Remove non-alphanumeric characters except spaces
        input.value = cleanedValue;
    }
}


