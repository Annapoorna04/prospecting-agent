import { Directive, ElementRef, HostListener } from '@angular/core';

@Directive({
  selector: '[appNoConsecutiveDashes]'
})
export class NoConsecutiveDashesDirective {

  constructor(private el: ElementRef) {}

  // Listen to the 'keydown' event to prevent unwanted dash input
  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const input = this.el.nativeElement as HTMLInputElement;
    const currentValue = input.value;
    const cursorPosition = input.selectionStart || 0;
    const key = event.key;

    // Allow control keys (Backspace, Delete, Arrow keys, etc.)
    if (this.isControlKey(event)) {
      return;
    }

    // If the pressed key is not a dash, allow it
    if (key !== '-') {
      return;
    }

    // Prevent dash if:
    // 1. Dash is being added at the start of the input
    if (cursorPosition === 0) {
      event.preventDefault();
      return;
    }

    // 2. The previous character is a dash (prevent consecutive dashes)
    if (currentValue[cursorPosition - 1] === '-') {
      event.preventDefault();
      return;
    }
  }

  // Listen to the 'blur' event to remove a trailing dash when the input loses focus
  @HostListener('blur')
  onBlur(): void {
    const input = this.el.nativeElement as HTMLInputElement;
    const value = input.value.trim();

    // Remove trailing dash if present
    if (value.endsWith('-')) {
      input.value = value.slice(0, -1);
    }
  }

  // Check if the pressed key is a control key
  private isControlKey(event: KeyboardEvent): boolean {
    const controlKeys = [
      'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter', 'Escape', 'Shift', 'Control', 'Meta', 'Alt'
    ];
    return controlKeys.includes(event.key);
  }
}
