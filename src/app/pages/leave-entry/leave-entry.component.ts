import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { UntypedFormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonModal } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { DataService } from 'src/app/services/data.service';
import { ToastService } from 'src/app/services/toast.service';
import { LoginService } from 'src/app/services/login.service';

@Component({
  selector: 'app-leave-entry',
  templateUrl: './leave-entry.component.html',
  styleUrls: ['./leave-entry.component.scss'],
  standalone: false,

})
export class LeaveEntryComponent implements OnInit, OnDestroy {
  leaves: any
  popoverOpen = false;
  popoverEvent: any = null;
  leaveEntryFromGroup: any;
  isModalOpen = false;
  leavetypeArray: any;
  leavetypeList: any;
  userDetails: any;
  leaveSearch = '';
  statusFilter: 'all' | '0' | '1' | '2' = 'all';
  isLoadingList = false;
  sortKey: 'leaveDataFrom' | 'leaveDataTo' | 'leaveDataType' | 'status' = 'leaveDataFrom';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 1;
  pageSize = 10;
  isRemarksRequired = true;
  private leaveTypeSub?: Subscription;

  setOpen(isOpen: boolean) {
    this.isModalOpen = isOpen;
    if (isOpen) {
      this.leaves = null;
      this.GetAlLeaveRequest();
    }
  }

