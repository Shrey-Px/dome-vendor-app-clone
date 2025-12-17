import { Component } from '@angular/core';
import { DomeServiceService } from './shared/service/dome-service.service';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { NgxUiLoaderService } from 'ngx-ui-loader';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  venueList: any = [];
  venue: any = {};
  currentUrl: string = '';
  constructor(private domeService: DomeServiceService, private router: Router, private authService: AuthService,
    private ngxLoader: NgxUiLoaderService) { }
  ngOnInit() {
    setInterval(() => {
      if (!this.authService.isAuthenticated()) {
        this.router.navigate(['/vision-badminton/login']);
      }
    }, 60000);
    this.ngxLoader.start();
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd)
      )
      .subscribe(event => {
        this.currentUrl = event.urlAfterRedirects;
      });
    //   this.domeService.getVenueList().subscribe({
    //     next: (res:any) => { this.venueList = res },
    //     error: (err:any) => { console.error('Error:', err) }
    //   });
    this.domeService.venueDetails('68cad6b20a06da55dfb88af5').subscribe({
      next: (res: any) => {
        this.venue = res;
        this.domeService.setVenueDetails(this.venue);
      },
      error: (err: any) => { console.error('Error:', err) }
    });
    this.ngxLoader.stop();
  }
}
