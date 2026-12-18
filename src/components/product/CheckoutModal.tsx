
import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Wallet,
  X,
} from 'lucide-react';

const money = (amount: number) =>
  `৳${amount.toLocaleString('en-BD')}`;

export type CheckoutDetails = {
  recipientName: string;
  phone: string;
  deliveryAddress: string;
  area: string;
  city: string;
  customerNote: string;
};

type CheckoutModalProps = {
  subtotal: number;
  onClose: () => void;
  onPlace: (details: CheckoutDetails) => Promise<string>;
};

export default function CheckoutModal({
  subtotal,
  onClose,
  onPlace,
}: CheckoutModalProps) {
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [customerNote, setCustomerNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orderNumber, setOrderNumber] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!recipientName.trim() || !phone.trim() ||
        !deliveryAddress.trim() || !city.trim()) {
      setError('Please complete all required delivery details.');
      return;
    }

    if (!/^01[3-9]\d{8}$/.test(phone.trim())) {
      setError('Enter a valid Bangladeshi mobile number.');
      return;
    }

    setLoading(true);

    try {
      const number = await onPlace({
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        area: area.trim(),
        city: city.trim(),
        customerNote: customerNote.trim(),
      });

      setOrderNumber(number);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not place your order. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div className="checkout-modal modal-card">
        <button
          className="modal-close"
          onClick={onClose}
          disabled={loading}
          aria-label="Close checkout"
        >
          <X size={19} />
        </button>

        {orderNumber ? (
          <div className="order-success">
            <span><Check size={28} /></span>
            <div className="eyebrow">ORDER CONFIRMED</div>
            <h2>Thank you for shopping thoughtfully.</h2>
            <p>Your UniCraft order has been placed successfully.</p>
            <div className="checkout-total">
              <span>Order number</span>
              <b>{orderNumber}</b>
            </div>
            <p>Payment method: Cash on delivery.</p>
            <button
              className="button button-dark"
              onClick={onClose}
            >
              Continue exploring <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <>
            <div className="eyebrow">ONE LAST LITTLE THING</div>
            <h2>Checkout</h2>
            <p className="checkout-subtitle">
              A few details to get your handmade finds home.
            </p>

            <form className="checkout-form" onSubmit={handleSubmit}>
              <label>
                Full name *
                <input
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  required
                />
              </label>

              <label>
                Phone number *
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="01XXXXXXXXX"
                  autoComplete="tel"
                  maxLength={11}
                  required
                />
              </label>

              <label>
                Delivery address *
                <textarea
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                  placeholder="House, road, building"
                  rows={3}
                  autoComplete="street-address"
                  required
                />
              </label>

              <label>
                Area / District
                <input
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  placeholder="e.g. Dhanmondi"
                />
              </label>

              <label>
                City *
                <input
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  placeholder="e.g. Dhaka"
                  required
                />
              </label>

              <label>
                Order note (optional)
                <textarea
                  value={customerNote}
                  onChange={(event) => setCustomerNote(event.target.value)}
                  placeholder="Any delivery instructions?"
                  rows={2}
                />
              </label>

              <div className="payment-title">
                Payment method
              </div>

              <div className="payment-option checked">
                <span><Wallet size={17} /> Cash on delivery</span>
                <Check size={16} />
              </div>

              <div className="checkout-total">
                <span>Order subtotal</span>
                <b>{money(subtotal)}</b>
              </div>

              <div className="checkout-demo-note">
                Pay when your order is delivered. No online payment is required.
                Delivery fee is currently ৳0.
              </div>

              {error && (
                <p role="alert" className="checkout-error">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="button button-dark checkout-button"
                disabled={loading || subtotal <= 0}
              >
                {loading
                  ? 'Placing your order...'
                  : 'Place order'}
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