  constructor(
    private router: Router,
    private fb: UntypedFormBuilder,
    private dataservice: DataService,
    private toastService: ToastService,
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
  goToChangePassword() {
    this.router.navigate(['/login/passwordchange']); // Adjust the route path accordingly
    this.popoverOpen = false;

  }
  ngOnInit() {
    this.userDetails = JSON.parse(localStorage.getItem('userDetails') || '{}');
    this.leaveEntryFromGroup = this.fb.group({
      fromDate: [this.getTodayDateString(), [Validators.required]],
      toDate: [this.getTodayDateString(), [Validators.required]],
      remarks: [null, [Validators.required]],
      leaveType: [null, [Validators.required]],
    });
    this.leaveTypeSub = this.leaveEntryFromGroup.get('leaveType')?.valueChanges.subscribe((value: any) => {
      this.updateRemarksValidator(value);
    });
    // this.GetAlLeaveRequest()
    this.GetAllHrLeaveType();
  }

  ngOnDestroy(): void {
    this.leaveTypeSub?.unsubscribe();
  }

  private updateRemarksValidator(leaveTypeValue: any): void {
    const remarksCtrl = this.leaveEntryFromGroup?.get('remarks');
    if (!remarksCtrl) return;

    const label = leaveTypeValue === null || leaveTypeValue === undefined || leaveTypeValue === ''
      ? ''
      : String(this.getleaveTypeById(leaveTypeValue) || '').trim().toLowerCase();
    const isAnnualLeave = /\ban+ual\b/.test(label);

    this.isRemarksRequired = !isAnnualLeave;
    if (isAnnualLeave) {
      remarksCtrl.clearValidators();
    } else {
      remarksCtrl.setValidators([Validators.required]);
    }
    remarksCtrl.updateValueAndValidity({ emitEvent: false });
  }
  submit() {
    if (this.leaveEntryFromGroup.invalid) {
      this.leaveEntryFromGroup.markAllAsTouched();
      return;
    }

    const fromDateValue = this.leaveEntryFromGroup.get('fromDate')?.value;
    const toDateValue = this.leaveEntryFromGroup.get('toDate')?.value;
    const fromDate = new Date(`${fromDateValue}T00:00:00`);
    const toDate = new Date(`${toDateValue}T00:00:00`);
    const diffTime = Math.abs(toDate.getTime() - fromDate.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
    const rejoiningDate = new Date(toDate);
    rejoiningDate.setDate(rejoiningDate.getDate() + 1);
    const rejoiningDateValue = this.getDateString(rejoiningDate);
    const today = this.getTodayDateString();

    const staffId = this.userDetails?.staff_id || this.userDetails?.userId;

    const payload = {
      lappCode: null,
      staffId: staffId,
      leavetypeId: this.leaveEntryFromGroup.get('leaveType')?.value,
      appLeaveFrom: `${fromDateValue}T00:00:00`,
      appLeaveTo: `${toDateValue}T00:00:00`,
      noofdays: diffDays,
      rejoiningDate: `${rejoiningDateValue}T00:00:00`,
      leaveStart: `${fromDateValue}T00:00:00`,
      reason: this.leaveEntryFromGroup.get('remarks')?.value,
      contactDetails: '',
      applicationDate: `${today}T00:00:00`,
      approvalDate: null,
      lastrejoindate: null,
      leaveCanDate: null,
      leaveCanAppDate: null,
      Passport: 'In',
      PassportIn: true,
      PassportOut: true,
    };
    this.dataservice.InsertHrLeaveMaster(payload).subscribe((res) => {
      if (res) {
        this.toastService.presentToast("Leave Applied");
       this.leaveEntryFromGroup.reset();
      this.leaveEntryFromGroup.get('fromDate')?.setValue(this.getTodayDateString());
      this.leaveEntryFromGroup.get('toDate')?.setValue(this.getTodayDateString());

      } else {
        this.toastService.presentToastErrror("SomeThing Went Wrong");
      }
    }, () => {
      this.toastService.presentToastErrror("SomeThing Went Wrong");
    })
  }
GetAlLeaveRequest() {
  const staffId = this.userDetails?.staff_id || this.userDetails?.userId;
  if (staffId === null || staffId === undefined || staffId === '') {
    this.leaves = [];
    this.toastService.presentToastErrror('Unable to load leave requests because the employee ID is unavailable.');
    return;
  }

  this.isLoadingList = true;
  this.dataservice.GetEmployeeLeaves(staffId).subscribe({
    next: (res: any[]) => {
      this.isLoadingList = false;
      this.leaves = Array.isArray(res) ? res : [];
    },
    error: (error) => {
      this.isLoadingList = false;
      this.leaves = [];
      console.error('Error fetching leave requests:', error);
    }
  });
}
  GetAllHrLeaveType() {
    this.dataservice.GetAllHrLeaveType().subscribe((res) => {
      this.leavetypeArray = res;
      this.leavetypeList = this.leavetypeArray.map((kl: any) => ({
        label: kl.leaveType,
        value: kl.leaveTypeId,
      }));
      this.updateRemarksValidator(this.leaveEntryFromGroup?.get('leaveType')?.value);

    })

  }
  getTodayDateString(): string {
    const today = new Date();
    return this.getDateString(today);
  }

  private getDateString(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  getleaveTypeById(id: any) {
    return this.leavetypeList?.find((res: any) => res.value == id)?.label || '—';
  }
  onDelete(id: any) {
    this.dataservice.deleteLeaveRequestById(id).subscribe((res)=>{
      if(res!=null){
     this.GetAlLeaveRequest()
      this.toastService.presentToast("Deleted Successfully");
      }
    })
  }

  get leaveList(): any[] {
    return Array.isArray(this.leaves) ? this.leaves : [];
  }

  get approvedCount(): number {
    return this.leaveList.filter(l => l?.status == 1).length;
  }

  get pendingCount(): number {
    return this.leaveList.filter(l => l?.status == 0).length;
  }

  get rejectedCount(): number {
    return this.leaveList.filter(l => l?.status == 2).length;
  }

  toggleSort(key: 'leaveDataFrom' | 'leaveDataTo' | 'leaveDataType' | 'status'): void {
    if (this.sortKey === key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDir = 'asc';
    }
    this.page = 1;
  }

  get filteredLeaves(): any[] {
    const q = this.leaveSearch.trim().toLowerCase();
    const filtered = this.leaveList.filter(leave => {
      if (this.statusFilter !== 'all' && String(leave?.status) !== this.statusFilter) {
        return false;
      }
      if (!q) return true;
      const typeLabel = String(this.getleaveTypeById(leave?.leaveDataType) || '').toLowerCase();
      const statusLabel = leave?.status == 1 ? 'approved' : (leave?.status == 2 ? 'rejected' : 'pending');
      const dates = `${leave?.leaveDataFrom ?? ''} ${leave?.leaveDataTo ?? ''}`.toLowerCase();
      return typeLabel.includes(q) || statusLabel.includes(q) || dates.includes(q);
    });

    const dir = this.sortDir === 'asc' ? 1 : -1;
    return filtered.sort((a, b) => {
      if (this.sortKey === 'status') {
        return (Number(a?.status ?? 0) - Number(b?.status ?? 0)) * dir;
      }
      if (this.sortKey === 'leaveDataType') {
        return String(this.getleaveTypeById(a?.leaveDataType)).localeCompare(
          String(this.getleaveTypeById(b?.leaveDataType))
        ) * dir;
      }
      return String(a?.[this.sortKey] ?? '').localeCompare(String(b?.[this.sortKey] ?? '')) * dir;
    });
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredLeaves.length / this.pageSize));
  }

  get pagedLeaves(): any[] {
    const safePage = Math.min(this.page, this.totalPages);
    const start = (safePage - 1) * this.pageSize;
    return this.filteredLeaves.slice(start, start + this.pageSize);
  }

  get pageStart(): number {
    return this.filteredLeaves.length === 0 ? 0 : (Math.min(this.page, this.totalPages) - 1) * this.pageSize + 1;
  }

  get pageEnd(): number {
    return Math.min(Math.min(this.page, this.totalPages) * this.pageSize, this.filteredLeaves.length);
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

  get requestedDaysPreview(): number {
    const fromVal = this.leaveEntryFromGroup?.get('fromDate')?.value;
    const toVal = this.leaveEntryFromGroup?.get('toDate')?.value;
    if (!fromVal || !toVal) return 0;
    const diff = Math.abs(new Date(toVal).getTime() - new Date(fromVal).getTime());
    return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  }

  selectLeaveType(value: any): void {
    const ctrl = this.leaveEntryFromGroup?.get('leaveType');
    ctrl?.setValue(value);
    ctrl?.markAsTouched();
  }

  get selectedLeaveTypeLabel(): string {
    const val = this.leaveEntryFromGroup?.get('leaveType')?.value;
    if (val === null || val === undefined || val === '') return '';
    return this.getleaveTypeById(val);
  }

  get remarksLength(): number {
    const val = this.leaveEntryFromGroup?.get('remarks')?.value;
    return val ? String(val).length : 0;
  }
}
