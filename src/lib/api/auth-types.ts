/** The signed-in customer (GET /api/v1/me and every sign-in answer, AM-41 to AM-43). */
export type Customer = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  /** Can sign in with email and password. */
  hasPassword: boolean;
  createdAt: string;
};

/** Login cookies are set on this answer. */
export type SignedIn = { customer: Customer; isNewCustomer: boolean };

/** POST /auth/otp/request. The same answer for every number, so it does not reveal who has an account. */
export type OtpSent = { phone: string; expiresInSeconds: number; resendAfterSeconds: number };
