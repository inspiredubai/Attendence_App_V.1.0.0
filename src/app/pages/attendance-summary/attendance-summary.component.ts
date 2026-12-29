import { Component, OnInit, ViewChild } from '@angular/core';
import { UntypedFormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { IonSelect, NavController } from '@ionic/angular';
import { DataService } from 'src/app/services/data.service';
import { ToastService } from 'src/app/services/toast.service';
import { LoginService } from 'src/app/services/login.service';

@Component({
  selector: 'app-attendance-summary',
  templateUrl: './attendance-summary.component.html',
  styleUrls: ['./attendance-summary.component.scss'],
  standalone: false,

})
export class AttendanceSummaryComponent implements OnInit {
  popoverOpen = false;
  popoverEvent: any = null;
  SummeryFromGroup: any;
  ListData: any;
  fromdate: Date | undefined;
  enddate: Date | undefined;
  searchTerm = '';
  modeFilter: 'all' | 'in' | 'out' = 'all';
  isLoading = false;
  hasSearched = false;
  userDetails: any;
  sortKey: 'punchDate' | 'punchMode' | 'punchTime' = 'punchDate';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 1;
  pageSize = 10;
  constructor(private navCtrl: NavController,
    private router: Router,
    private fb: UntypedFormBuilder,
    private dataservice: DataService, private toastService: ToastService,
    private apiLogin: LoginService
  ) { }

  openPopover(event: Event) {
    this.popoverEvent = event;
    this.popoverOpen = true;
  }

  selectOption(option: string) {
    console.log('Selected:', option);
    this.popoverOpen = false;

    if (option === 'logout') {
      this.logout();
    }
  }

  logout() {
    this.apiLogin.logout();
    this.router.navigate(['/login']);
  }

  ngOnInit() {
    this.userDetails = this.apiLogin.currentUser || {};
    this.SummeryFromGroup = this.fb.group({
      FromDate: [this.getTodayDateString()],
      ToDate: [this.getTodayDateString()],


    });
  }

    goToChangePassword() {
    this.router.navigate(['/login/passwordchange']); // Adjust the route path accordingly
  }
  getTodayDateString(): string {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0'); // Month is 0-based
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  
  getReport() {
    const fromDate = this.SummeryFromGroup.get('FromDate')?.value || "01-01-1900";
    const toDate = this.SummeryFromGroup.get('ToDate')?.value || "01-01-1900";

    let payload = {
      FromDate: fromDate,
      ToDate: toDate
    };

    this.isLoading = true;
    this.hasSearched = true;
    this.page = 1;
    this.dataservice.Reportattendancedatal(payload).subscribe({
      next: (res) => {
        this.ListData = res;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.toastService.presentToastErrror('Unable to load attendance summary.');
      }
    });
  }

  toggleSort(key: 'punchDate' | 'punchMode' | 'punchTime'): void {
    if (this.sortKey === key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDir = 'asc';
    }
    this.page = 1;
  }

  get listItems(): any[] {
    return Array.isArray(this.ListData) ? this.ListData : [];
  }

  get checkInCount(): number {
    return this.listItems.filter(item => item?.punchMode != true && item?.punchMode !== 'true').length;
  }

  get checkOutCount(): number {
    return this.listItems.filter(item => item?.punchMode == true || item?.punchMode === 'true').length;
  }

  get filteredList(): any[] {
    const term = this.searchTerm.trim().toLowerCase();
    const filtered = this.listItems.filter(item => {
      const isOut = item?.punchMode == true || item?.punchMode === 'true';
      if (this.modeFilter === 'in' && isOut) return false;
      if (this.modeFilter === 'out' && !isOut) return false;
      if (!term) return true;
      const hay = `${item?.punchDate ?? ''} ${isOut ? 'checkout check-out' : 'checkin check-in'} ${item?.punchTime ?? ''}`.toLowerCase();
      return hay.includes(term);
    });

    const dir = this.sortDir === 'asc' ? 1 : -1;
    return filtered.sort((a, b) => {
      if (this.sortKey === 'punchMode') {
        const av = a?.punchMode == true || a?.punchMode === 'true' ? 1 : 0;
        const bv = b?.punchMode == true || b?.punchMode === 'true' ? 1 : 0;
        return (av - bv) * dir;
      }
      const av = String(a?.[this.sortKey] ?? '');
      const bv = String(b?.[this.sortKey] ?? '');
      return av.localeCompare(bv) * dir;
    });
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredList.length / this.pageSize));
  }

  get pagedList(): any[] {
    const safePage = Math.min(this.page, this.totalPages);
    const start = (safePage - 1) * this.pageSize;
    return this.filteredList.slice(start, start + this.pageSize);
  }

  get pageStart(): number {
    return this.filteredList.length === 0 ? 0 : (Math.min(this.page, this.totalPages) - 1) * this.pageSize + 1;
  }

  get pageEnd(): number {
    return Math.min(Math.min(this.page, this.totalPages) * this.pageSize, this.filteredList.length);
  }

  changePage(delta: number): void {
    const next = this.page + delta;
    if (next >= 1 && next <= this.totalPages) {
      this.page = next;
    }
  }

  onPageSizeChange(size: number): void {
    this.pageSize = Number(size) || 10;
    this.page = 1;
  }

}
