import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
// Use the SAME imports/injection as your customer dashboard for these two:
import { ProfileMenu } from '../../shared/profile-menu/profile-menu';
// import { SessionService } from '.../session.service';

interface NextJob { service: string; time: string; area: string; }
interface Stats { newRequests: number; todayJobs: number; weekEarnings: number; rating: number; }

const MESSAGES = [
  'Every job you finish makes someone’s day easier.',
  'Your work keeps real homes running. Thank you.',
  'Good service builds trust, and you build it daily.',
  'Customers remember reliable people. That is you.',
  'Small jobs done well become big reputations.',
  'Take a breath, stay safe, do great work today.',
  'Five-star work starts with showing up on time.',
];

@Component({
  selector: 'app-employee-dashboard',
  standalone: true,
  imports: [RouterLink , ProfileMenu],
  templateUrl: './employee-dashboard.html',
  styleUrl: './employee-dashboard.css',
})
export class EmployeeDashboard {
  // Same as customer dashboard: session = inject(SessionService).session
  session = signal<{ name?: string } | null>(null); // TODO: replace with your real session signal

  online = signal(true);

  // TODO: replace with API data (GET /api/employee/dashboard)
  stats = signal<Stats>({ newRequests: 3, todayJobs: 2, weekEarnings: 4850, rating: 4.8 });
  nextJob = signal<NextJob | null>({ service: 'Appliance Servicing', time: '2:30 PM', area: 'Salt Lake' });

  firstName = computed(() => (this.session()?.name ?? 'Partner').split(' ')[0]);

  greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  };

  // Same message all day, changes daily
  message = signal(MESSAGES[Math.floor(Date.now() / 86_400_000) % MESSAGES.length]);

  toggleOnline() {
    this.online.set(!this.online());
    // TODO: PATCH /api/employee/availability { online }
  }
}
