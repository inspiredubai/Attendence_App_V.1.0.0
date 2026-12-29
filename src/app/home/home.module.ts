import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { HomePage } from './home.page';
import { HomePageRoutingModule } from './home-routing.module';
import { MessageComponentModule } from '../message/message.module';
import { PageRoutingModule } from '../pages/page-routing.module';
import { UserProfileMenuComponent } from '../shared/user-profile-menu/user-profile-menu.component';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    MessageComponentModule,
    HomePageRoutingModule,
    PageRoutingModule,
    UserProfileMenuComponent
  ],
  declarations: [HomePage]
})
export class HomePageModule {}
