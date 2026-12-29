// import { Component, inject } from '@angular/core';
// import { Router } from '@angular/router';
// import { NavController, ToastController } from '@ionic/angular';
// import { CheckoutComponent } from '../pages/checkout/checkout.component';
// import { UntypedFormBuilder, Validators } from '@angular/forms';
// import { DataService } from '../services/data.service';
// import { ToastService } from '../services/toast.service';
// import { Geolocation } from '@capacitor/geolocation';
// import { Capacitor } from '@capacitor/core';
// @Component({
//   selector: 'app-home',
//   templateUrl: 'home.page.html',
//   styleUrls: ['home.page.scss'],
//   standalone: false,
// })
// export class HomePage {
//   center!: google.maps.LatLngLiteral;
//   markerPosition!: google.maps.LatLngLiteral;
//   popoverOpen = false;
//   popoverEvent: any = null;
//   attendanceFromGroup: any
//   userDetails: any;
//   receivedData: any;
//   isCheckedIn: boolean = false;
// //   cardItems = [
// //   {
// //     label: 'Check In',
// //     action: () => this.onCheckIn(),
// //     disabled: this.isCheckedIn
// //   },
// //   {
// //     label: 'Check Out',
// //     action: () => this.onCheckOut(),
// //     disabled: !this.isCheckedIn
// //   },
// //   {
// //     label: 'Attendance Summary',
// //     action: () => this.onattendancesummary(),
// //     disabled: false
// //   },
// //   {
// //     label: 'Leave Entry',
// //     action: () => this.onleaveEntry(),
// //     disabled: false
// //   },
// //   {
// //     label: 'SMART PUNCH - ONE TO ONE',
// //     action: () => this.onsmartpunch(),
// //     disabled: false
// //   }
// // ];

//   openPopover(event: Event) {
//     this.popoverEvent = event;
//     this.popoverOpen = true;
//   }

//   selectOption(option: string) {
//     console.log('Selected:', option);
//     this.popoverOpen = false;

//     if (option === 'logout') {
//       this.logout();
//     }
//   }

//   logout() {
//     localStorage.clear();
//     sessionStorage.clear();
//     this.router.navigate(['/login']);
//   }
//   constructor(private router: Router,
//     private navCtrl: NavController
//     , private fb: UntypedFormBuilder,
//     private dataservice: DataService, private toastService: ToastService
//   ) { }
//   ngOnInit() {
//     this.userDetails = JSON.parse(localStorage.getItem('userDetails') || '{}');
//     this.attendanceFromGroup = this.fb.group({
//       AttendanceID: [0, [Validators.required]],
//       AttendanceEmpID: [this.userDetails.userId],
//       ProjectID: [-1, [Validators.required]],
//       PunchDate: [new Date().toISOString().split('T')[0], [Validators.required]],
//       CheckOut: [null, [Validators.required]],
//       Latitude: [null, [Validators.required]],
//       Longitude: [null, [Validators.required]],
//       LocationName: [''],
//       ImageFile: [null],
//       Remarks: [null],
//       PunchMode: [false,],
//       PunchTime: [null],
//       Active: [false,],
//     });
//     //  this.datashow()
//     this.dataservice.data$.subscribe(data => {
//       this.receivedData = data;
//     });
//     if (this.receivedData == null) {
//       this.getCurrentLocation()
//     } else {
//       this.attendanceFromGroup.get('Latitude')?.setValue(this.receivedData.lat.toString());
//       this.attendanceFromGroup.get('Longitude')?.setValue(this.receivedData.lng.toString());
//     }
//   }
//    get cardItems() {
//     return [
//       {
//         label: 'Check In',
//         action: () => this.onCheckIn(),
//         disabled: this.isCheckedIn
//       },
//       {
//         label: 'Check Out',
//         action: () => this.onCheckOut(),
//         disabled: !this.isCheckedIn
//       },
//       {
//         label: 'Attendance Summary',
//         action: () => this.onattendancesummary(),
//         disabled: false
//       },
//       {
//         label: 'Leave Entry',
//         action: () => this.onleaveEntry(),
//         disabled: false
//       },
//       {
//         label: 'SMART PUNCH - ONE TO ONE',
//         action: () => this.onsmartpunch(),
//         disabled: false
//       }
//     ];
//   }
//   onCheckIn() {
//     this.getCurrentTime()
//     this.dataservice.attendancedatalistpost(this.attendanceFromGroup.value).subscribe((res) => {
//       if (res) {
//         this.isCheckedIn = true;
//         this.toastService.presentToast('Check-In sucessfully');

