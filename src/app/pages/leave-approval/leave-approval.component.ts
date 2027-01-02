import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlertController, IonicModule, LoadingController } from '@ionic/angular';
import { DataService } from '../../services/data.service';
import { ToastService } from '../../services/toast.service';

export type ApprovalTab = 'pending' | 'approved' | 'rejected';

interface ApprovalStage {
  levelOrder: number;
  levelName: string;
  approverUserId: number;
  approverName: string;
  status: number;
  remarks?: string;
}

interface ApprovalRow {
  leavDataId: number;
  leaveEmpid: number;
  userName: string;
  leaveDataType: number;
  leaveDataFrom: string;
  leaveDataTo: string;
  leaveDays: number;
  remarks: string;
  status: number;
  currentLevel: number;
  maxLevel: number;
  currentPendingApproverId: number;
  currentPendingApproverName: string;
  canCurrentUserApprove: boolean;
  currentStageDescription: string;
  stages: ApprovalStage[];
  tabBucket: ApprovalTab;
  statusBadgeText: string;
  statusBadgeClass: 'is-approved' | 'is-pending' | 'is-rejected';
  stageNote: string;
  waitingOnPrevious: boolean;
}

@Component({
  selector: 'app-leave-approval',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './leave-approval.component.html',
  styleUrls: ['./leave-approval.component.scss'],
})
export class LeaveApprovalComponent implements OnInit {
  userDetails: any = {};
  currentUserId = 0;
  activeTab: ApprovalTab = 'pending';
  searchQuery = '';
  isLoading = false;

  leaveTypeList: Array<{ label: string; value: number }> = [];
  allRows: ApprovalRow[] = [];
  pageSize = 10;
  visibleCount = 10;

  constructor(
    private dataService: DataService,
    private toastService: ToastService,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController
  ) {}

  ngOnInit(): void {
    try {
      this.userDetails = JSON.parse(localStorage.getItem('userDetails') || '{}');
    } catch {
      this.userDetails = {};
    }
    this.currentUserId = Number(this.userDetails?.userId || 0);
    this.loadLeaveTypes();
    this.loadApprovals();
  }

  ionViewWillEnter(): void {
    this.loadApprovals();
  }

  loadLeaveTypes(): void {
    this.dataService.GetAllHrLeaveType().subscribe({
      next: (res: any[]) => {
        this.leaveTypeList = Array.isArray(res)
          ? res.map(t => ({ label: t.leaveType, value: Number(t.leaveTypeId) }))
          : [];
      },
      error: () => {
        this.leaveTypeList = [];
      },
    });
  }

  loadApprovals(): void {
    if (!this.currentUserId) {
      this.allRows = [];
      return;
    }

    this.isLoading = true;
    this.dataService.GetAlLeaveRequest(this.currentUserId).subscribe({
      next: (res: any[]) => {
        const list = Array.isArray(res) ? res : [];
        this.allRows = list.map(item => this.mapRow(item));
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.allRows = [];
        const msg = err?.error?.message || 'Failed to load approval requests.';
        this.toastService.presentToastErrror(msg);
      },
    });
  }

  private mapRow(item: any): ApprovalRow {
    const stages: ApprovalStage[] = Array.isArray(item?.stages) ? item.stages : [];
    const myStage = stages.find(s => Number(s?.approverUserId) === this.currentUserId);
    const overallStatus = Number(item?.status ?? 0);
    const canApprove = Boolean(item?.canCurrentUserApprove);
    const currLevel = Number(item?.currentLevel ?? 1);
    const stageDesc = String(item?.currentStageDescription || '').trim();

    let tabBucket: ApprovalTab = 'pending';
    let statusBadgeText = 'Pending';
    let statusBadgeClass: 'is-approved' | 'is-pending' | 'is-rejected' = 'is-pending';
    let stageNote = '';
    let waitingOnPrevious = false;

    if (overallStatus === 1) {
      // Final decided: Approved
      tabBucket = 'approved';
      statusBadgeText = 'Approved';
      statusBadgeClass = 'is-approved';
      if (myStage && myStage.status === 1) {
        stageNote = `Approved by you (L${myStage.levelOrder})`;
      } else {
        stageNote = 'Final decision: Approved';
      }
    } else if (overallStatus === 2) {
      // Final decided: Rejected
      tabBucket = 'rejected';
      statusBadgeText = 'Rejected';
      statusBadgeClass = 'is-rejected';
      if (myStage && myStage.status === 2) {
        stageNote = `Rejected by you (L${myStage.levelOrder})`;
      } else {
        stageNote = 'Final decision: Rejected';
      }
    } else {
      // Overall still pending — show user's own stage or previous approver pending
      if (myStage && myStage.status === 1) {
        tabBucket = 'approved';
        statusBadgeText = 'Approved by you';
        statusBadgeClass = 'is-approved';
        stageNote = stageDesc ? `Next: ${stageDesc}` : `Waiting for Level ${currLevel}`;
      } else if (myStage && myStage.status === 2) {
        tabBucket = 'rejected';
        statusBadgeText = 'Rejected by you';
        statusBadgeClass = 'is-rejected';
        stageNote = `Rejected at Level ${myStage.levelOrder}`;
      } else if (canApprove) {
        tabBucket = 'pending';
        statusBadgeText = 'Action Required';
        statusBadgeClass = 'is-pending';
        stageNote = `Your turn (Level ${currLevel})`;
      } else {
        tabBucket = 'pending';
        statusBadgeText = 'Waiting Previous';
        statusBadgeClass = 'is-pending';
        waitingOnPrevious = true;
        stageNote = stageDesc || `Waiting for Level ${currLevel}`;
      }
    }

    return {
      leavDataId: Number(item?.leavDataId ?? 0),
      leaveEmpid: Number(item?.leaveEmpid ?? 0),
      userName: String(item?.userName || `Employee #${item?.leaveEmpid ?? ''}`),
      leaveDataType: Number(item?.leaveDataType ?? 0),
      leaveDataFrom: item?.leaveDataFrom || '',
      leaveDataTo: item?.leaveDataTo || '',
      leaveDays: Number(item?.leaveDays ?? 1),
      remarks: String(item?.remarks && item.remarks !== 'N/A' ? item.remarks : ''),
      status: overallStatus,
      currentLevel: currLevel,
      maxLevel: Number(item?.maxLevel ?? 1),
      currentPendingApproverId: Number(item?.currentPendingApproverId ?? 0),
      currentPendingApproverName: String(item?.currentPendingApproverName || ''),
      canCurrentUserApprove: canApprove,
      currentStageDescription: stageDesc,
      stages,
      tabBucket,
      statusBadgeText,
      statusBadgeClass,
      stageNote,
      waitingOnPrevious,
    };
  }

