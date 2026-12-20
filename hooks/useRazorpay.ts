export interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (res: any) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
let loader: Promise<void> | null = null;

/** Loads Razorpay's checkout.js once. */
export const loadRazorpay = (): Promise<void> => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay needs a browser."));
  }
  if (window.Razorpay) return Promise.resolve();

  loader ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () =>
      reject(new Error("Could not load Razorpay. Check your connection."));
    document.body.appendChild(s);
  });

  loader.catch(() => {
    loader = null; // allow retry
  });
  return loader;
};

export class PaymentDismissed extends Error {
  constructor() {
    super("Payment cancelled.");
    this.name = "PaymentDismissed";
  }
}

interface PayArgs {
  key: string;
  orderId: string;
  amount: number; // paise
  currency?: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  /** Called when a payment attempt fails. The user can retry inside the modal. */
  onFailed?: (message: string) => void;
}

/** Opens Razorpay. Resolves with the signed payment, rejects with PaymentDismissed if closed. */
export const payWithRazorpay = async (a: PayArgs): Promise<RazorpaySuccess> => {
  await loadRazorpay();
  if (!window.Razorpay) throw new Error("Razorpay is not available.");

  return new Promise<RazorpaySuccess>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: a.key,
      order_id: a.orderId,
      amount: a.amount,
      currency: a.currency ?? "INR",
      name: a.name,
      description: a.description,
      prefill: a.prefill,
      theme: { color: "#6B2D5C" },
      handler: (res: RazorpaySuccess) => resolve(res),
      modal: { ondismiss: () => reject(new PaymentDismissed()) },
    });

    rzp.on("payment.failed", (res: any) =>
      a.onFailed?.(
        res?.error?.description ?? "Payment failed. Please try again.",
      ),
    );

    rzp.open();
  });
};
