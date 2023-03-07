import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-page-not-found',
  templateUrl: './page-not-found.component.html',
  styleUrls: ['./page-not-found.component.scss']
})
export class PageNotFoundComponent {
images = {
  grass: `${environment.imageSrc}/grass.png`,
  error: `${environment.imageSrc}/error.gif`
};

}
