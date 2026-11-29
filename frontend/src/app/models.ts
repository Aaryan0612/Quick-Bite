export type Role = 'CUSTOMER' | 'RESTAURANT_ADMIN' | 'DELIVERY_PARTNER';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PLACED'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'DISPATCHED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus = 'INITIATED' | 'SUCCESS' | 'FAILED';

export type DemoOutcome = 'SUCCESS' | 'FAILED';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: User;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface Restaurant {
  name: string;
  contact: string;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
}

export interface MenuItem {
  id: number;
  categoryId: number;
  categoryName: string;
  itemName: string;
  description: string | null;
  price: number;
  stockQuantity: number;
  available: boolean;
}

export interface StoredCartEntry {
  foodItemId: number;
  quantity: number;
}

export interface CartLine {
  item: MenuItem;
  quantity: number;
}

export interface CheckoutItemRequest {
  foodItemId: number;
  quantity: number;
}

export interface CheckoutRequest {
  deliveryAddress: string;
  items: CheckoutItemRequest[];
}

export interface PaymentAttemptRequest {
  paymentMethod: 'TEST';
  demoOutcome?: DemoOutcome;
}

export interface OrderLine {
  foodItemId: number;
  itemName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface PaymentAttempt {
  paymentAttemptId: number;
  paymentMethod: string;
  status: PaymentStatus;
  transactionReference: string | null;
  paymentDate: string;
}

export interface Order {
  orderId: number;
  customerId: number;
  deliveryPartnerId: number | null;
  deliveryAddress: string;
  orderDate: string;
  orderStatus: OrderStatus;
  currency: string;
  totalAmount: number;
  items: OrderLine[];
  paymentAttempts: PaymentAttempt[];
}

export interface PaymentResponse {
  orderId: number;
  orderStatus: OrderStatus;
  paymentAttemptId: number;
  paymentStatus: PaymentStatus;
  transactionReference: string | null;
  message: string;
}

export interface CategoryInput {
  categoryName: string;
  description: string;
}

export interface ItemInput {
  categoryId: number;
  itemName: string;
  description: string;
  price: number;
  stockQuantity: number;
  isAvailable: boolean;
}

export interface AdminStatusRequest {
  status: 'CONFIRMED' | 'PREPARING' | 'READY_FOR_PICKUP';
}

export interface AssignmentRequest {
  deliveryPartnerId: number;
}

export interface DeliveryStatusRequest {
  status: 'DISPATCHED' | 'DELIVERED';
}

export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  path?: string;
}

export interface ParsedApiError {
  message: string;
  fieldErrors: Record<string, string>;
  status?: number;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Pending payment',
  PLACED: 'Placed',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  READY_FOR_PICKUP: 'Ready for pickup',
  DISPATCHED: 'Dispatched',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled'
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  INITIATED: 'Initiated',
  SUCCESS: 'Success',
  FAILED: 'Failed'
};

export const ORDER_WORKFLOW_STEPS: OrderStatus[] = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'DISPATCHED',
  'DELIVERED'
];

export function extractApiError(err: unknown, fallback = 'Something went wrong. Please try again.'): ParsedApiError {
  const httpErr = err as { status?: number; error?: ApiErrorBody | string | null };
  const body = httpErr?.error;
  if (body && typeof body === 'object') {
    return {
      message: body.message || fallback,
      fieldErrors: body.fieldErrors ?? {},
      status: httpErr.status ?? body.status
    };
  }
  if (httpErr?.status === 0) {
    return {
      message: 'Unable to reach the server. Check that the QuickBite backend is running.',
      fieldErrors: {},
      status: 0
    };
  }
  return { message: fallback, fieldErrors: {}, status: httpErr?.status };
}
