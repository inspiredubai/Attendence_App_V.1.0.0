import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

export interface Message {
  
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
     baseUrl: string = environment.apiRootURL;
     private dataSubject = new Subject<any>(); 

  constructor(private httpClient: HttpClient) {}

    data$ = this.dataSubject.asObservable();
    sendData(data: any) {
    this.dataSubject.next(data);
  }
   public attendancedatalist() {
    return this.httpClient.get<any>(this.baseUrl + 'Hr_AttendanceSheet/GetAllHr_AttendanceSheet',)
}
public attendancedatalistpost(data:any) {
  return this.httpClient.post<any>(this.baseUrl + 'Hr_AttendanceSheet/InsertHr_AttendanceSheet',data)
}
public Reportattendancedatal(data:any) {
  return this.httpClient.post<any>(this.baseUrl + 'Hr_AttendanceSheet/Report_AttendanceSheet',data)
}
public GetAlLeaveRequest(userId: number | string) {
  const params = new HttpParams().set('UserId', String(userId));
  return this.httpClient.get<any>(this.baseUrl + 'LeaveData/GetAlLeaveRequestbyId', { params });
}
public GetEmployeeLeaves(staffId: number | string, pageNumber = 1, pageSize = 200) {
  const params = new HttpParams()
    .set('staffId', String(staffId))
    .set('pageNumber', String(pageNumber))
    .set('pageSize', String(pageSize))
    .set('sortField', 'leaveId')
    .set('sortOrder', 'desc');
  return this.httpClient.get<any>(this.baseUrl + 'HrLreaveMaster/GetHrLeaveMastersPaged', { params }).pipe(
    map((res: any) => {
      const items = Array.isArray(res?.items) ? res.items : (Array.isArray(res) ? res : []);
      return items.map((item: any) => {
        const appStatus = String(item?.appStatus ?? '').trim().toLowerCase();
        const status = appStatus === 'approved' || item?.mangApp === true
          ? 1
          : appStatus === 'rejected'
            ? 2
            : 0;
        return {
          leavDataId: item?.leaveId,
          leaveEmpid: item?.staffId,
          leaveDataType: item?.leavetypeId,
          leaveDataFrom: item?.appLeaveFrom,
          leaveDataTo: item?.appLeaveTo,
          leaveDays: item?.noofdays,
          remarks: item?.reason,
          status,
          appStatus: item?.appStatus,
          currentLevel: item?.currentLevel,
          maxLevel: item?.maxLevel,
          currentPendingApproverId: item?.currentPendingApproverId,
        };
      });
    })
  );
}
public InserLeaveRequest(data:any) {
  return this.httpClient.post<any>(this.baseUrl + 'LeaveData/InsertLeaveRequest',data)
}
public InsertHrLeaveMaster(data: any) {
  return this.httpClient.post<any>(this.baseUrl + 'HrLreaveMaster/InsertHrLeaveMaster', data);
}
public GetAllHrLeaveType() {
  return this.httpClient.get<any>(this.baseUrl + 'HrLeaveType/GetAllHrLeaveType',)
}
public deleteLeaveRequestById(id: number) {
  return this.httpClient.post<any>(`${this.baseUrl}LeaveData/DeleteLeaveDataReqById/${id}`, null);
}

public getApprovalConfigs() {
  return this.httpClient.get<any[]>(this.baseUrl + 'LeaveData/GetApprovalConfigs');
}

public approveOrRejectLeave(payload: {
  leavDataId: number;
  actionStatus: 1 | 2;
  actingUserId: number;
  remarks: string;
  targetLevel?: number | null;
}) {
  return this.httpClient.post<any>(this.baseUrl + 'LeaveData/ApproveOrRejectLeave', payload);
}

}