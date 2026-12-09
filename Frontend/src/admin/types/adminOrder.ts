// ─── Admin Order Types ────────────────────────────────────────────────────────

export type AdminOrderListItem = {
  orderId: string;
  orderNumber: string;
  userId: string;
  totalAmount: number;
  status: string;
  isExchangeOrder: boolean;
  createdAt: string;
};

export type AdminOrderNote = {
  noteId: string;
  note: string;
  createdBy: string;
  createdAt: string;
};

export type AdminOrderItem = {
  productId: string;
  productName: string;
  jewelleryType: string;
  metalType: string;
  metalWeight: number;
  metalRate: number;
  makingCharge: number;
  hsnCode: string;
  quantity: number;
  itemTotal: number;
};

export type AddressSnapshot = {
  recipientName: string;
  recipientPhone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

export type AdminOrderDetail = {
  orderId: string;
  orderNumber: string;
  userId: string;
  status: string;
  subTotal: number;
  taxAmount: number;
  gstMetal?: number;   // 3% on metal + wastage
  gstMaking?: number;  // 5% on making charges
  discountAmount: number;
  totalAmount: number;
  createdAt: string;
  paymentExpiresAt?: string;
  isExchangeOrder: boolean;
  adminNotes: AdminOrderNote[];
  items: AdminOrderItem[];
  shippingAddress: AddressSnapshot;
  billingAddress: AddressSnapshot;
};

// Valid status transitions per current status (mirrors backend validator)
export const NEXT_STATUSES: Record<string, string[]> = {
  Created:                [],
  PendingConfirmation:    ["PaymentPending", "Cancelled"],
  PendingCODConfirmation: ["Processing", "Cancelled"],
  PaymentPending:         ["Paid", "PaymentFailed", "Cancelled"],
  PaymentFailed:          ["PaymentPending", "Cancelled"],
  Paid:                   ["Processing", "Cancelled"],
  Processing:             ["Shipped", "Cancelled"],
  Shipped:                ["Delivered"],
  Delivered:              [],
  Cancelled:              [],
  Refunded:               [],
};

export const STATUS_LABEL: Record<string, string> = {
  Created:                "Created",
  PendingConfirmation:    "Awaiting Design Confirm",
  PendingCODConfirmation: "Awaiting COD Confirm",
  PaymentPending:         "Payment Pending",
  PaymentFailed:          "Payment Failed",
  Paid:                   "Paid",
  Processing:             "Processing",
  Shipped:                "Shipped",
  Delivered:              "Delivered",
  Cancelled:              "Cancelled",
  Refunded:               "Refunded",
};

export const STATUS_COLOUR: Record<string, string> = {
  Created:                "bg-gray-100 text-gray-700",
  PendingConfirmation:    "bg-amber-100 text-amber-800",
  PendingCODConfirmation: "bg-yellow-100 text-yellow-800",
  PaymentPending:         "bg-orange-100 text-orange-800",
  PaymentFailed:          "bg-red-100 text-red-700",
  Paid:                   "bg-green-100 text-green-800",
  Processing:             "bg-blue-100 text-blue-800",
  Shipped:                "bg-indigo-100 text-indigo-800",
  Delivered:              "bg-emerald-100 text-emerald-800",
  Cancelled:              "bg-red-100 text-red-700",
  Refunded:               "bg-gray-200 text-gray-700",
};
