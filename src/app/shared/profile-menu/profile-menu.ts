import { Component, ElementRef, HostListener, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AddressPicker } from '../address-picker/address-picker';
import { ProfileModal } from '../profile-modal/profile-modal';
import { AuthService } from '../../core/services/auth-service';
import { ProfileService } from '../../core/services/profile.service';
import { AddressService } from '../../core/services/address.service';

interface MenuItem {
  label: string;
  icon: string;
  route?: string;                       // navigate to a page
  action?: 'profile' | 'addresses';     // or open a popup
}

@Component({
  selector: 'app-profile-menu',
  standalone: true,
  imports: [AddressPicker, ProfileModal],
  templateUrl: './profile-menu.html',
  styleUrl: './profile-menu.css',
})
export class ProfileMenu {
  private router = inject(Router);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private auth = inject(AuthService);
  private profileService = inject(ProfileService);
  private addressService = inject(AddressService);

  // Role comes from the login session, so one menu serves customers and employees.
  readonly isEmployee = computed(() => this.auth.session()?.role === 'employee');
  readonly roleLabel = computed(() => (this.isEmployee() ? 'Professional' : 'Customer'));

  // Name shown in the dropdown, passed in by the dashboard from the session.
  name = input('Customer');

  open = signal(false);            // dropdown open/closed
  addressesOpen = signal(false);   // Saved Addresses popup
  profileOpen = signal(false);     // My Profile popup

  initials = computed(() =>
    this.name().split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase(),
  );

  // Menu entries. A computed, because the second entry depends on the role.
  items = computed<MenuItem[]>(() => [
    { label: 'My Profile', icon: '👤', action: 'profile' },
    {
      label: this.isEmployee() ? 'My Jobs' : 'My Bookings',
      icon: '📋',
      route: this.isEmployee() ? '/employee/jobs' : '/customer/bookings',   // replace '/employee/jobs' with your real route
    },
    { label: 'Saved Addresses', icon: '📍', action: 'addresses' },
  ]);

  toggle(): void {
    this.open.update((v) => !v);
  }

  // Flow: close the dropdown, then either open a popup (action) or go to a page (route).
  onItemClick(item: MenuItem): void {
    this.open.set(false);

    if (item.action === 'profile') {
      this.profileOpen.set(true);
    } else if (item.action === 'addresses') {
      this.addressesOpen.set(true);
    } else if (item.route) {
      this.router.navigate([item.route]);
    }
  }

  // Flow: close the dropdown -> clear the session -> clear cached per-user data -> go to the login page.
  logout(): void {
    this.open.set(false);
    this.auth.logout();
    this.profileService.clear();
    this.addressService.clear();
    this.router.navigate(['/']);
  }

  // Close the dropdown when clicking anywhere outside the menu.
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}