  getLeaveTypeLabel(id: number): string {
    return this.leaveTypeList.find(t => t.value === Number(id))?.label || `Type #${id || '—'}`;
  }

  get pendingCount(): number {
    return this.allRows.filter(r => r.tabBucket === 'pending').length;
  }

  get approvedCount(): number {
    return this.allRows.filter(r => r.tabBucket === 'approved').length;
  }

  get rejectedCount(): number {
    return this.allRows.filter(r => r.tabBucket === 'rejected').length;
  }

  get filteredRows(): ApprovalRow[] {
    const q = this.searchQuery.trim().toLowerCase();
    return this.allRows.filter(row => {
      if (row.tabBucket !== this.activeTab) return false;
      if (!q) return true;
      const typeLabel = this.getLeaveTypeLabel(row.leaveDataType).toLowerCase();
      return (
        row.userName.toLowerCase().includes(q) ||
        typeLabel.includes(q) ||
        row.stageNote.toLowerCase().includes(q) ||
        row.remarks.toLowerCase().includes(q)
      );
    });
  }

  get pagedRows(): ApprovalRow[] {
    return this.filteredRows.slice(0, this.visibleCount);
  }

  get hasMore(): boolean {
    return this.visibleCount < this.filteredRows.length;
  }

  resetScrollWindow(): void {
    this.visibleCount = this.pageSize;
  }

  onTabChange(tab: ApprovalTab): void {
    this.activeTab = tab;
    this.resetScrollWindow();
  }

  loadMore(event: any): void {
    this.visibleCount = Math.min(this.visibleCount + this.pageSize, this.filteredRows.length);
    setTimeout(() => {
      event?.target?.complete?.();
    }, 150);
  }

  async openActionPrompt(row: ApprovalRow, actionStatus: 1 | 2): Promise<void> {
    const isApprove = actionStatus === 1;
    const alert = await this.alertCtrl.create({
      header: isApprove ? 'Approve Leave' : 'Reject Leave',
      message: `${row.userName} · ${this.getLeaveTypeLabel(row.leaveDataType)} (${row.leaveDays}d)`,
      inputs: [
        {
          name: 'remarks',
          type: 'textarea',
          placeholder: isApprove ? 'Optional approval remarks...' : 'Reason for rejection...',
        },
      ],
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: isApprove ? 'Approve' : 'Reject',
          handler: (data) => {
            void this.submitDecision(row, actionStatus, String(data?.remarks || '').trim());
            return true;
          },
        },
      ],
    });
    await alert.present();
  }

  private async submitDecision(row: ApprovalRow, actionStatus: 1 | 2, remarks: string): Promise<void> {
    const loading = await this.loadingCtrl.create({
      message: actionStatus === 1 ? 'Approving leave...' : 'Rejecting leave...',
      spinner: 'crescent',
    });
    await loading.present();

    this.dataService
      .approveOrRejectLeave({
        leavDataId: row.leavDataId,
        actionStatus,
        actingUserId: this.currentUserId,
        remarks,
        targetLevel: row.currentLevel,
      })
      .subscribe({
        next: async (res) => {
          await loading.dismiss();
          this.toastService.presentToast(
            res?.message || (actionStatus === 1 ? 'Leave approved.' : 'Leave rejected.')
          );
          this.loadApprovals();
        },
        error: async (err) => {
          await loading.dismiss();
          const msg = err?.error?.message || 'Unable to process leave decision.';
          this.toastService.presentToastErrror(msg);
        },
      });
  }
}