//       } else {
//         this.toastService.presentToastErrror('Something went wrong');
//       }
//     })


//   }

//   onCheckOut() {
//     this.getCurrentTime()
//     this.attendanceFromGroup.controls.PunchMode.setValue(true)
//     this.dataservice.attendancedatalistpost(this.attendanceFromGroup.value).subscribe((res) => {
//       if (res) {
//         this.isCheckedIn = false;
//         this.toastService.presentToast('Check-Out sucessfully');

//       } else {
//         this.toastService.presentToastErrror('Something went wrong');
//       }
//     })
//   }
//   onsmartpunch() {
//     this.router.navigate(['/smartpunch']);
//   }
//   onattendancesummary() {
//     this.router.navigate(['/attendancesummary']);
//   }
//   onleaveEntry(){
//     this.router.navigate(['/leaveentry']);

//   }
//   //   this.router.navigate(['/attendancedetail'])
//   //  }

// async getCurrentLocation() {
//   try {
//     const coordinates = await Geolocation.getCurrentPosition();
//     const latitude = coordinates.coords.latitude;
//     const longitude = coordinates.coords.longitude;

//     console.log('Latitude:', latitude);
//     console.log('Longitude:', longitude);

//     // Call your save method here
//     this.saveLocation(latitude, longitude);
//   } catch (error) {
//     console.error('Error getting location', error);
//   }
// }

//   // async getCurrentLocation() {
//   //   try {
//   //     if (Capacitor.isNativePlatform()) {
//   //       const position = await Geolocation.getCurrentPosition({
//   //         enableHighAccuracy: true,
//   //         timeout: 10000,
//   //         maximumAge: 0,
//   //       });
//   //       this.center = {
//   //         lat: position.coords.latitude,
//   //         lng: position.coords.longitude,
//   //       };
//   //       this.attendanceFromGroup.get('Latitude')?.setValue(this.center.lat.toString());
//   //       this.attendanceFromGroup.get('Longitude')?.setValue(this.center.lng.toString());
//   //       this.markerPosition = { ...this.center };
//   //       console.log('Native Device Location:', this.center);
//   //     }
//   //     else {
//   //       navigator.geolocation.getCurrentPosition(
//   //         (position) => {
//   //           this.center = {
//   //             lat: position.coords.latitude,
//   //             lng: position.coords.longitude,
//   //           };
//   //           this.attendanceFromGroup.get('Latitude')?.setValue(this.center.lat.toString());
//   //           this.attendanceFromGroup.get('Longitude')?.setValue(this.center.lng.toString());
//   //           this.markerPosition = { ...this.center };
//   //           console.log('Browser Location:', this.center);
//   //         },
//   //         (error) => {
//   //           console.error('Browser Geolocation Error:', error);
//   //           this.setDefaultLocation();
//   //         },
//   //         {
//   //           enableHighAccuracy: true,
//   //           timeout: 10000,
//   //           maximumAge: 0,
//   //         }
//   //       );
//   //     }
//   //   } catch (error) {
//   //     console.error('Error getting location:', error);
//   //     this.setDefaultLocation();
//   //   }
//   // }

//   setDefaultLocation() {
//     this.center = { lat: 31.4933248, lng: 74.3079936 };
//     this.markerPosition = { ...this.center };
//   }

//   updateMarkerPosition(event: google.maps.MapMouseEvent) {
//     if (event.latLng) {
//       this.markerPosition = {
//         lat: event.latLng.lat(),
//         lng: event.latLng.lng(),
//       };
//       this.attendanceFromGroup.get('Latitude')?.setValue(this.center.lat.toString());
//       this.attendanceFromGroup.get('Longitude')?.setValue(this.center.lng.toString());
//       this.dataservice.sendData(this.markerPosition);
//       console.log('Updated Marker Position:', this.markerPosition);
//     }
//   }
//   getCurrentTime() {
//     const currentTime = new Date();
//     const formattedTime = currentTime.toLocaleTimeString('en-US', {
//       hour: '2-digit',
//       minute: '2-digit',
//       second: '2-digit',
//       hour12: false
//     });
//     this.attendanceFromGroup.get('PunchTime')?.setValue(formattedTime);
//   }
// }
// import { Component, inject } from '@angular/core';
// import { Router } from '@angular/router';
// import { NavController, ToastController } from '@ionic/angular';
// import { CheckoutComponent } from '../pages/checkout/checkout.component';
// import { UntypedFormBuilder, Validators } from '@angular/forms';
// import { DataService } from '../services/data.service';
// import { ToastService } from '../services/toast.service';
// import { Geolocation } from '@capacitor/geolocation';
// import { Capacitor } from '@capacitor/core';

