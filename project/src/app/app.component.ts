import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CoreModule } from './core/core.module';
import { CommonService } from './shared/services/common.service';
// import { UserService } from './shared/services/user.service';
import { CompanyService } from './features/company/services/company.service';
import { CandidateSharedService } from './shared/services/candidate.service';
import { AuthGuard } from './core/guards/auth.guard';
// import { BrowserModule } from '@angular/platform-browser';
// import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ RouterOutlet, CoreModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  providers: [CommonService, CompanyService, CandidateSharedService],
  host: {ngSkipHydration: 'true'}
})
export class AppComponent {
  title = 'hiperbrains-ui';
}
