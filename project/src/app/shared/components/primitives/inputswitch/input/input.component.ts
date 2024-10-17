import { Component, Input } from '@angular/core';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'hb-text',
  templateUrl: './input.component.html',
  styleUrls: ['./input.component.scss']
})
export class TextComponent {
  @Input() control: FormControl = new FormControl();
  @Input() label = '';
  @Input() type = 'text';
  @Input() placeholder = '';
  @Input() requiredErrorMessage = 'This field cannot be empty!';
  @Input() emailErrorMessage = 'Please enter valid email address!';
}