// @Component({
//   selector: 'app-home',
//   templateUrl: 'home.page.html',
//   styleUrls: ['home.page.scss'],
//   standalone: false,
// })
// export class HomePage {
//   center!: google.maps.LatLngLiteral;
//   markerPosition!: google.maps.LatLngLiteral;
//   popoverOpen = false;
//   popoverEvent: any = null;
//   attendanceFromGroup: any;
//   userDetails: any;
//   receivedData: any;
//   isCheckedIn: boolean = false;

//   constructor(
//     private router: Router,
//     private navCtrl: NavController,
//     private fb: UntypedFormBuilder,
//     private dataservice: DataService,
//     private toastService: ToastService
//   ) {}

//   ngOnInit() {
//     this.userDetails = JSON.parse(localStorage.getItem('userDetails') || '{}');
//     this.attendanceFromGroup = this.fb.group({
//       AttendanceID: [0, [Validators.required]],
//       AttendanceEmpID: [this.userDetails.userId],
//       ProjectID: [-1, [Validators.required]],
//       PunchDate: [new Date().toISOString().split('T')[0], [Validators.required]],
//       CheckOut: [null, [Validators.required]],
//       Latitude: [null, [Validators.required]],
//       Longitude: [null, [Validators.required]],
//       LocationName: [''],
//       ImageFile: [null],
//       Remarks: [null],
//       PunchMode: [false],
//       PunchTime: [null],
//       Active: [false],
//     });

//     this.dataservice.data$.subscribe(data => {
//       this.receivedData = data;
//     });

//     if (this.receivedData == null) {
//       this.getCurrentLocation();
//     } else {
//       this.attendanceFromGroup.get('Latitude')?.setValue(this.receivedData.lat.toString());
//       this.attendanceFromGroup.get('Longitude')?.setValue(this.receivedData.lng.toString());
//     }
//   }

//   get cardItems() {
//     return [
//       {
//         label: 'Check In',
//         action: () => this.onCheckIn(),
//         disabled: this.isCheckedIn
//       },
//       {
//         label: 'Check Out',
//         action: () => this.onCheckOut(),
//         disabled: !this.isCheckedIn
//       },
//       {
//         label: 'Attendance Summary',
//         action: () => this.onattendancesummary(),
//         disabled: false
//       },
//       {
//         label: 'Leave Entry',
//         action: () => this.onleaveEntry(),
//         disabled: false
//       },
//       {
//         label: 'SMART PUNCH - ONE TO ONE',
//         action: () => this.onsmartpunch(),
//         disabled: false
//       }
//     ];
//   }

//   openPopover(event: Event) {
//     this.popoverEvent = event;
//     this.popoverOpen = true;
//   }

//   selectOption(option: string) {
//     console.log('Selected:', option);
//     this.popoverOpen = false;

//     if (option === 'logout') {
//       this.logout();
//     }
//   }

//   logout() {
//     localStorage.clear();
//     sessionStorage.clear();
//     this.router.navigate(['/login']);
//   }

//   async getCurrentLocation() {
//     try {
//       const coordinates = await Geolocation.getCurrentPosition({
//         enableHighAccuracy: true,
//         timeout: 10000,
//         maximumAge: 0
//       });

//       const latitude = coordinates.coords.latitude;
//       const longitude = coordinates.coords.longitude;

//       console.log('Latitude:', latitude);
//       console.log('Longitude:', longitude);

//       this.attendanceFromGroup.get('Latitude')?.setValue(latitude.toString());
//       this.attendanceFromGroup.get('Longitude')?.setValue(longitude.toString());

//       this.center = { lat: latitude, lng: longitude };
//       this.markerPosition = { ...this.center };

//       this.saveLocation(latitude, longitude);

//     } catch (error) {
//       console.error('Error getting location', error);
//       this.setDefaultLocation();
//     }
//   }

