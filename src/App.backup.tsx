
import { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabase';
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Bell, Check, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, ClipboardList, Clock3, CreditCard, Flower2, Heart,
  Leaf, Menu, Minus, Package, Plus, Search, ShieldCheck, ShoppingBag, SlidersHorizontal,
  Sparkles, Star, Store, Truck, UserRound, Users, Wallet, X, Instagram, Facebook,
  Mail, MapPin, CalendarDays, LayoutDashboard, LogOut, ImagePlus, Trash2,
} from 'lucide-react';

type Product = {
  id: number; name: string; category: string; price: number; creator: string;
  creatorId: number; rating: number; reviews: number; image: string; badge?: string;
  description: string; stock: number; handmade: boolean;
};

type Creator = {
  id: number; name: string; location: string; specialty: string; bio: string;
  image: string; cover: string; verified: boolean; products: number;
};

type CartLine = { productId: number; quantity: number };

type View =
  | 'home'
  | 'shop'
  | 'creators'
  | 'story'
  | 'events'
  | 'creator'
  | 'seller'
  | 'admin'
  | 'apply';

const productsSeed: Product[] = [
  { id: 1, name: 'Sunset Stoneware Vase', category: 'Home Decor', price: 1850, creator: 'Clay & Co.', creatorId: 1, rating: 4.9, reviews: 28, image: 'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=900&q=85', badge: 'Bestseller', description: 'A hand-shaped stoneware vase with a warm, earthy finish. Each piece has subtle variations that make it one of a kind.', stock: 8, handmade: true },
  { id: 2, name: 'Botanical Soy Candle', category: 'Candles', price: 790, creator: 'The Wicks Studio', creatorId: 2, rating: 4.8, reviews: 41, image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=85', badge: 'Popular', description: 'A slow-burning soy wax candle with a gentle botanical fragrance, hand-poured in a reusable glass vessel.', stock: 14, handmade: true },
  { id: 3, name: 'Woven Jute Wall Basket', category: 'Wall Art', price: 1450, creator: 'Noksha by Rupa', creatorId: 3, rating: 5.0, reviews: 17, image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=85', description: 'A textured wall accent woven from natural jute. Designed to bring a little warmth and craft into your space.', stock: 5, handmade: true },
  { id: 4, name: 'Terracotta Breakfast Bowl', category: 'Pottery', price: 620, creator: 'Clay & Co.', creatorId: 1, rating: 4.7, reviews: 19, image: 'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?auto=format&fit=crop&w=900&q=85', description: 'A small-batch ceramic bowl finished by hand. Lovely for breakfast, snacks or a thoughtful tabletop display.', stock: 12, handmade: true },
  { id: 5, name: 'Macramé Plant Hanger', category: 'Home Decor', price: 980, creator: 'Noksha by Rupa', creatorId: 3, rating: 4.9, reviews: 32, image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85', badge: 'Made to order', description: 'A carefully knotted cotton macramé hanger for your favourite indoor plant. Custom lengths are available.', stock: 4, handmade: true },
  { id: 6, name: 'Pressed Flower Journal', category: 'Stationery', price: 540, creator: 'Paperfolk Studio', creatorId: 4, rating: 4.8, reviews: 13, image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=900&q=85', description: 'A thoughtful journal with a botanical cover and smooth pages for notes, sketches and everyday ideas.', stock: 20, handmade: true },
  { id: 7, name: 'Handwoven Table Runner', category: 'Textiles', price: 2150, creator: 'Shobuj Sutro', creatorId: 5, rating: 4.9, reviews: 22, image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85', description: 'A handwoven cotton table runner that makes everyday meals feel a little more special.', stock: 6, handmade: true },
  { id: 8, name: 'Clay Bead Earrings', category: 'Accessories', price: 450, creator: 'The Little Loom', creatorId: 6, rating: 4.6, reviews: 9, image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85', description: 'Lightweight statement earrings made from individually shaped and painted clay beads.', stock: 16, handmade: true },
];

const creators: Creator[] = [
  { id: 1, name: 'Clay & Co.', location: 'Dhanmondi, Dhaka', specialty: 'Ceramics & pottery', bio: 'Small-batch ceramics shaped slowly, glazed thoughtfully and made for everyday rituals.', image: 'https://images.unsplash.com/photo-1565193298595-6fd176e1a9d1?auto=format&fit=crop&w=500&q=85', cover: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1200&q=85', verified: true, products: 12 },
  { id: 2, name: 'The Wicks Studio', location: 'Uttara, Dhaka', specialty: 'Hand-poured candles', bio: 'Beautifully scented, slow-burning candles poured in small batches with care.', image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=500&q=85', cover: 'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=1200&q=85', verified: true, products: 9 },
  { id: 3, name: 'Noksha by Rupa', location: 'Mirpur, Dhaka', specialty: 'Woven decor', bio: 'Handwoven details inspired by familiar textures, natural materials and home.', image: 'https://images.unsplash.com/photo-1590736969955-71cc94901144?auto=format&fit=crop&w=500&q=85', cover: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85', verified: true, products: 15 },
  { id: 4, name: 'Paperfolk Studio', location: 'Chattogram', specialty: 'Paper goods & journals', bio: 'Little paper goods for big ideas: journals, cards and keepsakes made by hand.', image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=500&q=85', cover: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=85', verified: false, products: 7 },
  { id: 5, name: 'Shobuj Sutro', location: 'Sylhet', specialty: 'Handwoven textiles', bio: 'A family-led weaving studio celebrating colour, patience and traditional craft.', image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=500&q=85', cover: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85', verified: true, products: 11 },
  { id: 6, name: 'The Little Loom', location: 'Rajshahi', specialty: 'Accessories & jewellery', bio: 'Playful, colourful accessories designed to make everyday outfits feel personal.', image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=500&q=85', cover: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=85', verified: false, products: 8 },
];

const categories = [
  { name: 'All', image: 'https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=500&q=85' },
  { name: 'Home Decor', image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=500&q=85' },
  { name: 'Candles', image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=500&q=85' },
  { name: 'Pottery', image: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=500&q=85' },
  { name: 'Textiles', image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=500&q=85' },
  { name: 'Accessories', image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=500&q=85' },
];

const money = (amount: number) => `৳${amount.toLocaleString('en-BD')}`;

function App() {
  const [view, setView] = useState<View>('home');
  const [products, setProducts] = useState<Product[]>(productsSeed);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedCreator, setSelectedCreator] = useState<Creator>(creators[0]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authRole, setAuthRole] = useState<'customer' | 'creator' | 'admin'>('customer');
  const [newProductOpen, setNewProductOpen] = useState(false);
  const [creatorForm, setCreatorForm] = useState({ name: '', price: '', category: 'Home Decor', description: '' });

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) =>
      (selectedCategory === 'All' || p.category === selectedCategory) &&
      `${p.name} ${p.creator} ${p.category}`.toLowerCase().includes(search.toLowerCase())
    );

    if (sort === 'price-low') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-high') list = [...list].sort((a, b) => b.price - a.price);
    if (sort === 'top-rated') list = [...list].sort((a, b) => b.rating - a.rating);

    return list;
  }, [products, selectedCategory, search, sort]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + (products.find((p) => p.id === item.productId)?.price || 0) * item.quantity,
    0
  );

  const cartProducts = cart
    .map((line) => ({ ...line, product: products.find((p) => p.id === line.productId) }))
    .filter((line) => line.product);

  useEffect(() => {
    const savedCart = localStorage.getItem('unicraft-cart');
    const savedFavorites = localStorage.getItem('unicraft-favorites');

    if (savedCart) setCart(JSON.parse(savedCart));
    if (savedFavorites) setFavorites(JSON.parse(savedFavorites));
  }, []);

  useEffect(() => {
    localStorage.setItem('unicraft-cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('unicraft-favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = (next: View) => {
    setView(next);
    setMobileMenu(false);
    setSelectedCategory('All');
    setSearch('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addToCart = (id: number) => {
    setCart((current) => {
      const existing = current.find((item) => item.productId === id);

      return existing
        ? current.map((item) =>
            item.productId === id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        : [...current, { productId: id, quantity: 1 }];
    });

    setToast('Added to your bag');
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart((current) =>
      current
        .map((item) =>
          item.productId === id
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const toggleFavorite = (id: number) => {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((f) => f !== id)
        : [...current, id]
    );
  };

  const openCreator = (creatorId: number) => {
    const found = creators.find((c) => c.id === creatorId);
    if (found) setSelectedCreator(found);
    navigate('creator');
  };

  const handleAddProduct = () => {
    if (!creatorForm.name.trim() || !creatorForm.price || Number(creatorForm.price) <= 0) {
      setToast('Add a product name and valid price');
      return;
    }

    const newProduct: Product = {
      id: Date.now(),
      name: creatorForm.name,
      category: creatorForm.category,
      price: Number(creatorForm.price),
      creator: 'Your Studio',
      creatorId: 99,
      rating: 0,
      reviews: 0,
      image: 'https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=900&q=85',
      description: creatorForm.description || 'A handmade creation, made with care.',
      stock: 1,
      handmade: true,
      badge: 'New listing',
    };

    setProducts((current) => [newProduct, ...current]);
    setNewProductOpen(false);
    setCreatorForm({ name: '', price: '', category: 'Home Decor', description: '' });
    setToast('Your product listing has been created');
  };

  return (
    <div className="app-shell">
      <div className="announcement">
        <span>Made slowly. Loved for longer.</span>
        <span className="announcement-right">
          Discover small makers across Bangladesh <ArrowUpRight size={12} />
        </span>
      </div>

      <header className="site-header">
        <button
          className="mobile-menu-button icon-button"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="Open menu"
        >
          <Menu />
        </button>

        <button className="brand" onClick={() => navigate('home')} aria-label="Unicraft home">
          <span className="brand-mark"><Flower2 size={25} strokeWidth={1.7} /></span>
          <span className="brand-name">uni<span>craft</span><small>HANDMADE MARKETPLACE</small></span>
        </button>

        <nav className={`main-nav ${mobileMenu ? 'open' : ''}`}>
          <button className={view === 'shop' ? 'active' : ''} onClick={() => navigate('shop')}>Shop</button>
          <button className={view === 'creators' ? 'active' : ''} onClick={() => navigate('creators')}>Meet the makers</button>
          <button className={view === 'story' ? 'active' : ''} onClick={() => navigate('story')}>Our story</button>
          <button className={view === 'events' ? 'active' : ''} onClick={() => navigate('events')}>Events</button>
        </nav>

        <div className="header-actions">
          <label className="header-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (view !== 'shop') setView('shop');
              }}
              placeholder="Search handmade..."
            />
          </label>

          <div className="account-wrap">
            <button
              className="icon-button account-trigger"
              onClick={() => setAccountOpen(!accountOpen)}
              aria-label="Account"
            >
              <UserRound size={20} />
            </button>

            {accountOpen && (
              <div className="account-menu">
                <div className="account-menu-title">Demo account views</div>
                <button onClick={() => { navigate('seller'); setAccountOpen(false); }}>
                  <Store size={16} /> Creator dashboard
                </button>
                <button onClick={() => { navigate('admin'); setAccountOpen(false); }}>
                  <LayoutDashboard size={16} /> Admin dashboard
                </button>
                <button onClick={() => { setAuthRole('customer'); setAuthOpen(true); setAccountOpen(false); }}>
                  <UserRound size={16} /> Customer sign in
                </button>
              </div>
            )}
          </div>

          <button className="bag-button" onClick={() => setCartOpen(true)} aria-label="Shopping bag">
            <ShoppingBag size={19} /><span>Bag</span><b>{cartCount}</b>
          </button>

          <button className="sell-link" onClick={() => navigate('apply')}>
            Apply to collaborate <ArrowUpRight size={14} />
          </button>
        </div>
      </header>

      <main>
        {view === 'home' && (
          <HomeView
            onNavigate={navigate}
            onCategory={(cat) => { setSelectedCategory(cat); navigate('shop'); }}
            onProduct={setSelectedProduct}
            onCreator={openCreator}
            onAdd={addToCart}
          />
        )}

        {view === 'shop' && (
          <ShopView
            products={filteredProducts}
            selectedCategory={selectedCategory}
            setCategory={setSelectedCategory}
            search={search}
            setSearch={setSearch}
            sort={sort}
            setSort={setSort}
            onProduct={setSelectedProduct}
            onAdd={addToCart}
            favorites={favorites}
            onFavorite={toggleFavorite}
          />
        )}

        {view === 'creators' && (
          <CreatorsView
            onCreator={openCreator}
            onApply={() => navigate('apply')}
          />
        )}

        {view === 'creator' && (
          <CreatorView
            creator={selectedCreator}
            products={products.filter((p) => p.creatorId === selectedCreator.id)}
            onProduct={setSelectedProduct}
            onAdd={addToCart}
          />
        )}

        {view === 'story' && <StoryView onNavigate={navigate} />}
        {view === 'events' && <EventsView />}

        {view === 'apply' && <ArtistApplicationView />}

        {view === 'seller' && (
          <SellerView
            products={products.filter((p) => p.creatorId === 99)}
            onAdd={() => setNewProductOpen(true)}
          />
        )}

        {view === 'admin' && (
          <AdminView
            products={products}
            orders={Math.max(0, 12 + cartCount - 1)}
          />
        )}
      </main>

      <Footer onNavigate={navigate} onSell={() => navigate('apply')} />

      {cartOpen && (
        <CartDrawer
          lines={cartProducts}
          subtotal={subtotal}
          onClose={() => setCartOpen(false)}
          onQuantity={updateQuantity}
          onCheckout={() => {
            setCartOpen(false);
            setCheckoutOpen(true);
            setOrderPlaced(false);
          }}
        />
      )}

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          creator={creators.find((c) => c.id === selectedProduct.creatorId)}
          onClose={() => setSelectedProduct(null)}
          onAdd={() => addToCart(selectedProduct.id)}
          onCreator={openCreator}
        />
      )}

      {checkoutOpen && (
        <CheckoutModal
          subtotal={subtotal}
          orderPlaced={orderPlaced}
          onClose={() => setCheckoutOpen(false)}
          onPlace={() => { setOrderPlaced(true); setCart([]); }}
        />
      )}

      {authOpen && (
        <AuthModal
  onClose={() => setAuthOpen(false)}
  onAuthenticated={async (userId) => {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      throw new Error('Could not verify your account permissions.');
    }

    if (profile.role === 'admin') {
      navigate('admin');
    } else if (profile.role === 'artist') {
      navigate('seller');
    } else if (profile.role === 'customer') {
      navigate('home');
    } else {
      throw new Error('Your account does not have a valid role.');
    }

    setAuthOpen(false);
    setToast('Welcome to UniCraft!');
  }}
/>
      )}

      {newProductOpen && (
        <NewProductModal
          form={creatorForm}
          setForm={setCreatorForm}
          onClose={() => setNewProductOpen(false)}
          onSubmit={handleAddProduct}
        />
      )}

      {toast && <div className="toast"><Check size={16} />{toast}</div>}
    </div>
  );
}

function ArtistApplicationView() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    specialty: '',
    bio: '',
    portfolio_url: '',
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setLoading(true);
    setMessage('');
    setSuccess(false);

    const application = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      specialty: form.specialty.trim(),
      bio: form.bio.trim(),
      portfolio_url: form.portfolio_url.trim() || null,
    };

    try {
      const { error } = await supabase
        .from('artist_applications')
        .insert(application);

      if (error) throw error;

      setSuccess(true);
      setMessage(
        'Your application has been submitted successfully! Our team will review it and contact you.'
      );

      setForm({
        full_name: '',
        email: '',
        phone: '',
        specialty: '',
        bio: '',
        portfolio_url: '',
      });
    } catch (error) {
      console.error('Artist application submission failed:', error);
      setMessage(
        'We could not submit your application. Please try again. If the problem continues, contact UniCraft.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container page-container">
      <div className="page-intro">
        <div className="eyebrow">JOIN THE UNICRAFT COMMUNITY</div>
        <h1>Your creativity deserves<br /><em>a bigger audience.</em></h1>
        <p>
          Are you an artist or handmade creator? Apply to collaborate with
          UniCraft and let more people discover your work.
        </p>
      </div>

      <div className="dashboard-panel" style={{ maxWidth: '720px', margin: '0 auto' }}>
        <div className="panel-heading">
          <div>
            <h2>Artist collaboration application</h2>
            <p>Tell us a little about yourself and your creations.</p>
          </div>
        </div>

        {success ? (
          <div className="order-success">
            <span><Check size={28} /></span>
            <h2>Thank you for applying!</h2>
            <p>{message}</p>
            <p>
              Our UniCraft team will review your application. If approved,
              we will contact you about the next steps.
            </p>
          </div>
        ) : (
          <form className="checkout-form" onSubmit={handleSubmit}>
            <label>
              Full name *
              <input
                type="text"
                required
                maxLength={120}
                autoComplete="name"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Enter your full name"
              />
            </label>

            <label>
              Email address *
              <input
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </label>

            <label>
              Phone number *
              <input
                type="tel"
                required
                maxLength={30}
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="01XXXXXXXXX"
              />
            </label>

            <label>
              What do you create? *
              <input
                type="text"
                required
                maxLength={150}
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                placeholder="e.g. Jewellery, pottery, candles, painting"
              />
            </label>

            <label>
              Tell us about yourself and your work *
              <textarea
                required
                maxLength={2000}
                rows={5}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Describe your creative journey and handmade products..."
              />
            </label>

            <label>
              Portfolio or social media link
              <input
                type="url"
                maxLength={500}
                value={form.portfolio_url}
                onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                placeholder="https://instagram.com/yourstudio"
              />
            </label>

            {message && (
              <p role="alert" style={{ color: '#b54747' }}>{message}</p>
            )}

            <button
              type="submit"
              className="button button-dark checkout-button"
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Submit application'}
              {!loading && <ArrowRight size={16} />}
            </button>

            <small>
              Submitting an application does not automatically create an
              artist account. Our team will review your application before
              approving collaboration.
            </small>
          </form>
        )}
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, link, onLink }: { eyebrow: string; title: string; link?: string; onLink?: () => void }) {
  return (
    <div className="section-heading">
      <div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2></div>
      {link && <button className="text-link" onClick={onLink}>{link}<ArrowRight size={16} /></button>}
    </div>
  );
}

function HomeView({ onNavigate, onCategory, onProduct, onCreator, onAdd }: { onNavigate: (v: View) => void; onCategory: (s: string) => void; onProduct: (p: Product) => void; onCreator: (id: number) => void; onAdd: (id: number) => void }) {
  return <>
    <section className="hero-section container">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-line" />A marketplace with a human touch</div>
        <h1>Find things<br />made with <em>heart.</em></h1>
        <p>Thoughtful pieces, made by creative hands. Discover the makers, stories and little details behind things worth keeping.</p>
        <div className="hero-actions">
          <button className="button button-dark" onClick={() => onNavigate('shop')}>Explore the collection <ArrowRight size={17} /></button>
          <button className="button button-plain" onClick={() => onNavigate('creators')}>Meet our makers <ArrowUpRight size={16} /></button>
        </div>
        <div className="hero-proof">
          <div className="avatar-stack"><img src={creators[0].image} /><img src={creators[2].image} /><img src={creators[3].image} /></div>
          <span><b>Independent creators</b><small>Real people. Original pieces.</small></span>
          <span className="hero-proof-divider" />
          <span className="rating-proof"><Star size={14} fill="currentColor" /> 4.9/5 <small>maker-loved finds</small></span>
        </div>
      </div>
      <div className="hero-visual">
        <div className="hero-image-main"><img src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1100&q=90" alt="Handmade objects and home decor" /></div>
        <div className="hero-image-small"><img src="https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=600&q=85" alt="Handmade ceramic pottery" /></div>
        <div className="hero-stamp"><span>THE ART OF</span><Flower2 size={22} /><b>MADE<br />BY HAND</b></div>
        <div className="hero-note"><span className="note-dot" />A little more meaningful</div>
      </div>
    </section>

    <div className="trust-strip">
      <div><ShieldCheck size={20} /><span><b>Verified makers</b><small>Know who made it</small></span></div>
      <div><HandmadeMark /><span><b>Made by hand</b><small>Not mass-produced</small></span></div>
      <div><Truck size={20} /><span><b>Thoughtful delivery</b><small>From maker to you</small></span></div>
      <div><Heart size={20} /><span><b>Made to be kept</b><small>Buy less, love longer</small></span></div>
    </div>

    <section className="container section-block">
      <SectionHeading eyebrow="Browse by feeling" title="A little something for every corner" link="View all categories" onLink={() => onNavigate('shop')} />
      <div className="category-grid">
        {categories.slice(1).map((cat) => (
          <button className="category-card" key={cat.name} onClick={() => onCategory(cat.name)}>
            <div className="category-image"><img src={cat.image} alt={cat.name} /><span><ArrowUpRight size={17} /></span></div>
            <b>{cat.name}</b><small>Explore collection</small>
          </button>
        ))}
      </div>
    </section>

    <section className="container section-block featured-block">
      <SectionHeading eyebrow="Picked with care" title="Pieces you'll want to keep" link="Shop everything" onLink={() => onNavigate('shop')} />
      <div className="product-grid">{productsSeed.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} onProduct={onProduct} onAdd={onAdd} />)}</div>
    </section>

    <section className="maker-feature container">
      <div className="maker-feature-image">
        <img src="https://images.unsplash.com/photo-1565193298595-6fd176e1a9d1?auto=format&fit=crop&w=1000&q=90" alt="Artisan shaping a handmade ceramic piece" />
        <div className="image-caption"><span>IN THE MAKER'S STUDIO</span><b>Every piece has a process.</b></div>
      </div>
      <div className="maker-feature-copy">
        <div className="eyebrow">More than just a product</div>
        <h2>Behind every handmade piece is a pair of hands, and a story.</h2>
        <p>We bring independent makers and thoughtful buyers together. From the first sketch to the final finish, every object carries a little bit of its maker with it.</p>
        <button className="button button-outline" onClick={() => onNavigate('story')}>Get to know Unicraft <ArrowRight size={16} /></button>
        <div className="maker-signature">Made with care, <span>always.</span></div>
      </div>
    </section>

    <section className="container section-block makers-section">
      <SectionHeading eyebrow="People behind the pieces" title="Meet the makers" link="Meet all creators" onLink={() => onNavigate('creators')} />
      <div className="creator-mini-grid">
        {creators.slice(0, 4).map((c) => (
          <button className="creator-mini" key={c.id} onClick={() => onCreator(c.id)}>
            <img src={c.image} alt={c.name} />
            <span><b>{c.name}{c.verified && <BadgeCheck size={14} />}</b><small>{c.specialty}</small><em>{c.location}</em></span>
            <ArrowUpRight size={17} />
          </button>
        ))}
      </div>
    </section>

    <section className="newsletter-section">
      <div className="newsletter-inner container">
        <div><div className="eyebrow">A note from Unicraft</div><h2>Good things, made by good people.</h2><p>Get first dibs on new makers, limited pieces and little stories from the world of handmade.</p></div>
        <Newsletter />
      </div>
    </section>
  </>;
}

function HandmadeMark() {
  return <span className="handmade-mark"><Sparkles size={20} /></span>;
}

function ProductCard({ product, onProduct, onAdd, compact = false, favorite, onFavorite }: { product: Product; onProduct: (p: Product) => void; onAdd: (id: number) => void; compact?: boolean; favorite?: boolean; onFavorite?: (id: number) => void }) {
  return (
    <article className={`product-card ${compact ? 'compact' : ''}`}>
      <div className="product-image-wrap">
        <button className="product-image-button" onClick={() => onProduct(product)}><img src={product.image} alt={product.name} loading="lazy" /></button>
        {product.badge && <span className="product-badge">{product.badge}</span>}
        {onFavorite && <button className={`favorite-button ${favorite ? 'is-favorite' : ''}`} onClick={() => onFavorite(product.id)} aria-label="Save to wishlist"><Heart size={17} fill={favorite ? 'currentColor' : 'none'} /></button>}
        <button className="quick-add" onClick={() => onAdd(product.id)}><Plus size={16} /><span>Quick add</span></button>
      </div>
      <div className="product-info">
        <div className="product-meta"><span>{product.category}</span><span className="product-rating"><Star size={12} fill="currentColor" /> {product.rating.toFixed(1)} <i>({product.reviews})</i></span></div>
        <button className="product-name" onClick={() => onProduct(product)}>{product.name}</button>
        <div className="product-bottom"><span className="product-creator">by {product.creator}</span><b>{money(product.price)}</b></div>
      </div>
    </article>
  );
}

function ShopView({ products, selectedCategory, setCategory, search, setSearch, sort, setSort, onProduct, onAdd, favorites, onFavorite }: { products: Product[]; selectedCategory: string; setCategory: (s: string) => void; search: string; setSearch: (s: string) => void; sort: string; setSort: (s: string) => void; onProduct: (p: Product) => void; onAdd: (id: number) => void; favorites: number[]; onFavorite: (id: number) => void }) {
  return (
    <div className="container page-container">
      <div className="page-intro shop-intro"><div className="eyebrow">The Unicraft collection</div><h1>Good things, <em>made by hand.</em></h1><p>One-of-a-kind details, thoughtful materials and pieces with a story.</p></div>
      <div className="shop-toolbar">
        <div className="shop-count">Showing <b>{products.length}</b> thoughtfully made pieces</div>
        <div className="shop-tools">
          <label className="shop-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find your something..." /></label>
          <label className="sort-select"><SlidersHorizontal size={15} /><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="top-rated">Top rated</option></select><ChevronDown size={14} /></label>
        </div>
      </div>
      <div className="filter-row">{['All', 'Home Decor', 'Candles', 'Wall Art', 'Pottery', 'Stationery', 'Textiles', 'Accessories'].map((cat) => <button key={cat} className={selectedCategory === cat ? 'selected' : ''} onClick={() => setCategory(cat)}>{cat}</button>)}</div>
      {products.length ? (
        <div className="product-grid shop-product-grid">{products.map((p) => <ProductCard key={p.id} product={p} onProduct={onProduct} onAdd={onAdd} favorite={favorites.includes(p.id)} onFavorite={onFavorite} />)}</div>
      ) : (
        <div className="empty-state"><Search size={30} /><h3>No pieces found just yet</h3><p>Try another search or choose a different category.</p><button className="button button-outline" onClick={() => { setSearch(''); setCategory('All'); }}>Clear filters</button></div>
      )}
    </div>
  );
}

function CreatorsView({ onCreator, onApply }: { onCreator: (id: number) => void; onApply: () => void }) {
  return (
    <div className="container page-container">
      <div className="page-intro creator-intro"><div className="eyebrow">Meet the people behind the pieces</div><h1>Small studios.<br /><em>Big heart.</em></h1><p>Get to know the independent makers bringing thoughtful, handmade things into the world.</p></div>
      <div className="creator-feature-banner"><img src="https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1500&q=85" alt="A maker working in a creative studio" /><div><span>THE UNICRAFT COMMUNITY</span><h2>Made in small batches,<br />with a whole lot of care.</h2></div></div>
      <div className="creator-directory-heading"><div><div className="eyebrow">Our creative community</div><h2>Find your favourite maker</h2></div><span>{creators.length} studios</span></div>
      <div className="creator-directory">
        {creators.map((c) => (
          <button className="creator-card" key={c.id} onClick={() => onCreator(c.id)}>
            <div className="creator-card-cover"><img src={c.cover} alt="" /><span><ArrowUpRight size={17} /></span></div>
            <div className="creator-card-body">
              <img className="creator-avatar" src={c.image} alt={c.name} />
              <div className="creator-card-name">{c.name} {c.verified && <BadgeCheck size={16} />}</div>
              <div className="creator-specialty">{c.specialty}</div>
              <p>{c.bio}</p>
              <div className="creator-card-foot"><span><MapPin size={13} />{c.location}</span><b>{c.products} pieces <ArrowRight size={14} /></b></div>
            </div>
          </button>
        ))}
      </div>
      <div className="join-maker-cta">
        <div>
          <div className="eyebrow">Are you a maker?</div>
          <h2>Your work deserves a wider audience.</h2>
          <p>Apply to collaborate with UniCraft and let more people discover your work.</p>
        </div>
        <button className="button button-dark" onClick={onApply}>Apply to collaborate <ArrowRight size={16} /></button>
      </div>
    </div>
  );
}

function CreatorView({ creator, products, onProduct, onAdd }: { creator: Creator; products: Product[]; onProduct: (p: Product) => void; onAdd: (id: number) => void }) {
  return (
    <div className="container page-container">
      <button className="back-link" onClick={() => window.history.length > 1 ? window.history.back() : window.scrollTo({ top: 0 })}><ChevronLeft size={15} /> Back to makers</button>
      <div className="creator-store-cover"><img src={creator.cover} alt={`${creator.name} studio`} /><div className="creator-store-overlay"><div><div className="eyebrow">A creator's corner</div><h1>{creator.name}</h1><p>{creator.specialty} · {creator.location}</p></div><span className="verified-pill"><BadgeCheck size={14} /> {creator.verified ? 'Verified creator' : 'Community creator'}</span></div></div>
      <div className="creator-store-about"><img src={creator.image} alt={creator.name} /><div><h2>A little about the maker</h2><p>{creator.bio} Every item is made with intention, in small batches and with a focus on details that matter.</p></div><div className="creator-store-stats"><span><b>{creator.products}</b><small>Pieces made</small></span><span><b>4.9</b><small>Average rating</small></span></div></div>
      <div className="section-heading store-products-heading"><div><div className="eyebrow">Made in this studio</div><h2>Shop {creator.name}</h2></div><span className="muted-text">{products.length} products</span></div>
      {products.length ? <div className="product-grid">{products.map((p) => <ProductCard key={p.id} product={p} onProduct={onProduct} onAdd={onAdd} />)}</div> : <div className="empty-state"><Package size={28} /><h3>New pieces are on the way</h3><p>This maker is preparing their next collection.</p></div>}
    </div>
  );
}

function StoryView({ onNavigate }: { onNavigate: (v: View) => void }) {
  return (
    <div className="story-page">
      <div className="container page-container">
        <div className="page-intro story-intro"><div className="eyebrow">A marketplace with meaning</div><h1>We believe in the beauty of <em>made by hand.</em></h1><p>Unicraft is a home for handmade, home decor and gift items made by creative people.</p></div>
        <div className="story-hero-image"><img src="https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1600&q=90" alt="A creative maker's working table" /></div>
        <div className="story-columns"><div><div className="eyebrow">Why we started</div><h2>Creative people need a place to be seen. Buyers need one place to find them.</h2></div><div><p>Talented makers often have no easy way to showcase their work or grow a small business. At the same time, handmade finds are scattered across social pages and small shops.</p><p>Unicraft brings those worlds together: one thoughtful marketplace where creators can show their work, buyers can discover something special, and every purchase supports a real person.</p></div></div>
        <div className="story-values"><div><span>01</span><h3>Celebrate creativity</h3><p>Make room for independent makers, new ideas and traditional skills.</p></div><div><span>02</span><h3>Shop with confidence</h3><p>Clear creator profiles, honest product details and customer reviews.</p></div><div><span>03</span><h3>Keep craft thriving</h3><p>Give handmade businesses more visibility and a way to grow.</p></div></div>
        <div className="story-cta"><h2>Find something that feels like you.</h2><button className="button button-dark" onClick={() => onNavigate('shop')}>Explore handmade <ArrowRight size={16} /></button></div>
      </div>
    </div>
  );
}

function EventsView() {
  return (
    <div className="container page-container">
      <div className="page-intro events-intro"><div className="eyebrow">Beyond the screen</div><h1>Come meet the makers <em>in person.</em></h1><p>Pop-up stalls, craft fairs and little moments to discover the people behind the pieces.</p></div>
      <div className="events-feature"><img src="https://images.unsplash.com/photo-1517457373958-b7rijkf82525?auto=format&fit=crop&w=1500&q=85" alt="Craft market stalls" /><div className="events-feature-copy"><span className="event-label">COMMUNITY NOTE</span><h2>Our next makers' market is taking shape.</h2><p>We are working with local creators on a space to meet, browse, learn and shop handmade in person.</p><div className="event-info"><span><CalendarDays size={16} /> Date to be announced</span><span><MapPin size={16} /> Dhaka, Bangladesh</span></div><button className="button button-dark" onClick={() => alert('Event announcements will be shared here soon.')}>Notify me when announced <Bell size={15} /></button></div></div>
      <div className="offline-cards"><div><Store size={22} /><h3>Pop-up stalls</h3><p>Meet makers and explore their collections up close.</p></div><div><Package size={22} /><h3>Pickup points</h3><p>Convenient collection options for your favourite finds.</p></div><div><Users size={22} /><h3>Creator showcases</h3><p>Discover new talent and the stories behind their work.</p></div></div>
    </div>
  );
}

function SellerView({ products, onAdd }: { products: Product[]; onAdd: () => void }) {
  const totalValue = products.reduce((s, p) => s + p.price * p.stock, 0);

  return (
    <div className="dashboard-page">
      <div className="container page-container">
        <div className="dashboard-topline"><div><div className="eyebrow">CREATOR SPACE / YOUR STUDIO</div><h1>Good morning, <em>maker.</em></h1><p>Your little corner of Unicraft. Keep making good things.</p></div><button className="button button-dark" onClick={onAdd}><Plus size={16} /> Add a product</button></div>
        <div className="demo-notice"><Sparkles size={16} /><span><b>Demo creator dashboard</b> — This is a frontend preview. Listings are stored in this session and are not published to a live marketplace.</span></div>
        <div className="dashboard-stats">
          <div><span className="stat-icon"><Wallet size={19} /></span><small>Estimated inventory value</small><b>{money(totalValue)}</b><em>Based on listed stock</em></div>
          <div><span className="stat-icon"><Package size={19} /></span><small>Active products</small><b>{products.length + 3}</b><em>Including sample listings</em></div>
          <div><span className="stat-icon"><ClipboardList size={19} /></span><small>Orders to manage</small><b>4</b><em>2 need attention</em></div>
          <div><span className="stat-icon"><Star size={19} /></span><small>Store rating</small><b>4.9 / 5</b><em>From 28 reviews</em></div>
        </div>
        <div className="dashboard-grid">
          <section className="dashboard-panel inventory-panel">
            <div className="panel-heading"><div><h2>Your products</h2><p>Manage what shoppers can discover.</p></div><button className="small-text-button" onClick={onAdd}>+ Add new</button></div>
            <div className="inventory-list">{[...products, ...productsSeed.slice(0, 3)].map((p) => <div className="inventory-row" key={p.id}><img src={p.image} alt="" /><div className="inventory-name"><b>{p.name}</b><small>{p.category}</small></div><span className="inventory-stock">{p.stock} in stock</span><b>{money(p.price)}</b><span className="status-live">Live</span></div>)}</div>
            {products.length === 0 && <p className="panel-hint">Your own listings will appear here. Sample listings are shown for preview.</p>}
          </section>
          <section className="dashboard-panel orders-panel">
            <div className="panel-heading"><div><h2>Recent orders</h2><p>Keep customers in the loop.</p></div><button className="small-text-button">View all</button></div>
            { [['#UC-2048','Botanical Soy Candle','To pack'],['#UC-2042','Terracotta Breakfast Bowl','In transit'],['#UC-2039','Sunset Stoneware Vase','Completed']].map((o) => <div className="order-row" key={o[0]}><div><b>{o[0]}</b><small>{o[1]}</small></div><span className={`order-status ${o[2] === 'Completed' ? 'complete' : ''}`}>{o[2]}</span></div>)}
          </section>
        </div>
        <div className="dashboard-bottom">
          <div className="dashboard-panel tip-panel"><span className="tip-icon"><Sparkles size={20} /></span><div><b>A little tip for your shop</b><p>Products with clear photos and detailed descriptions help buyers understand the care behind your work.</p></div></div>
          <div className="dashboard-panel commission-panel"><div><h3>Creator commission</h3><p>Unicraft's proposed marketplace commission</p></div><b>10–15%</b><small>Per completed creator sale</small></div>
        </div>
      </div>
    </div>
  );
}


function AdminView({ products, orders }: { products: Product[]; orders: number }) {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedApplication, setSelectedApplication] = useState<any | null>(null);

  useEffect(() => {
    fetchApplications();
  }, []);

  async function fetchApplications() {
    setLoading(true);
    setError('');

    const { data, error } = await supabase
      .from('artist_applications')
      .select('*')
      .order('submitted_at', { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setApplications(data || []);
    }

    setLoading(false);
  }

  const pendingCount = applications.filter(
    (application) => application.status === 'pending'
  ).length;

  return (
    <div className="dashboard-page">
      <div className="container page-container">
        <div className="dashboard-topline">
          <div>
            <div className="eyebrow">UNICRAFT / PLATFORM OVERVIEW</div>
            <h1>Marketplace <em>at a glance.</em></h1>
            <p>Manage the community, listings and customer experience.</p>
          </div>
          <span className="admin-mode-pill">
            <ShieldCheck size={15} /> Admin preview
          </span>
        </div>

        <div className="demo-notice">
          <CircleHelp size={16} />
          <span>
            <b>Demo admin dashboard</b> — Marketplace metrics are illustrative.
            Artist applications below are loaded from Supabase.
          </span>
        </div>

        <div className="dashboard-stats">
          <div>
            <span className="stat-icon"><Users size={19} /></span>
            <small>Registered creators</small>
            <b>126</b>
            <em>Sample data</em>
          </div>
          <div>
            <span className="stat-icon"><Package size={19} /></span>
            <small>Product listings</small>
            <b>{products.length + 118}</b>
            <em>Sample data</em>
          </div>
          <div>
            <span className="stat-icon"><ShoppingBag size={19} /></span>
            <small>Total orders</small>
            <b>{orders + 204}</b>
            <em>Sample data</em>
          </div>
          <div>
            <span className="stat-icon"><Wallet size={19} /></span>
            <small>Pending applications</small>
            <b>{loading ? '...' : pendingCount}</b>
            <em>From Supabase</em>
          </div>
        </div>

        <section className="dashboard-panel" style={{ marginBottom: 24 }}>
          <div className="panel-heading">
            <div>
              <h2>Artist applications</h2>
              <p>Review people who want to collaborate with UniCraft.</p>
            </div>
            <button
              className="button button-plain"
              onClick={fetchApplications}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>

          {loading && <p>Loading applications...</p>}

          {error && (
            <p style={{ color: '#b42318' }}>
              Could not load applications: {error}
            </p>
          )}

          {!loading && !error && applications.length === 0 && (
            <p>No artist applications have been submitted yet.</p>
          )}

          {!loading && !error && applications.map((application) => (
            <div
              className="moderation-row"
              key={application.id}
              style={{ cursor: 'pointer' }}
              onClick={() => setSelectedApplication(application)}
            >
              <div className="moderation-thumb">
                <Users size={17} />
              </div>

              <div style={{ flex: 1 }}>
                <b>{application.full_name}</b>
                <small>
                  {application.specialty || 'Specialty not provided'}
                  {' · '}
                  {application.email}
                </small>
              </div>

              <span className="pending-count">
                {application.status}
              </span>

              <ChevronRight size={17} />
            </div>
          ))}
        </section>

        <div className="dashboard-grid admin-grid">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h2>Listing moderation</h2>
                <p>Demo product moderation data.</p>
              </div>
              <span className="pending-count">3 pending</span>
            </div>

            {[
              ['Hand-painted ceramic mug', 'Clay & Co.'],
              ['Natural jute table mat', 'Noksha by Rupa'],
              ['Pressed flower bookmark', 'Paperfolk Studio']
            ].map((item, i) => (
              <div className="moderation-row" key={item[0]}>
                <div className="moderation-thumb"><ImagePlus size={17} /></div>
                <div>
                  <b>{item[0]}</b>
                  <small>{item[1]} · Submitted {i + 1}h ago</small>
                </div>
                <div className="moderation-actions">
                  <button
                    aria-label="Approve"
                    onClick={(e) => {
                      e.currentTarget.closest('.moderation-row')?.classList.add('approved-row');
                      e.currentTarget.textContent = 'Approved';
                    }}
                  >
                    <Check size={14} />
                  </button>
                  <button
                    aria-label="Reject"
                    onClick={(e) => {
                      e.currentTarget.closest('.moderation-row')?.classList.add('rejected-row');
                      e.currentTarget.textContent = 'Hidden';
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h2>Platform checklist</h2>
                <p>Operational areas to keep an eye on.</p>
              </div>
            </div>

            {[
              ['Artist applications', `${pendingCount} pending applications`],
              ['Customer support', '5 open conversations'],
              ['Delivery monitoring', '8 orders in transit'],
              ['Offline events', 'Next pop-up: to be planned']
            ].map((item) => (
              <div className="checklist-row" key={item[0]}>
                <span className="checklist-check"><Check size={13} /></span>
                <div>
                  <b>{item[0]}</b>
                  <small>{item[1]}</small>
                </div>
                <ChevronRight size={16} />
              </div>
            ))}
          </section>
        </div>
      </div>

      {selectedApplication && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedApplication(null)}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="panel-heading">
              <div>
                <div className="eyebrow">ARTIST APPLICATION</div>
                <h2>{selectedApplication.full_name}</h2>
              </div>
              <button
                className="icon-button"
                onClick={() => setSelectedApplication(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <p><b>Email:</b> {selectedApplication.email}</p>
            <p><b>Phone:</b> {selectedApplication.phone}</p>
            <p><b>Specialty:</b> {selectedApplication.specialty || 'Not provided'}</p>
            <p><b>About the artist:</b> {selectedApplication.bio || 'Not provided'}</p>
            <p>
              <b>Portfolio:</b>{' '}
              {selectedApplication.portfolio_url ? (
                <a href={selectedApplication.portfolio_url} target="_blank" rel="noreferrer">
                  View portfolio <ArrowUpRight size={14} />
                </a>
              ) : 'Not provided'}
            </p>
            <p><b>Status:</b> {selectedApplication.status}</p>
            <p>
              <b>Submitted:</b>{' '}
              {new Date(selectedApplication.submitted_at).toLocaleString()}
            </p>

            <button
              className="button button-dark"
              onClick={() => setSelectedApplication(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ProductModal({ product, creator, onClose, onAdd, onCreator }: { product: Product; creator?: Creator; onClose: () => void; onAdd: () => void; onCreator: (id: number) => void }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="product-modal modal-card">
        <button className="modal-close" onClick={onClose}><X size={19} /></button>
        <div className="product-modal-image"><img src={product.image} alt={product.name} /></div>
        <div className="product-modal-content">
          <div className="eyebrow">{product.category} · Handmade with care</div>
          <h2>{product.name}</h2>
          <div className="modal-rating"><Star size={14} fill="currentColor" /> {product.rating ? product.rating.toFixed(1) : 'New'} <span>({product.reviews} reviews)</span></div>
          <div className="modal-price">{money(product.price)}</div>
          <p>{product.description}</p>
          <div className="modal-maker">
            <img src={creator?.image || 'https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=100&q=80'} alt="" />
            <div><small>MADE BY</small><b>{product.creator}</b></div>
            {creator && <button onClick={() => { onClose(); onCreator(creator.id); }}>Visit shop <ArrowUpRight size={14} /></button>}
          </div>
          <div className="availability"><span className="availability-dot" /> {product.stock > 0 ? `${product.stock} available` : 'Made to order'} <span>·</span> Ships from Bangladesh</div>
          <button className="button button-dark modal-add-button" onClick={onAdd}>Add to bag <ShoppingBag size={17} /></button>
          <div className="modal-footnote"><ShieldCheck size={14} /> Thoughtful purchase. Directly supports an independent maker.</div>
        </div>
      </div>
    </div>
  );
}

function CartDrawer({ lines, subtotal, onClose, onQuantity, onCheckout }: { lines: { productId: number; quantity: number; product?: Product }[]; subtotal: number; onClose: () => void; onQuantity: (id: number, delta: number) => void; onCheckout: () => void }) {
  return (
    <div className="drawer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="cart-drawer">
        <div className="drawer-heading"><div><div className="eyebrow">YOUR UNICRAFT BAG</div><h2>A few good things.</h2></div><button className="icon-button" onClick={onClose}><X /></button></div>
        {lines.length ? (
          <>
            <div className="cart-items">
              {lines.map(({ productId, quantity, product }) => product && (
                <div className="cart-line" key={productId}>
                  <img src={product.image} alt={product.name} />
                  <div className="cart-line-info"><b>{product.name}</b><small>by {product.creator}</small><strong>{money(product.price)}</strong><div className="quantity-control"><button onClick={() => onQuantity(productId, -1)}><Minus size={12} /></button><span>{quantity}</span><button onClick={() => onQuantity(productId, 1)}><Plus size={12} /></button></div></div>
                  <button className="remove-line" onClick={() => onQuantity(productId, -quantity)} aria-label="Remove item"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            <div className="drawer-bottom">
              <div className="shipping-note"><Truck size={16} /><span>Delivery options are confirmed at checkout.</span></div>
              <div className="subtotal-line"><span>Subtotal</span><b>{money(subtotal)}</b></div>
              <small className="tax-note">Shipping and any applicable charges are calculated at checkout.</small>
              <button className="button button-dark checkout-button" onClick={onCheckout}>Continue to checkout <ArrowRight size={17} /></button>
              <button className="continue-shopping" onClick={onClose}>Continue exploring</button>
            </div>
          </>
        ) : (
          <div className="empty-cart"><div className="empty-cart-icon"><ShoppingBag size={26} /></div><h3>Your bag is taking a little break.</h3><p>Find something made with heart and give it a new home.</p><button className="button button-dark" onClick={onClose}>Explore the collection <ArrowRight size={16} /></button></div>
        )}
      </aside>
    </div>
  );
}

function CheckoutModal({ subtotal, orderPlaced, onClose, onPlace }: { subtotal: number; orderPlaced: boolean; onClose: () => void; onPlace: () => void }) {
  const [payment, setPayment] = useState('cod');

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="checkout-modal modal-card">
        <button className="modal-close" onClick={onClose}><X size={19} /></button>
        {orderPlaced ? (
          <div className="order-success">
            <span><Check size={28} /></span>
            <div className="eyebrow">ORDER RECEIVED</div>
            <h2>Thank you for shopping thoughtfully.</h2>
            <p>Your demo order has been placed. In a live Unicraft store, you would receive an order confirmation and tracking updates here.</p>
            <button className="button button-dark" onClick={onClose}>Continue exploring <ArrowRight size={16} /></button>
          </div>
        ) : (
          <>
            <div className="eyebrow">ONE LAST LITTLE THING</div>
            <h2>Checkout</h2>
            <p className="checkout-subtitle">A few details to get your handmade finds home.</p>
            <div className="checkout-form">
              <label>Full name<input placeholder="Your name" /></label>
              <label>Phone number<input placeholder="01XXXXXXXXX" /></label>
              <label>Delivery address<textarea placeholder="House, road, area, city" rows={3} /></label>
              <div className="payment-title">Choose a payment method</div>
              <label className={`payment-option ${payment === 'cod' ? 'checked' : ''}`}><input type="radio" name="payment" value="cod" checked={payment === 'cod'} onChange={() => setPayment('cod')} /><span><Wallet size={17} /> Cash on delivery</span><Check size={16} /></label>
              <label className={`payment-option ${payment === 'bkash' ? 'checked' : ''}`}><input type="radio" name="payment" value="bkash" checked={payment === 'bkash'} onChange={() => setPayment('bkash')} /><span><CreditCard size={17} /> bKash <small>Demo option</small></span><Check size={16} /></label>
              <label className={`payment-option ${payment === 'nagad' ? 'checked' : ''}`}><input type="radio" name="payment" value="nagad" checked={payment === 'nagad'} onChange={() => setPayment('nagad')} /><span><CreditCard size={17} /> Nagad <small>Demo option</small></span><Check size={16} /></label>
              <div className="checkout-total"><span>Order subtotal</span><b>{money(subtotal)}</b></div>
              <div className="checkout-demo-note">Demo checkout only. No payment will be collected.</div>
              <button className="button button-dark checkout-button" onClick={onPlace}>Place demo order <ArrowRight size={16} /></button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}


function AuthModal({
  onClose,
  onAuthenticated,
}: {
  onClose: () => void;
  onAuthenticated: (userId: string) => Promise<void>;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error('User account could not be verified.');
      }

      await onAuthenticated(data.user.id);
    } catch (error) {
      console.error('Login failed:', error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="auth-modal modal-card">
        <button
          className="modal-close"
          onClick={onClose}
          disabled={loading}
          aria-label="Close login"
        >
          <X size={19} />
        </button>

        <div className="brand auth-brand">
          <span className="brand-mark">
            <Flower2 size={23} />
          </span>
          <span className="brand-name">
            uni<span>craft</span>
            <small>HANDMADE MARKETPLACE</small>
          </span>
        </div>

        <h2>Welcome back.</h2>
        <p>Sign in to your UniCraft account.</p>

        <form className="checkout-form" onSubmit={handleLogin}>
          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </label>

          {errorMessage && (
            <p role="alert" style={{ color: '#b54747' }}>
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            className="button button-dark auth-continue"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <small className="auth-legal">
          Your account permissions are determined by UniCraft, not by a
          role you select.
        </small>
      </div>
    </div>
  );
}

function NewProductModal({ form, setForm, onClose, onSubmit }: { form: { name: string; price: string; category: string; description: string }; setForm: (v: { name: string; price: string; category: string; description: string }) => void; onClose: () => void; onSubmit: () => void }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="new-product-modal modal-card">
        <button className="modal-close" onClick={onClose}><X size={19} /></button>
        <div className="eyebrow">ADD TO YOUR STUDIO</div>
        <h2>List a new creation.</h2>
        <p className="checkout-subtitle">Tell shoppers a little about the piece you've made.</p>
        <div className="checkout-form">
          <label>Product name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Handwoven cotton basket" /></label>
          <div className="form-two-col">
            <label>Price (BDT)<input type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="1200" /></label>
            <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Home Decor', 'Candles', 'Pottery', 'Textiles', 'Accessories', 'Stationery', 'Wall Art'].map((c) => <option key={c}>{c}</option>)}</select></label>
          </div>
          <label>Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What makes this piece special?" /></label>
          <div className="image-placeholder"><ImagePlus size={20} /><span>Product image upload will be connected in the backend phase.</span></div>
          <button className="button button-dark checkout-button" onClick={onSubmit}>Create demo listing <ArrowRight size={16} /></button>
        </div>
      </div>
    </div>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  return (
    <form className="newsletter-form" onSubmit={(e) => { e.preventDefault(); if (email.includes('@')) setSubscribed(true); }}>
      <div className="newsletter-input"><Mail size={16} /><input type="email" required placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} /><button type="submit"><ArrowRight size={17} /></button></div>
      <small>{subscribed ? 'You’re on the list — thank you!' : 'A thoughtful note now and then. No clutter, ever.'}</small>
    </form>
  );
}

function Footer({ onNavigate, onSell }: { onNavigate: (v: View) => void; onSell: () => void }) {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand-col">
          <button className="brand footer-brand" onClick={() => onNavigate('home')}><span className="brand-mark"><Flower2 size={25} /></span><span className="brand-name">uni<span>craft</span><small>HANDMADE MARKETPLACE</small></span></button>
          <p>A home for handmade, home decor and gift items made by creative people.</p>
          <div className="social-links"><a href="https://www.instagram.com/" aria-label="Instagram" target="_blank" rel="noreferrer"><Instagram size={17} /></a><a href="https://www.facebook.com/" aria-label="Facebook" target="_blank" rel="noreferrer"><Facebook size={17} /></a></div>
        </div>
        <div className="footer-link-col"><b>Explore</b><button onClick={() => onNavigate('shop')}>Shop all</button><button onClick={() => onNavigate('creators')}>Meet the makers</button><button onClick={() => onNavigate('events')}>Events & pop-ups</button><button onClick={() => onNavigate('story')}>Our story</button></div>
        <div className="footer-link-col"><b>For creators</b><button onClick={onSell}>Apply to collaborate</button><button onClick={onSell}>Become a UniCraft artist</button><button onClick={onSell}>How it works</button></div>
        <div className="footer-link-col"><b>Need a hand?</b><a href="mailto:hello@unicraft.example">Contact us</a><button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Shipping & delivery</button><button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>FAQs</button></div>
      </div>
      <div className="container footer-bottom"><span>© 2026 Unicraft. Made with care in Bangladesh.</span><span>Thoughtfully made. Thoughtfully found.</span></div>
    </footer>
  );
}

export default App;
