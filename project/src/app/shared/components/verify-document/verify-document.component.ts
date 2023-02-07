import { Component } from '@angular/core';

@Component({
  selector: 'hb-verify-document',
  templateUrl: './verify-document.component.html',
  styleUrls: ['./verify-document.component.scss']
})
export class DocumentVerificationComponent {
  date1: Date | undefined;
  value: number = 0;
  ngOnInit(): void {
    let interval = setInterval(() => {
        this.value = this.value + Math.floor(Math.random() * 10) + 1;
        if (this.value >= 100) {
            this.value = 100;
            clearInterval(interval);
        }
    }, 2000);
}
}
