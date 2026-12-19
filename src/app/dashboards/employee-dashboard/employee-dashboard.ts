import { Component, computed, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
// Adjust these two imports to match your customer dashboard
import { ProfileMenu } from '../../shared/profile-menu/profile-menu';
import { AuthService } from '../../core/services/auth-service';

@Component({
  selector: 'app-employee-dashboard',
  standalone: true,
  imports: [RouterLink, ProfileMenu],
  templateUrl: './employee-dashboard.html',
  styleUrls: ['./employee-dashboard.css'],
  
})
export class EmployeeDashboard {
  // Use the same session signal as the customer dashboard, e.g.:
  session = inject(AuthService).session;

  online = signal(true);
  message = 'Every job you finish makes a home run better. Thank you for the work you do.';

  // Replace with API data (GET /api/worker/dashboard-summary)
  stats = { newRequests: 3, todayJobs: 2, weekEarnings: '4,850', rating: '4.8' };

  firstName = computed(() => (this.session()?.name ?? 'Partner').split(' ')[0]);
  greeting = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  });
}
