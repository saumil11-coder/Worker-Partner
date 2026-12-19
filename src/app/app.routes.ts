import { Routes } from '@angular/router';
import { Register } from './register/register'; 
import { RegisterAsCustomer } from './register/register-as-customer/register-as-customer';
// 1. Add this import for the employee component
import { RegisterAsEmployee } from './register/register-as-employee/register-as-employee'; 
import {CustomerDashboard} from './dashboards/customer-dashboard/customer-dashboard';
import {Bookmyservices} from './bookmyservices/bookmyservices';
import {EmployeeDashboard} from './dashboards/employee-dashboard/employee-dashboard';

import {roleGuard} from './core/services/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'employee/dashboard', component: EmployeeDashboard },
    { path: 'customer/dashboard', component: CustomerDashboard,
    canActivate: [roleGuard('customer')] },                        // [CHANGED] guard added
  { path: 'employee/dashboard', component: EmployeeDashboard,
     canActivate: [roleGuard('employee')] },  

  { 
    path: 'register', 
    component: Register,
    children: [
      { path: 'customer', component: RegisterAsCustomer },
      // 2. Uncomment this line to activate the route
      { path: 'employee', component: RegisterAsEmployee } 
    ]
  },
  { 
    path: 'home', 
    loadComponent: () => import('./home/home').then(m => m.Home) 
  },
  { path: '**', redirectTo: 'login' }
];