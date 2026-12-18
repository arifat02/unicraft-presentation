
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';

type Product = {
  id: number | string;
  name: string;
  category: string;
  price: number;
  creator: string;
  creatorId: number | string;
  rating: number;
  reviews: number;
  image: string;
  badge?: string;
  description: string;
  stock: number;
  handmade: boolean;
};

type CartLine = {
  productId: number | string;
  quantity: number;
  product?: Product;
};

type CartDrawerProps = {
  lines: CartLine[];
  subtotal: number;
  onClose: () => void;
  onQuantity: (id: number | string, delta: number) => void;
  onCheckout: () => void;
};

const money = (amount: number) =>
  `৳${amount.toLocaleString('en-BD')}`;

export default function CartDrawer({
  lines,
  subtotal,
  onClose,
  onQuantity,
  onCheckout,
}: CartDrawerProps) {
  const hasOutOfStock = lines.some(
    ({ product, quantity }) =>
      !product || product.stock < quantity
  );

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="cart-drawer">
        <div className="drawer-heading">
          <div>
            <div className="eyebrow">YOUR UNICRAFT BAG</div>
            <h2>A few good things.</h2>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X />
          </button>
        </div>

        {lines.length ? (
          <>
            <div className="cart-items">
              {lines.map(({ productId, quantity, product }) =>
                product && (
                  <div className="cart-line" key={productId}>
                    <img src={product.image} alt={product.name} />

                    <div className="cart-line-info">
                      <b>{product.name}</b>
                      <small>by {product.creator}</small>
                      <strong>{money(product.price)}</strong>

                      <div className="quantity-control">
                        <button
                          onClick={() => onQuantity(productId, -1)}
                        >
                          <Minus size={12} />
                        </button>

                        <span>{quantity}</span>

                        <button
                          onClick={() => onQuantity(productId, 1)}
                          disabled={
                            quantity >= product.stock ||
                            product.stock <= 0
                          }
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      {quantity > product.stock && (
                        <small className="stock-warning">
                          Only {product.stock} available.
                        </small>
                      )}
                    </div>

                    <button
                      className="remove-line"
                      onClick={() =>
                        onQuantity(productId, -quantity)
                      }
                      aria-label="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )
              )}
            </div>

            <div className="drawer-bottom">
              <div className="shipping-note">
                <Truck size={16} />
                <span>
                  Delivery options are confirmed at checkout.
                </span>
              </div>

              <div className="subtotal-line">
                <span>Subtotal</span>
                <b>{money(subtotal)}</b>
              </div>

              <small className="tax-note">
                Shipping and any applicable charges are calculated at checkout.
              </small>

              <button
                className="button button-dark checkout-button"
                onClick={onCheckout}
                disabled={hasOutOfStock}
              >
                Continue to checkout <ArrowRight size={17} />
              </button>

              <button
                className="continue-shopping"
                onClick={onClose}
              >
                Continue exploring
              </button>
            </div>
          </>
        ) : (
          <div className="empty-cart">
            <div className="empty-cart-icon">
              <ShoppingBag size={26} />
            </div>
            <h3>Your bag is taking a little break.</h3>
            <p>
              Find something made with heart and give it a new home.
            </p>
            <button
              className="button button-dark"
              onClick={onClose}
            >
              Explore the collection <ArrowRight size={16} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