//   updateMarkerPosition(event: google.maps.MapMouseEvent) {
//     if (event.latLng) {
//       const newLat = event.latLng.lat();
//       const newLng = event.latLng.lng();

//       this.markerPosition = {
//         lat: newLat,
//         lng: newLng,
//       };

//       this.attendanceFromGroup.get('Latitude')?.setValue(newLat.toString());
//       this.attendanceFromGroup.get('Longitude')?.setValue(newLng.toString());

//       this.dataservice.sendData(this.markerPosition);

//       console.log('Updated Marker Position:', this.markerPosition);
//     }
//   }

//   setDefaultLocation() {
//     this.center = { lat: 31.4933248, lng: 74.3079936 };
//     this.markerPosition = { ...this.center };
//   }

//   getCurrentTime() {
//     const currentTime = new Date();
//     const formattedTime = currentTime.toLocaleTimeString('en-US', {
//       hour: '2-digit',
//       minute: '2-digit',
//       second: '2-digit',
//       hour12: false
//     });
//     this.attendanceFromGroup.get('PunchTime')?.setValue(formattedTime);
//   }

//   onCheckIn() {
//     this.getCurrentTime();
//     this.dataservice.attendancedatalistpost(this.attendanceFromGroup.value).subscribe((res) => {
//       if (res) {
//         this.isCheckedIn = true;
//         this.toastService.presentToast('Check-In successfully');
//       } else {
//         this.toastService.presentToastErrror('Something went wrong');
//       }
//     });
//   }

//   onCheckOut() {
//     this.getCurrentTime();
//     this.attendanceFromGroup.controls.PunchMode.setValue(true);
//     this.dataservice.attendancedatalistpost(this.attendanceFromGroup.value).subscribe((res) => {
//       if (res) {
//         this.isCheckedIn = false;
//         this.toastService.presentToast('Check-Out successfully');
//       } else {
//         this.toastService.presentToastErrror('Something went wrong');
//       }
//     });
//   }

//   onsmartpunch() {
//     this.router.navigate(['/smartpunch']);
//   }

//   onattendancesummary() {
//     this.router.navigate(['/attendancesummary']);
//   }

//   onleaveEntry() {
//     this.router.navigate(['/leaveentry']);
//   }

//   saveLocation(lat: number, lng: number) {
//     const locationData = {
//       userId: this.userDetails?.userId || 0,
//       latitude: lat,
//       longitude: lng,
//       date: new Date().toISOString()
//     };

//     // Optional: Save to server
//   //   this.dataservice.saveLocation(locationData).subscribe(
//   //     (      res: any) => console.log('Location saved:', res),
//   //     (      err: any) => console.error('Error saving location:', err)
//   //   );
//   // }
// }
// }


