
import {
  ArrowUpRight,
  ShieldCheck,
  ShoppingBag,
  Star,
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

type Creator = {
  id: number | string;
  name: string;
  location: string;
  specialty: string;
  bio: string;
  image: string;
  cover: string;
  verified: boolean;
  products: number;
};

type ProductModalProps = {
  product: Product;
  creator?: Creator;
  onClose: () => void;
  onAdd: () => void;
  onCreator: (id: number | string) => void;
};

const money = (amount: number) =>
  `৳${amount.toLocaleString('en-BD')}`;

export default function ProductModal({
  product,
  creator,
  onClose,
  onAdd,
  onCreator,
}: ProductModalProps) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="product-modal modal-card">
        <button className="modal-close" onClick={onClose}>
          <X size={19} />
        </button>

        <div className="product-modal-image">
          <img src={product.image} alt={product.name} />
        </div>

        <div className="product-modal-content">
          <div className="eyebrow">
            {product.category} · Handmade with care
          </div>

          <h2>{product.name}</h2>

          <div className="modal-rating">
            <Star size={14} fill="currentColor" />
            {product.rating ? product.rating.toFixed(1) : 'New'}
            <span>({product.reviews} reviews)</span>
          </div>

          <div className="modal-price">{money(product.price)}</div>

          <p>{product.description}</p>

          <div className="modal-maker">
            <img
              src={
                creator?.image ||
                'https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=100&q=80'
              }
              alt=""
            />

            <div>
              <small>MADE BY</small>
              <b>{product.creator}</b>
            </div>

            {creator && (
              <button
                onClick={() => {
                  onClose();
                  onCreator(creator.id);
                }}
              >
                Visit shop <ArrowUpRight size={14} />
              </button>
            )}
          </div>

          <div className="availability">
            <span className="availability-dot" />
            {product.stock > 0
              ? `${product.stock} available`
              : 'Made to order'}
            <span>·</span>
            Ships from Bangladesh
          </div>

          <button
            className="button button-dark modal-add-button"
            onClick={onAdd}
            disabled={product.stock <= 0}
          >
            {product.stock > 0 ? 'Add to bag' : 'Out of stock'}
            <ShoppingBag size={17} />
          </button>

          <div className="modal-footnote">
            <ShieldCheck size={14} />
            Thoughtful purchase. Directly supports an independent maker.
          </div>
        </div>
      </div>
    </div>
  );
}
