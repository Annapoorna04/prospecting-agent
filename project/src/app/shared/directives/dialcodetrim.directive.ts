import { Directive, ElementRef, HostListener, Input, Renderer2 } from '@angular/core';

@Directive({
  selector: '[appTrimDialCode]'
})
export class TrimDialCodeDirective {
  @Input('appTrimDialCode') dialCode: string | undefined;

  constructor(private el: ElementRef, private renderer: Renderer2) {}

  @HostListener('blur') onBlur() {
    const inputElement = this.el.nativeElement as HTMLInputElement;
    console.log(inputElement);
    console.log(this.dialCode?.replace('+',''));
    
    const value = inputElement.value;

    if (this.dialCode && value.startsWith(this.dialCode?.replace('+',''))) {
      const trimmedValue = value.substring(this.dialCode?.replace('+','').length);
      this.renderer.setProperty(inputElement, 'value', trimmedValue);
    }
  }
}
