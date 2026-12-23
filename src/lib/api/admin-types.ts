import type { Cart } from "./cart-types";
import type { DeliveryZone, PaymentMethod } from "./checkout-types";
import type { Order, OrderStatusCode, PaymentStatus } from "./order-types";
import type { PageMeta } from "./types";

/** Areas of the admin panel. Only the owner has "settings" and "staff" (AM-84). */
export type AdminPermission =
  | "dashboard"
  | "reports"
  | "orders"
  | "customers"
  | "coupons"
  | "products"
  | "categories"
  | "inventory"
  | "banners"
  | "content"
  | "settings"
  | "staff";

export type AdminRole = "OWNER" | "STORE_MANAGER";

/** A staff account in Settings (AM-92). Accounts are never deleted, only switched off. */
export type Staff = {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
  isActive: boolean;
  /** false: invited, has not chosen a password yet. */
  hasPassword: boolean;
  isYou: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

/** Shown only once: the API does not send it again, and no email goes out. */
export type StaffPasswordLink = { url: string; expiresAt: string };

/** The signed-in staff member (GET /admin/me, /admin/auth/verify and /admin/auth/refresh). */
export type AdminMe = {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  permissions: AdminPermission[];
};

/** GET /admin/counts (AM-88). */
export type AdminCounts = { pendingOrders: number; unreadNotifications: number };

type NamedProduct = { productId: number; nameBn: string; nameEn: string };

/** GET /admin/notifications, newest first (AM-88). Exactly one of order, stock and review is set. */
export type AdminNotification = {
  id: number;
  type: "NEW_ORDER" | "LOW_STOCK" | "OUT_OF_STOCK" | "NEW_REVIEW";
  isRead: boolean;
  createdAt: string;
  order: { orderNo: string; customerName: string; total: number } | null;
  /** `left`: units left at that moment. */
  stock: (NamedProduct & { labelBn: string; labelEn: string; sku: string; left: number }) | null;
  review: (NamedProduct & { id: number; rating: number; authorName: string }) | null;
};

/** GET /admin/search: at most 5 of each, best match first (AM-89). */
export type AdminSearchResult = {
  orders: {
    orderNo: string;
    customerName: string;
    phone: string;
    total: number;
    status: OrderStatusCode;
    createdAt: string;
  }[];
  products: {
    id: number;
    nameBn: string;
    nameEn: string;
    /** Of the size that was searched for, else of the default size. */
    sku: string | null;
    imageUrl: string | null;
    status: "DRAFT" | "PUBLISHED";
  }[];
  customers: { id: number; name: string; phone: string | null; email: string | null }[];
};

/** A category in the admin panel, with its sub-categories in menu order (AM-96). Two levels at most. */
export type AdminCategory = {
  id: number;
  parentId: number | null;
  slug: string;
  nameBn: string;
  nameEn: string;
  /** An image or an icon, not both. */
  imagePath: string | null;
  imageUrl: string | null;
  icon: string | null;
  showInMenu: boolean;
  /** Drafts too, with the products of its sub-categories. */
  productCount: number;
  /** The shop needs it (Combo offers): it cannot be deleted. */
  isFixed: boolean;
  children: AdminCategory[];
};

/** What a product still needs before it can be published. */
export type ProductMissing = "nameBn" | "nameEn" | "image" | "price";
type CategoryName = { id: number; slug: string; nameBn: string; nameEn: string };

export type AdminProductSize = {
  id: number;
  isDefault: boolean;
  sku: string;
  labelBn: string;
  labelEn: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  stockStatus: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
};

/** GET /admin/products: one row per product, drafts too (AM-98). */
export type AdminProductRow = {
  id: number;
  slug: string;
  nameBn: string;
  nameEn: string;
  imageUrl: string | null;
  category: CategoryName & { parent: CategoryName | null };
  status: "DRAFT" | "PUBLISHED";
  /** The default size comes first. Empty for some drafts. */
  sizes: AdminProductSize[];
  missing: ProductMissing[];
  updatedAt: string;
};

export type AdminBrand = { id: number; name: string; slug: string };
/** `path` is saved, `url` is shown. */
export type AdminProductImage = { path: string; url: string };

export type AdminProductFormSize = {
  /** null: a new size. */
  id: number | null;
  labelBn: string;
  labelEn: string;
  weightGrams: number | null;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  costPrice: number | null;
  stock: number;
  lowStockThreshold: number;
  isDefault: boolean;
};

/** GET /admin/products/:id and the answer after saving: everything in the product form (AM-100). */
export type AdminProduct = {
  id: number;
  slug: string;
  nameBn: string;
  nameEn: string;
  shortDescriptionBn: string | null;
  shortDescriptionEn: string | null;
  /** HTML, cleaned by the API. */
  descriptionBn: string | null;
  descriptionEn: string | null;
  usageBn: string | null;
  usageEn: string | null;
  categoryId: number;
  brandId: number | null;
  tags: string[];
  status: "DRAFT" | "PUBLISHED";
  showOnHomepage: boolean;
  allowPreorder: boolean;
  badges: { newArrival: boolean; bestSeller: boolean; hotDeal: boolean; pureNatural: boolean };
  metaTitle: string | null;
  metaDescription: string | null;
  images: AdminProductImage[];
  sizes: AdminProductFormSize[];
  missing: ProductMissing[];
  publishedAt: string | null;
  /** Sent back when saving: if somebody else saved in between, the API refuses. */
  updatedAt: string;
};

/** `summary` counts the whole shop, whatever the filters. */
export type AdminProductsMeta = PageMeta & { summary: { products: number; lowStock: number; outOfStock: number } };

/** Answer 200 also when some products could not be changed. */
export type BulkProductsResult = {
  done: number[];
  failed: { id: number; nameEn: string | null; reason: "INCOMPLETE" | "NOT_FOUND"; missing: ProductMissing[] }[];
};

/** Tabs of the order list (PDF 13); "confirmed" holds packed orders too (AM-108). */
export type AdminOrderTab = "all" | "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" | "returned";

/** A row of GET /admin/orders (AM-108). */
export type AdminOrderRow = {
  orderNo: string;
  /** Card orders: when paid. */
  receivedAt: string;
  name: string;
  phone: string;
  thana: { nameBn: string; nameEn: string };
  district: { nameBn: string; nameEn: string };
  /** Different products. */
  itemCount: number;
  unitCount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatusCode;
  nextStatuses: OrderStatusCode[];
  canSendToCourier: boolean;
  codDue: number;
};

/** GET /admin/orders/{no}: everything on PDF 14 (AM-113). */
export type AdminOrderPage = {
  order: Order;
  receivedAt: string;
  /** "Items (4)": all units. */
  unitCount: number;
  nextStatuses: OrderStatusCode[];
  expectedDeliveryOn: string | null;
  courier: { name: string | null; trackingCode: string | null } | null;
  consignment: {
    canCreate: boolean;
    canEdit: boolean;
    codDue: number;
    saved: { courier: string | null; name: string | null; trackingCode: string | null; codAmount: number | null } | null;
  };
  payment: { paid: number; refund: { amount: number; via: "CARD" | "HAND" } | null };
  customer: { id: number | null; orderCount: number; spent: number };
  timeline: {
    step: "PLACED" | "CONFIRMED" | "PACKED" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "RETURNED";
    state: "DONE" | "CURRENT" | "UPCOMING";
    at: string | null;
    by: { type: "CUSTOMER" | "STAFF" | "SYSTEM"; name: string | null } | null;
    note: string | null;
  }[];
  calls: {
    attempts: number;
    planned: number;
    assignedTo: { id: number; name: string } | null;
    lastResult: "NO_ANSWER" | "CALL_LATER" | "CONFIRMED" | null;
  };
  log: {
    id: number;
    kind: "NOTE" | "CALL" | "REFUND" | "REFUND_FAILED" | "RESTOCK" | "COURIER";
    at: string;
    by: { id: number; name: string } | null;
    text: string | null;
    callResult: "NO_ANSWER" | "CALL_LATER" | "CONFIRMED" | null;
  }[];
};

export type CallResult = "NO_ANSWER" | "CALL_LATER" | "CONFIRMED";

/** POST /admin/orders/{no}/calls (AM-114). */
export type AdminCallLogged = { order: AdminOrderPage; sms: "SENT" | "FAILED" | "NONE" };

/** PATCH /admin/orders/{no}/status. */
export type AdminStatusChanged = { order: AdminOrderRow; sms: "SENT" | "FAILED" | "NONE" };

/** POST /admin/orders/bulk. */
export type AdminBulkResult = {
  done: string[];
  failed: { orderNo: string; reason: "NOT_FOUND" | "NOT_POSSIBLE" | "JUST_CHANGED"; status: OrderStatusCode | null }[];
  smsFailed: string[];
};

export type AdminOrdersMeta = PageMeta & {
  /** With the other filters applied. */
  tabs: Record<AdminOrderTab, number>;
  /** The whole shop, whatever the filters. */
  summary: { newToday: number; awaitingConfirmation: number; toShip: number; cancelled7Days: number };
  zones: { id: number; nameBn: string; nameEn: string }[];
};

/** POST /admin/products/import?check=true: what the file would change (AM-104). Rows as in Excel; the header is row 1. */
export type ProductImportReport = {
  newProducts: { slug: string; nameBn: string; nameEn: string; skus: string[] }[];
  changes: {
    row: number;
    sku: string;
    product: string;
    isNewSize: boolean;
    fields: { column: string; from: string; to: string }[];
  }[];
  unchangedRows: number;
  errors: { row: number; column: string | null; message: string }[];
  /** Needed to save; null when there are errors or nothing would change. */
  token: string | null;
};

/** The answer after saving. */
export type ProductImportResult = {
  newProducts: number;
  changedProducts: number;
  changedRows: number;
  unchangedRows: number;
};

/** POST /uploads/images: `path` is saved with the product or category, `url` shows the image. */
export type StoredFile = { path: string; url: string; mimeType: string; size: number };

/** A code was sent by SMS, nobody is signed in yet (AM-83). */
export type AdminChallenge = {
  challengeId: string;
  /** "017•••••678" */
  phoneHint: string;
  expiresAt: string;
  resendAt: string;
};

/**
 * Answer to email and password (AM-123). The code is a setting of the server, off by default. Servers from
 * before that setting leave `signedIn` out and always send a code.
 */
export type AdminLoginAnswer = { signedIn: true; admin: AdminMe } | ({ signedIn?: false } & AdminChallenge);

/** GET /admin/couriers (AM-117). Hide the tracking code field unless `needsTrackingCode`. */
export type AdminCourier = { code: string; name: string; needsTrackingCode: boolean };

/** POST /admin/orders/{no}/consignment. */
export type AdminConsignmentCreated = { order: AdminOrderPage; sms: "SENT" | "FAILED" | "NONE" };

/** POST /admin/orders/consignments: what was sent, and the rows to correct. */
export type AdminConsignmentsResult = {
  done: string[];
  failed: {
    orderNo: string;
    reason: "NOT_FOUND" | "NOT_CONFIRMED" | "ALREADY_SENT" | "NOT_POSSIBLE" | "COD_TOO_HIGH" | "CODE_USED" | "JUST_CHANGED";
    message: string;
    status: OrderStatusCode | null;
  }[];
  smsFailed: string[];
};

/** GET /admin/customers/lookup?phone= (AM-119). A new number: name and address are null. */
export type AdminCustomerLookup = {
  phone: string;
  customerId: number | null;
  name: string | null;
  /** Of the last order, else the default address of the account. */
  address: Order["address"] | null;
  orderCount: number;
};

/** POST /admin/orders/quote: like the checkout quote; `cart.items[].id` is the size id. */
export type AdminManualQuote = { zone: DeliveryZone | null; cart: Cart };

/** POST /admin/orders */
export type AdminManualOrderCreated = { order: AdminOrderPage; sms: "SENT" | "FAILED" | "NONE" };

export type AdminCustomerSegment = "NEW" | "REPEAT" | "VIP" | "RETURNS";

/** GET /admin/customers (AM-125): one row per phone number. Name and district are of the last order. */
export type AdminCustomerRow = {
  phone: string;
  name: string;
  email: string | null;
  district: { id: number; nameBn: string; nameEn: string };
  /** Not cancelled. */
  orders: number;
  /** Delivered orders, Taka. */
  totalSpent: number;
  returned: number;
  firstOrderAt: string;
  lastOrderAt: string;
  segment: AdminCustomerSegment;
  hasAccount: boolean;
  blocked: boolean;
};

export type AdminCustomersMeta = PageMeta & {
  /** The four cards; the same for every filter. */
  kpis: { totalCustomers: number; newThisMonth: number; repeatRate: number; averageOrderValue: number };
};

/** POST /admin/customers/sms (AM-127). */
export type AdminCustomerSmsResult = { recipients: number; sent: number; failed: number; skipped: number; parts: number };

type AdminPlace = { id: number; nameBn: string; nameEn: string };

/** GET /admin/customers/{phone} (AM-126). */
export type AdminCustomerPage = {
  customer: AdminCustomerRow;
  /** Delivered orders, Taka. */
  averageOrderValue: number;
  lastAddress: { division: AdminPlace; district: AdminPlace; thana: AdminPlace; addressLine: string };
  /** null: a guest only, so there is nothing to block. */
  account: {
    id: number;
    name: string;
    email: string | null;
    status: "ACTIVE" | "BLOCKED";
    createdAt: string;
    lastLoginAt: string | null;
    statusChangedAt: string | null;
    /** Staff name. */
    statusChangedBy: string | null;
    addresses: {
      id: number;
      label: string;
      recipientName: string;
      phone: string;
      division: AdminPlace;
      district: AdminPlace;
      thana: AdminPlace;
      addressLine: string;
      isDefault: boolean;
    }[];
  } | null;
  /** Newest first, at most 200. */
  orders: AdminOrderRow[];
  /** All orders, cancelled ones too. */
  orderCount: number;
};

export type AdminOfferStatus = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "USED_UP" | "OFF";
export type AdminOfferTab = "all" | "active" | "scheduled" | "expired";

/** GET /admin/coupons (AM-130): coupons and flash sales in one list. */
export type AdminOfferRow = {
  kind: "COUPON" | "FLASH_SALE";
  /** Coupon id or flash sale id. */
  id: number;
  /** Coupon code, or the flash sale title. */
  code: string;
  type: "PERCENT" | "FIXED" | "FREE_DELIVERY" | "FLASH_SALE";
  /** PERCENT and FLASH_SALE (largest cut): percent; FIXED: Taka. */
  amount: number;
  minOrder: number | null;
  used: number;
  /** null: no limit. */
  limit: number | null;
  startsAt: string | null;
  endsAt: string | null;
  status: AdminOfferStatus;
};

export type AdminOffersMeta = PageMeta & { tabs: Record<AdminOfferTab, number> };

export type AdminCouponScope = "ALL" | "CATEGORIES" | "PRODUCTS";
export type AdminCouponType = "PERCENT" | "FIXED" | "FREE_DELIVERY";

/** GET /admin/coupons/{id} */
export type AdminCoupon = {
  id: number;
  code: string;
  type: AdminCouponType;
  amount: number;
  minOrder: number;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  scope: AdminCouponScope;
  categories: { id: number; nameBn: string; nameEn: string }[];
  products: { id: number; nameBn: string; nameEn: string }[];
  isActive: boolean;
  status: AdminOfferStatus;
  /** Used already: code and type cannot change. */
  locked: boolean;
};

/** GET /admin/flash-sales/{id} (AM-131). */
export type AdminFlashSale = {
  id: number;
  titleBn: string | null;
  titleEn: string | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  status: AdminOfferStatus;
  items: {
    variantId: number;
    productId: number;
    nameBn: string;
    nameEn: string;
    labelBn: string;
    labelEn: string;
    sku: string;
    /** Normal price, Taka. */
    price: number;
    salePrice: number;
    units: number;
    sold: number;
  }[];
};

/** Banners & content (PDF 20, AM-135). */
export type AdminSlideStatus = "ACTIVE" | "SCHEDULED" | "ENDED" | "OFF";
export type AdminHeroSlide = {
  id: number;
  headlineBn: string;
  headlineEn: string;
  subtitleBn: string | null;
  subtitleEn: string | null;
  ctaLabelBn: string | null;
  ctaLabelEn: string | null;
  linkUrl: string | null;
  desktopImagePath: string;
  desktopImageUrl: string;
  mobileImagePath: string;
  mobileImageUrl: string;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  status: AdminSlideStatus;
  sortOrder: number;
};
export type AdminHomeSectionKey =
  | "HERO"
  | "TRUST_STRIP"
  | "CATEGORIES"
  | "FLASH_SALE"
  | "BEST_SELLERS"
  | "BRAND_BANNER"
  | "COMBO_OFFERS"
  | "JUST_FOR_YOU"
  | "TESTIMONIALS";
export type AdminHomeSection = { key: AdminHomeSectionKey; enabled: boolean };
export type AdminAnnouncement = { textBn: string | null; textEn: string | null; isActive: boolean };

/** GET /admin/dashboard (PDF 12, AM-138). */
export type AdminDashboard = {
  /** Today in Bangladesh, "2026-12-23". */
  date: string;
  sales: { today: number; yesterday: number; changePercent: number | null };
  orders: { today: number; yesterday: number; change: number };
  pendingOrders: number;
  lowStock: { items: number; outOfStock: number; threshold: number };
  ordersByStatus: { from: string; to: string; PENDING: number; CONFIRMED: number; SHIPPED: number; DELIVERED: number; CANCELLED: number };
  topProducts: { productId: number; variantId: number; nameBn: string; nameEn: string; sizeBn: string; sizeEn: string; imageUrl: string | null; unitsSold: number }[];
  lowStockList: { productId: number; variantId: number; nameBn: string; nameEn: string; sizeBn: string; sizeEn: string; stock: number; threshold: number }[];
};
/** GET /admin/dashboard/sales (AM-139). */
export type AdminSalesDay = { date: string; orders: number; sales: number };

/** Settings › Delivery & payments (PDF 21, AM-141, AM-142). */
export type AdminZonePlace = { id: number; nameBn: string; nameEn: string };
export type AdminDeliveryZone = {
  id: number;
  nameBn: string;
  nameEn: string;
  coversBn: string;
  coversEn: string;
  charge: number;
  etaBn: string;
  etaEn: string;
  etaDays: number;
  isActive: boolean;
  isDefault: boolean;
  districts: AdminZonePlace[];
  thanas: (AdminZonePlace & { districtId: number })[];
};
export type AdminZoneSaved = AdminDeliveryZone & { moved: { kind: "district" | "thana"; id: number; fromZoneId: number }[] };
export type AdminPaymentMethodCode = "COD" | "BKASH" | "NAGAD" | "CARD";
export type AdminPaymentMethod = {
  method: AdminPaymentMethodCode;
  isEnabled: boolean;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  descriptionEn: string;
  ready: boolean;
  notReadyReason: string | null;
};
export type AdminDeliveryPayments = {
  freeDeliveryOver: number | null;
  minimumOrder: number;
  unpaidOrderMinutes: number;
  methods: AdminPaymentMethod[];
};

/** Settings › Store (AM-143). */
export type AdminSocialPlatform = "facebook" | "instagram" | "youtube" | "linkedin" | "tiktok" | "whatsapp";
export type AdminStoreDetails = {
  taglineBn: string | null;
  taglineEn: string | null;
  hotline: string | null;
  whatsapp: string | null;
  email: string | null;
  addressBn: string | null;
  addressEn: string | null;
  socialLinks: { platform: AdminSocialPlatform; url: string }[];
};
