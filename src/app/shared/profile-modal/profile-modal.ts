import { Component, HostListener, OnInit, computed, inject, output, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ProfileService, ProfileUpdate } from '../../core/services/profile.service';
import { AuthService } from '../../core/services/auth-service';
import { RegistrationService } from '../../core/services/registeration-services';
import { ServiceCatalogService } from '../../core/services/service-catalog.services';

// New password and confirm password must match.
function matchPasswords(group: AbstractControl): ValidationErrors | null {
  const n = group.get('newPassword')?.value;
  const c = group.get('confirmPassword')?.value;
  return n && c && n !== c ? { mismatch: true } : null;
}

@Component({
  selector: 'app-profile-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './profile-modal.html',
  styleUrl: './profile-modal.css',
})
export class ProfileModal implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private registration = inject(RegistrationService);
  private catalog = inject(ServiceCatalogService);
  readonly profileService = inject(ProfileService);

  closed = output<void>();

  // One component, two roles: everything below branches on this.
  readonly isEmployee = computed(() => this.auth.session()?.role === 'employee');
  readonly roleLabel = computed(() => (this.isEmployee() ? 'Professional' : 'Customer'));

  // ----- profile edit state -----
  editing = signal(false);
  saving = signal(false);
  saveError = signal('');
  saveOk = signal('');

  // ----- employee-only state -----
  professions = signal<string[]>([]);
  professionsLoading = signal(false);
  professionsError = signal(false);
  private chosen = signal<(string | null)[]>([null, null, null]);
  profession2Options = computed(() => this.professions().filter((p) => p !== this.chosen()[0]));
  profession3Options = computed(() => this.professions().filter((p) => p !== this.chosen()[0] && p !== this.chosen()[1]));

  aadharVerified = signal(false);
  panVerified = signal(false);
  aadharMessage = signal('');
  panMessage = signal('');

  // ----- password state -----
  passwordOpen = signal(false);
  showPasswords = signal(false);
  pwSaving = signal(false);
  pwError = signal('');
  pwOk = signal('');

  readonly initials = computed(() => {
    const p = this.profileService.profile();
    return p ? ((p.firstName[0] ?? '') + (p.lastName[0] ?? '')).toUpperCase() : '';
  });

  private readonly messages: Record<string, string> = {
    firstName: 'Enter your first name',
    lastName: 'Enter your last name',
    phone: 'Enter a valid 10-digit mobile number',
    profession1: 'Pick your primary profession',
    aadharNumber: 'Aadhar must be 12 digits',
    panNumber: 'PAN format: ABCDE1234F',
  };

  profileForm: FormGroup;

  passwordForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: matchPasswords },
  );

  constructor() {
    // Fields both roles have.
    this.profileForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(50)]],
      lastName: ['', [Validators.required, Validators.maxLength(50)]],
      phone: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
    });
    // Extra fields only for employees.
    if (this.isEmployee()) this.addEmployeeControls();
  }

  // Flow: popup opens -> fetch fresh data; employees also load the profession list.
  ngOnInit(): void {
    this.profileService.load();
    if (this.isEmployee()) this.loadProfessions();
  }

  // ---------- employee-only setup ----------
  private addEmployeeControls(): void {
    const f = this.profileForm;
    f.addControl('profession1', this.fb.control<string | null>(null, Validators.required));
    f.addControl('profession2', this.fb.control<string | null>(null));
    f.addControl('profession3', this.fb.control<string | null>(null));
    // Blank = keep the saved number. If typed, it must match the format AND be verified before saving.
    f.addControl('aadharNumber', this.fb.control('', Validators.pattern('^[0-9]{12}$')));
    f.addControl('panNumber', this.fb.control('', Validators.pattern('^[A-Z]{5}[0-9]{4}[A-Z]{1}$')));

    // Editing a number after verifying it clears the verified flag.
    f.get('aadharNumber')!.valueChanges.subscribe(() => { this.aadharVerified.set(false); this.aadharMessage.set(''); });
    f.get('panNumber')!.valueChanges.subscribe(() => { this.panVerified.set(false); this.panMessage.set(''); });

    ['profession1', 'profession2', 'profession3'].forEach((n) =>
      f.get(n)!.valueChanges.subscribe(() => this.syncProfessions()),
    );
  }

  loadProfessions(): void {
    this.professionsLoading.set(true);
    this.professionsError.set(false);
    this.catalog.getAllServices().subscribe({
      next: (list) => { this.professions.set(list); this.professionsLoading.set(false); },
      error: () => { this.professionsError.set(true); this.professionsLoading.set(false); },
    });
  }

  // Same rules as registration: no duplicates, and 2 unlocks after 1, 3 after 2.
  private syncProfessions(): void {
    const p1 = this.profileForm.get('profession1')!;
    const p2 = this.profileForm.get('profession2')!;
    const p3 = this.profileForm.get('profession3')!;
    const quiet = { emitEvent: false };

    if (p2.value !== null && p2.value === p1.value) p2.setValue(null, quiet);
    if (p3.value !== null && (p3.value === p1.value || p3.value === p2.value)) p3.setValue(null, quiet);

    if (p1.value === null) { p2.setValue(null, quiet); p2.disable(quiet); } else { p2.enable(quiet); }
    if (p2.value === null) { p3.setValue(null, quiet); p3.disable(quiet); } else { p3.enable(quiet); }

    this.chosen.set([p1.value, p2.value, p3.value]);
  }

  // ---------- identity verification (employee) ----------
  private fullName(): string {
    const f = (this.profileForm.get('firstName')?.value ?? '').trim();
    const l = (this.profileForm.get('lastName')?.value ?? '').trim();
    return `${f} ${l}`.trim();
  }

  verifyAadhar(): void {
    const c = this.profileForm.get('aadharNumber')!;
    if (!c.value || c.invalid) { this.aadharMessage.set('Enter a valid 12-digit Aadhar number first'); return; }
    if (!this.fullName()) { this.aadharMessage.set('Enter first and last name first'); return; }

    this.registration.verifyAadhar(this.fullName(), c.value).subscribe({
      next: (res) => { this.aadharVerified.set(res.verified); this.aadharMessage.set(res.message); },
      error: (err) => { this.aadharVerified.set(false); this.aadharMessage.set(err.error?.message || 'Verification failed'); },
    });
  }

  verifyPan(): void {
    const c = this.profileForm.get('panNumber')!;
    if (!c.value || c.invalid) { this.panMessage.set('Enter a valid PAN number first'); return; }
    if (!this.fullName()) { this.panMessage.set('Enter first and last name first'); return; }

    this.registration.verifyPan(this.fullName(), c.value).subscribe({
      next: (res) => { this.panVerified.set(res.verified); this.panMessage.set(res.message); },
      error: (err) => { this.panVerified.set(false); this.panMessage.set(err.error?.message || 'Verification failed'); },
    });
  }

  upperPan(): void {
    const c = this.profileForm.get('panNumber');
    const v: string = c?.value ?? '';
    if (v !== v.toUpperCase()) c?.setValue(v.toUpperCase(), { emitEvent: false });
  }

  // ---------- edit / save ----------
  // Flow: Edit clicked -> copy the saved values into the form -> show inputs.
  // Aadhar and PAN start blank on purpose: blank means "keep the saved one".
  startEdit(): void {
    const p = this.profileService.profile();
    if (!p) return;

    this.profileForm.patchValue({ firstName: p.firstName, lastName: p.lastName, phone: p.phone });

    if (this.isEmployee()) {
      const list = p.professionList ?? [];
      this.profileForm.patchValue(
        { profession1: list[0] ?? null, profession2: list[1] ?? null, profession3: list[2] ?? null,
          aadharNumber: '', panNumber: '' },
        { emitEvent: false },
      );
      this.syncProfessions();
      this.aadharVerified.set(false); this.panVerified.set(false);
      this.aadharMessage.set(''); this.panMessage.set('');
    }

    this.saveError.set('');
    this.saveOk.set('');
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.editing.set(false);
    this.saveError.set('');
  }

  // Flow: validate -> build the payload for this role -> PUT -> show values again, sync the name in the menu.
  save(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    const v = this.profileForm.getRawValue();
    let payload: ProfileUpdate = { firstName: v.firstName.trim(), lastName: v.lastName.trim(), phone: v.phone };

    if (this.isEmployee()) {
      // A new Aadhar/PAN must be verified before it can be saved.
      if (v.aadharNumber && !this.aadharVerified()) { this.aadharMessage.set('Verify the new Aadhar number first'); return; }
      if (v.panNumber && !this.panVerified()) { this.panMessage.set('Verify the new PAN number first'); return; }

      payload = {
        ...payload,
        professionList: [v.profession1, v.profession2, v.profession3].filter((x: string | null): x is string => !!x),
        ...(v.aadharNumber ? { aadharNumber: v.aadharNumber } : {}),
        ...(v.panNumber ? { panNumber: v.panNumber } : {}),
      };
    }

    this.saving.set(true);
    this.saveError.set('');

    this.profileService.update(payload).subscribe({
      next: (p) => {
        this.saving.set(false);
        this.editing.set(false);
        this.saveOk.set('Profile updated');
        this.auth.updateName(`${p.firstName} ${p.lastName}`);
      },
      error: (err) => {
        this.saving.set(false);
        this.saveError.set(
          err?.error?.message ||
            (err.status === 409 ? 'This phone, Aadhar or PAN is already registered.' : 'Could not update the profile. Please try again.'),
        );
      },
    });
  }

  // ---------- password ----------
  togglePassword(): void {
    if (this.passwordOpen()) this.passwordForm.reset();
    this.pwError.set('');
    this.pwOk.set('');
    this.passwordOpen.update((v) => !v);
  }

  savePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.pwSaving.set(true);
    this.pwError.set('');
    this.pwOk.set('');

    this.profileService.changePassword(currentPassword, newPassword).subscribe({
      next: () => { this.pwSaving.set(false); this.pwOk.set('Password updated successfully'); this.passwordForm.reset(); },
      error: (err) => {
        this.pwSaving.set(false);
        this.pwError.set(err?.error?.message || (err.status === 400 ? 'Current password is incorrect.' : 'Could not update the password. Please try again.'));
      },
    });
  }

  // ---------- error text ----------
  fieldError(name: string): string {
    const c = this.profileForm.get(name);
    if (!c || !c.invalid || !(c.touched || c.dirty)) return '';
    return this.messages[name] ?? 'Invalid value';
  }

  passwordError(name: 'currentPassword' | 'newPassword' | 'confirmPassword'): string {
    const c = this.passwordForm.controls[name];
    if (!c.touched || c.valid) return '';
    if (c.hasError('required')) return 'This field is required';
    if (c.hasError('minlength')) return 'At least 6 characters';
    return 'Invalid value';
  }

  passwordsMismatch(): boolean {
    return this.passwordForm.hasError('mismatch') && this.passwordForm.controls.confirmPassword.touched;
  }

  // Backdrop click and Escape only close the popup when nothing would be lost.
  onBackdrop(): void {
    if (!this.editing() && this.passwordForm.pristine) this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.onBackdrop();
  }
}