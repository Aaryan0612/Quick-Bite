import { Routes } from '@angular/router';
import { HomeComponent } from './features/home.component';
import { MenuComponent } from './features/menu.component';
import { StoryComponent } from './features/story.component';
import { AuthComponent } from './features/auth.component';
import { CartComponent } from './features/cart.component';
import { CheckoutComponent } from './features/checkout.component';
import { CustomerOrdersComponent } from './features/customer-orders.component';
import { CustomerOrderDetailComponent } from './features/customer-order-detail.component';
import { AdminDashboardComponent } from './features/admin-dashboard.component';
import { AdminOrdersComponent } from './features/admin-orders.component';
import { AdminMenuComponent } from './features/admin-menu.component';
import { AdminCategoriesComponent } from './features/admin-categories.component';
import { DeliveryComponent } from './features/delivery.component';
import { DeliveryOrderDetailComponent } from './features/delivery-order-detail.component';
import { requireRole } from './core/guards';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'menu', component: MenuComponent },
  { path: 'story', component: StoryComponent },
  { path: 'login', component: AuthComponent, data: { mode: 'login' } },
  { path: 'register', component: AuthComponent, data: { mode: 'register' } },
  { path: 'customer/cart', component: CartComponent, canActivate: [requireRole('CUSTOMER')] },
  { path: 'customer/checkout', component: CheckoutComponent, canActivate: [requireRole('CUSTOMER')] },
  { path: 'customer/orders', component: CustomerOrdersComponent, canActivate: [requireRole('CUSTOMER')] },
  { path: 'customer/orders/:id', component: CustomerOrderDetailComponent, canActivate: [requireRole('CUSTOMER')] },
  { path: 'admin', component: AdminDashboardComponent, canActivate: [requireRole('RESTAURANT_ADMIN')] },
  { path: 'admin/orders', component: AdminOrdersComponent, canActivate: [requireRole('RESTAURANT_ADMIN')] },
  { path: 'admin/menu', component: AdminMenuComponent, canActivate: [requireRole('RESTAURANT_ADMIN')] },
  { path: 'admin/categories', component: AdminCategoriesComponent, canActivate: [requireRole('RESTAURANT_ADMIN')] },
  { path: 'delivery', component: DeliveryComponent, canActivate: [requireRole('DELIVERY_PARTNER')] },
  { path: 'delivery/orders/:id', component: DeliveryOrderDetailComponent, canActivate: [requireRole('DELIVERY_PARTNER')] },
  { path: '**', redirectTo: '' }
];
