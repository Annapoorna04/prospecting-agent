import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-verify-identity',
  templateUrl: './verify-identity.component.html',
  styleUrls: ['./verify-identity.component.scss']
})
export class IdentityVerificationComponent {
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
images = {
  kyc: `${environment.imageSrc}/kyc.webp`,
}
}