import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NavController, ToastController } from '@ionic/angular';
import { UntypedFormBuilder, Validators } from '@angular/forms';
import { DataService } from '../services/data.service';
import { ToastService } from '../services/toast.service';
import { LoginService } from '../services/login.service';
import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';
import {
  getUserDesignation,
  getUserDisplayName,
  getUserHandle,
  getUserInitials,
  getUserPhotoSrc,
} from '../shared/user-profile.utils';
@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage implements OnInit, OnDestroy {
  center!: google.maps.LatLngLiteral;
  markerPosition!: google.maps.LatLngLiteral;
  popoverOpen = false;
  popoverEvent: any = null;
  attendanceFromGroup: any;
  userDetails: any;
  receivedData: any;
  isCheckedIn: boolean = false;
  liveTime = '';
  liveDate = '';
  greeting = 'Welcome back';
  private clockTimer: ReturnType<typeof setInterval> | null = null;
  private userSub?: any;

  statsLoading = false;
  monthPunches: any[] = [];
  leaveRecords: any[] = [];
  leaveTypeList: { label: string; value: any }[] = [];
  leaveTypeBars: { label: string; count: number; pct: number }[] = [];
  chartDays: { label: string; fullDate: string; checkIns: number; checkOuts: number; inPct: number; outPct: number }[] = [];
  photoSrc: string | null = null;
  imageFailed = false;

  constructor(
    private router: Router,
    private navCtrl: NavController,
    private fb: UntypedFormBuilder,
    private dataservice: DataService,
    private toastService: ToastService,
    private apiLogin: LoginService
  ) { }

  async ngOnInit() {
    this.updateClock();
    this.clockTimer = setInterval(() => this.updateClock(), 1000);
    this.userDetails = this.apiLogin.currentUser || {};
    this.photoSrc = getUserPhotoSrc(this.userDetails);
    this.imageFailed = false;
    this.userSub = this.apiLogin.user$.subscribe(user => {
      const prevId = this.userDetails?.userId;
      this.userDetails = user || {};
      this.photoSrc = getUserPhotoSrc(user);
      this.imageFailed = false;
      if (user?.userId && user.userId !== prevId) {
        this.loadDashboardStats();
      }
    });
    this.loadDashboardStats();
    this.attendanceFromGroup = this.fb.group({
      AttendanceID: [0, [Validators.required]],
      AttendanceEmpID: [this.userDetails.userId],
      ProjectID: [-1, [Validators.required]],
      PunchDate: [new Date().toISOString().split('T')[0], [Validators.required]],
      CheckOut: [null, [Validators.required]],
      Latitude: [null, [Validators.required]],
      Longitude: [null, [Validators.required]],
      LocationName: [''],
      ImageFile: [null],
      Remarks: [null],
      PunchMode: [false],
      PunchTime: [null],
      Active: [false],
    });

    // GPS lookup paused while check-in/check-out is disabled
    // await this.requestLocationPermission();
    // this.dataservice.data$.subscribe(data => {
    //   this.receivedData = data;
    // });
    // if (this.receivedData == null) {
    //   this.getCurrentLocation();
    // } else {
    //   this.attendanceFromGroup.get('Latitude')?.setValue(this.receivedData.lat.toString());
    //   this.attendanceFromGroup.get('Longitude')?.setValue(this.receivedData.lng.toString());
    // }
  }

  goToChangePassword() {
    this.router.navigate(['/login/passwordchange']); // Adjust the route path accordingly
  }

  async requestLocationPermission() {
    try {
      const permission = await Geolocation.requestPermissions();
      console.log('Permission status:', permission);
    } catch (error) {
      console.error('Permission request error:', error);
    }
  }

  async getCurrentLocation() {
    try {
      const coordinates = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });

      const latitude = coordinates.coords.latitude;
      const longitude = coordinates.coords.longitude;

      console.log('Latitude:', latitude);
      console.log('Longitude:', longitude);

      this.attendanceFromGroup.get('Latitude')?.setValue(latitude.toString());
      this.attendanceFromGroup.get('Longitude')?.setValue(longitude.toString());

      this.center = { lat: latitude, lng: longitude };
      this.markerPosition = { ...this.center };

      this.saveLocation(latitude, longitude);
    } catch (error) {
      console.error('Error getting location:', JSON.stringify(error));
      this.setDefaultLocation();
    }
  }

  updateMarkerPosition(event: google.maps.MapMouseEvent) {
    if (event.latLng) {
      const newLat = event.latLng.lat();
      const newLng = event.latLng.lng();

      this.markerPosition = {
        lat: newLat,
        lng: newLng,
      };

      this.attendanceFromGroup.get('Latitude')?.setValue(newLat.toString());
      this.attendanceFromGroup.get('Longitude')?.setValue(newLng.toString());

      this.dataservice.sendData(this.markerPosition);

      console.log('Updated Marker Position:', this.markerPosition);
    }
  }

  setDefaultLocation() {
    console.warn('Using default location');
    this.center = { lat: 31.4933248, lng: 74.3079936 };
    this.markerPosition = { ...this.center };

    this.attendanceFromGroup.get('Latitude')?.setValue(this.center.lat.toString());
    this.attendanceFromGroup.get('Longitude')?.setValue(this.center.lng.toString());
  }

  getCurrentTime() {
    const currentTime = new Date();
    const formattedTime = currentTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    this.attendanceFromGroup.get('PunchTime')?.setValue(formattedTime);
  }

  onCheckIn() {
    this.getCurrentTime();
    console.log('Check-In Data:', this.attendanceFromGroup.value);

    this.dataservice.attendancedatalistpost(this.attendanceFromGroup.value).subscribe((res) => {
      if (res) {
        this.isCheckedIn = true;
        this.toastService.presentToast('Check-In successfully');
        this.loadDashboardStats();
      } else {
        this.toastService.presentToastErrror('Something went wrong');
      }
    });
  }

  onCheckOut() {
    this.getCurrentTime();
    this.attendanceFromGroup.controls.PunchMode.setValue(true);
    console.log('Check-Out Data:', this.attendanceFromGroup.value);

    this.dataservice.attendancedatalistpost(this.attendanceFromGroup.value).subscribe((res) => {
      if (res) {
        this.isCheckedIn = false;
        this.toastService.presentToast('Check-Out successfully');
        this.loadDashboardStats();
      } else {
        this.toastService.presentToastErrror('Something went wrong');
      }
    });
  }

  onsmartpunch() {
    this.router.navigate(['/smartpunch']);
  }

  onattendancesummary() {
    this.router.navigate(['/attendancesummary']);
  }

  onleaveEntry() {
    this.router.navigate(['/leaveentry']);
  }

  saveLocation(lat: number, lng: number) {
    const locationData = {
      userId: this.userDetails?.userId || 0,
      latitude: lat,
      longitude: lng,
      date: new Date().toISOString()
    };

    // Optional: send to backend
    // this.dataservice.saveLocation(locationData).subscribe(
    //   res => console.log('Location saved:', res),
    //   err => console.error('Error saving location:', err)
    // );
  }

  // get cardItems() {
  //   return [
  //     {
  //       label: 'Check In',
  //       action: () => this.onCheckIn(),
  //       disabled: this.isCheckedIn
  //     },
  //     {
  //       label: 'Check Out',
  //       action: () => this.onCheckOut(),
  //       disabled: !this.isCheckedIn
  //     },
  //     {
  //       label: 'Attendance Summary',
  //       action: () => this.onattendancesummary(),
  //       disabled: false
  //     },
  //     {
  //       label: 'Leave Entry',
  //       action: () => this.onleaveEntry(),
  //       disabled: false
  //     },
  //     {
  //       label: 'SMART PUNCH - ONE TO ONE',
  //       action: () => this.onsmartpunch(),
  //       disabled: false
  //     }
  //   ];
  // }
