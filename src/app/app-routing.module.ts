import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { HomePage } from './home/home.page';
import { AttendanceSummaryComponent } from './pages/attendance-summary/attendance-summary.component';
import { SmartPunchComponent } from './pages/smart-punch/smart-punch.component';
import { AttendanceDetailComponent } from './pages/attendance-detail/attendance-detail.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { LeaveEntryComponent } from './pages/leave-entry/leave-entry.component';
import { PasswordChangeComponent } from './login/password-change/password-change.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { LeaveApprovalComponent } from './pages/leave-approval/leave-approval.component';
import { AuthGuard } from './services/auth.guard';

const routes: Routes = [
   
  {
    path: 'home',
    canActivate: [AuthGuard],
    loadChildren: () => import('./home/home.module').then( m => m.HomePageModule)
  },
  {
    path: 'message/:id',
    canActivate: [AuthGuard],
    loadChildren: () => import('./view-message/view-message.module').then( m => m.ViewMessagePageModule)
  },
  {
    path: 'login',
    loadChildren: () => import('./login/login.module').then(m => m.LoginModule)
  },
  {
    path: 'page',
    canActivate: [AuthGuard],
    loadChildren: () => import('./pages/page.module').then(m => m.PageModule)
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
   
     {
      path: 'attendancesummary',
      canActivate: [AuthGuard],
      component: AttendanceSummaryComponent
    },
      {
        path: 'Check-Out',
        canActivate: [AuthGuard],
        component:  CheckoutComponent
      }
    ,  {
      path: 'smartpunch',
      canActivate: [AuthGuard],
      component: SmartPunchComponent
    },
      {
        path: 'leaveentry',
        canActivate: [AuthGuard],
        component:  LeaveEntryComponent
      },
      {
        path: 'attendancedetail',
        canActivate: [AuthGuard],
        component:  AttendanceDetailComponent
      },
      {
        path: 'profile',
        canActivate: [AuthGuard],
        component: ProfileComponent
      },
      {
        path: 'leave-approval',
        canActivate: [AuthGuard],
        component: LeaveApprovalComponent
      }

];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }
