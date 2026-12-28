import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { LoginResponse } from '../models/auth.models';
import { AuthStorageService } from './auth-storage.service';
import { LoginService } from './login.service';

describe('LoginService', () => {
  let service: LoginService;
  let authStorage: AuthStorageService;
  let http: HttpTestingController;

  const user = {
    userId: 17,
    userName: 'employee',
    passwd: 'returned-secret',
    mode: 'web',
    companyId: 9,
    loginCount: 2,
    workPosition: 3,
    createUser: 'admin',
    createDateTime: null,
    lastUpdateUser: null,
    lastUpdateDateTime: null,
    currentlyLogin: true,
    workgroupID: 4,
    staffName: 'Taylor Staff',
    passportNo: null,
    designation: 'Analyst',
    isActive: true,
    staff_id: 31,
    superVisorId: null,
    faceImage: '{"image":"data"}',
    workPositionNavigation: null,
    hrUserPermission: null
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(LoginService);
    authStorage = TestBed.inject(AuthStorageService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    authStorage.clearSession();
  });

  it('stores the nested user and token while preserving nullable and dynamic response data', () => {
    const response: LoginResponse = {
      result: user,
      valid: true,
      error: false,
      message: 'Welcome',
      token: 'header.eyJleHAiOjQxMDAwMDAwMDB9.signature',
      exception: null,
      extraServerField: 'retained'
    };

    service.loginRequest({
      Username: 'employee',
      Password: 'request-secret',
      companyId: -1,
      Rememberme: false
    }).subscribe(result => {
      expect(service.isSuccessfulLogin(result)).toBeTrue();
      expect(result['extraServerField']).toBe('retained');
      expect(authStorage.currentUser?.userId).toBe(17);
      expect(authStorage.currentUser?.companyId).toBe(9);
      expect(authStorage.currentUser?.workgroupID).toBe(4);
      expect(authStorage.currentUser?.hrUserPermission).toBeNull();
      expect(authStorage.currentUser?.workPositionNavigation).toBeNull();
      expect(authStorage.currentUser?.faceImageData).toEqual({ image: 'data' });
      expect(localStorage.getItem('token')).toBe(response.token);
      expect(JSON.parse(localStorage.getItem('userDetails') || '{}').passwd).toBeUndefined();
    });

    http.expectOne(`${environment.apiRootURL}Login`).flush(response);
  });

  it('does not store a session when the response is invalid or reports an error', () => {
    const response: LoginResponse = {
      result: user,
      valid: true,
      error: true,
      message: 'Rejected',
      token: 'header.eyJleHAiOjQxMDAwMDAwMDB9.signature',
      exception: { reason: 'denied' }
    };

    service.loginRequest({
      Username: 'employee',
      Password: 'request-secret',
      companyId: -1,
      Rememberme: false
    }).subscribe(result => {
      expect(service.isSuccessfulLogin(result)).toBeFalse();
      expect(authStorage.currentUser).toBeNull();
      expect(localStorage.getItem('token')).toBeNull();
    });

    http.expectOne(`${environment.apiRootURL}Login`).flush(response);
  });

  it('continues session restoration when faceImage contains malformed JSON', () => {
    authStorage.saveSession({ ...user, faceImage: '{malformed' }, 'header.eyJleHAiOjQxMDAwMDAwMDB9.signature');

    expect(authStorage.currentUser?.faceImage).toBe('{malformed');
    expect(authStorage.currentUser?.faceImageData).toBeNull();
    expect(authStorage.isAuthenticated()).toBeTrue();
  });
});
