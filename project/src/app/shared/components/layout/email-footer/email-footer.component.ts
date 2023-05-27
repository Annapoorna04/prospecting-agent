import { Component } from '@angular/core';

@Component({
  selector: 'hb-email-footer',
  templateUrl: './email-footer.component.html'
})
export class EmailFooterComponent {
  visible!: boolean;
  showDialog() {
      this.visible = true;
  }
}