get cardItems() {
  return [
    // Check-In / Check-Out & punch actions hidden for now; will be re-enabled in a future release
    // {
    //   label: 'Check In',
    //   icon: 'log-in-outline',
    //   action: () => this.onCheckIn(),
    //   disabled: this.isCheckedIn
    // },
    // {
    //   label: 'Check Out',
    //   icon: 'log-out-outline',
    //   action: () => this.onCheckOut(),
    //   disabled: !this.isCheckedIn
    // },
    // {
    //   label: 'Attendance Summary',
    //   icon: 'calendar-outline',
    //   action: () => this.onattendancesummary(),
    //   disabled: false
    // },
    {
      label: 'Leave Entry',
      icon: 'document-text-outline',
      action: () => this.onleaveEntry(),
      disabled: false
    },
    {
      label: 'Change Password',
      icon: 'key-outline',
      action: () => this.goToChangePassword(),
      disabled: false
    }
    // {
    //   label: 'SMART PUNCH - ONE TO ONE',
    //   icon: 'finger-print-outline',
    //   action: () => this.onsmartpunch(),
    //   disabled: false
    // }
  ];
}

  openPopover(event: Event) {
    this.popoverEvent = event;
    this.popoverOpen = true;
  }

  selectOption(option: string) {
    this.popoverOpen = false; // Close the popover

    if (option === 'logout') {
      this.logout();
    } else if (option === 'changePassword') {
      this.goToChangePassword();
    }
  }


  logout() {
    this.apiLogin.logout();
    void this.router.navigate(['/login']);
  }

  ngOnDestroy(): void {
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    this.userSub?.unsubscribe();
  }

  private updateClock(): void {
    const now = new Date();
    const hour = now.getHours();
    this.greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    this.liveTime = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    this.liveDate = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  get displayName(): string {
    return getUserDisplayName(this.userDetails);
  }

  get userHandle(): string {
    return getUserHandle(this.userDetails);
  }

  get displayRole(): string {
    return getUserDesignation(this.userDetails);
  }

  get userInitials(): string {
    return getUserInitials(this.userDetails);
  }

  get gpsCoordsLabel(): string {
    const lat = this.attendanceFromGroup?.get('Latitude')?.value;
    const lng = this.attendanceFromGroup?.get('Longitude')?.value;
    if (lat && lng) {
      return `${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}`;
    }
    return 'Acquiring...';
  }

  getCardSubtitle(label: string): string {
    switch (label) {
      case 'Leave Entry':
        return 'Apply for new leave and view your request history';
      case 'Change Password':
        return 'Update your account password and security settings';
      default:
        return 'Quick account action';
    }
  }

  getCardTone(label: string): string {
    switch (label) {
      case 'Leave Entry':
        return 'tone-info';
      case 'Change Password':
        return 'tone-navy';
      default:
        return 'tone-navy';
    }
  }

  goToDetail(route: string): void {
    void this.router.navigate([route]);
  }

  private toDateKey(value: Date | string | null | undefined): string {
    if (!value) return '';
    if (typeof value === 'string') {
      const m = value.match(/^(\d{4}-\d{2}-\d{2})/);
      if (m) return m[1];
    }
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  loadDashboardStats(): void {
    const userId = this.userDetails?.userId;
    if (userId === null || userId === undefined || userId === '') {
      this.leaveRecords = [];
      this.buildLeaveTypeBars();
      this.statsLoading = false;
      return;
    }

    this.statsLoading = true;

    this.dataservice.GetAllHrLeaveType().subscribe({
      next: (res: any[]) => {
        this.leaveTypeList = Array.isArray(res)
          ? res.map((kl: any) => ({
              label: kl.leaveType,
              value: kl.leaveTypeId,
            }))
          : [];
        this.buildLeaveTypeBars();
      },
      error: () => {
        this.leaveTypeList = [];
        this.buildLeaveTypeBars();
      }
    });

    this.dataservice.GetAlLeaveRequest(userId).subscribe({
      next: (res: any[]) => {
        this.leaveRecords = Array.isArray(res)
          ? res.filter(item => String(item?.leaveEmpid) === String(userId))
          : [];
        this.buildLeaveTypeBars();
        this.statsLoading = false;
      },
      error: () => {
        this.leaveRecords = [];
        this.buildLeaveTypeBars();
        this.statsLoading = false;
      }
    });
  }

  getLeaveTypeLabel(id: any): string {
    return this.leaveTypeList.find(t => t.value == id)?.label || `Type #${id ?? '—'}`;
  }

  private buildLeaveTypeBars(): void {
    const counts = new Map<string, number>();
    for (const leave of this.leaveRecords) {
      const label = this.getLeaveTypeLabel(leave?.leaveDataType);
      counts.set(label, (counts.get(label) || 0) + 1);
    }

    const entries = Array.from(counts.entries())
      .map(([label, count]) => ({ label, count, pct: 0 }))
      .sort((a, b) => b.count - a.count);

    const maxCount = Math.max(1, ...entries.map(e => e.count));
    this.leaveTypeBars = entries.map(e => ({
      ...e,
      pct: Math.round((e.count / maxCount) * 100),
    }));
  }

  get approvedLeaves(): number {
    return this.leaveRecords.filter(l => l?.status == 1).length;
  }

  get pendingLeaves(): number {
    return this.leaveRecords.filter(l => l?.status == 0).length;
  }

  get rejectedLeaves(): number {
    return this.leaveRecords.filter(l => l?.status == 2).length;
  }

  get totalLeaveDays(): number {
    return this.leaveRecords.reduce((sum, l) => {
      const days = Number(l?.leaveDays);
      if (!isNaN(days) && days > 0) return sum + days;
      if (l?.leaveDataFrom && l?.leaveDataTo) {
        const diff = Math.abs(new Date(l.leaveDataTo).getTime() - new Date(l.leaveDataFrom).getTime());
        return sum + Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
      }
      return sum;
    }, 0);
  }

  get leaveApprovalRate(): number {
    if (this.leaveRecords.length === 0) return 0;
    return Math.round((this.approvedLeaves / this.leaveRecords.length) * 100);
  }

  get recentLeaves(): any[] {
    return [...this.leaveRecords]
      .sort((a, b) => {
        const da = this.toDateKey(a?.leaveDataFrom);
        const db = this.toDateKey(b?.leaveDataFrom);
        return db.localeCompare(da);
      })
      .slice(0, 6);
  }

  get donutBackground(): string {
    const app = this.approvedLeaves;
    const pen = this.pendingLeaves;
    const rej = this.rejectedLeaves;
    const total = app + pen + rej;
    if (total === 0) {
      return 'conic-gradient(#e2e7ef 0% 100%)';
    }
    const pApp = (app / total) * 100;
    const pPen = pApp + (pen / total) * 100;
    return `conic-gradient(#059669 0% ${pApp}%, #d97706 ${pApp}% ${pPen}%, #dc2626 ${pPen}% 100%)`;
  }
}
