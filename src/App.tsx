
import { supabase } from './lib/supabase';
import PasswordRecoveryModal from './components/auth/PasswordRecoveryModal';
import ArtistApplicationView from './components/artist/ArtistApplicationView';
import CheckoutModal, {
  type CheckoutDetails,
} from './components/product/CheckoutModal';
import CartDrawer from './components/product/CartDrawer';
import ProductModal from './components/product/ProductModal';
import ArtistDashboard from './components/artist/ArtistDashboard';
import AdminView from './components/admin/AdminView';
import AuthModal from './components/auth/AuthModal';
import { useAuth } from './hooks/useAuth';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Bell, Check, ChevronDown,
  ChevronLeft, Flower2, Heart, Leaf, Menu, Package, Plus, Search,
  ShieldCheck, ShoppingBag, SlidersHorizontal, Sparkles, Star, Store,
  Truck, UserRound, Users, X, Instagram, Facebook, Mail, MapPin,
  CalendarDays, LayoutDashboard, LogOut,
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
  id: string;
  name: string;
  location: string;
  specialty: string;
  bio: string;
  image: string;
  cover: string;
  verified: boolean;
  products: number;
};
type CartLine = {
  productId: number | string;
  quantity: number;
};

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


type Category = {
  id: string;
  name: string;
  image_url: string | null;
};

const money = (amount: number) => `৳${amount.toLocaleString('en-BD')}`;


function App() {
  const {
    user,
    role,
    loading: authLoading,
    recoveryMode,
    setRecoveryMode,
    handleAuthenticated,
    signOut,
  } = useAuth();

  const [view, setView] = useState<View>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [creatorsLoading, setCreatorsLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedCreator, setSelectedCreator] = useState<Creator | null>(null);
  const [favorites, setFavorites] = useState<(number | string)[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  // Filter products using the selected category and search query.
  const filteredProducts = useMemo(() => {
    let list = products.filter(
      (product) =>
        (selectedCategory === 'All' ||
          product.category === selectedCategory) &&
        `${product.name} ${product.creator} ${product.category}`
          .toLowerCase()
          .includes(search.toLowerCase())
    );

    if (sort === 'price-low') {
      list = [...list].sort((a, b) => a.price - b.price);
    }

    if (sort === 'price-high') {
      list = [...list].sort((a, b) => b.price - a.price);
    }

    if (sort === 'top-rated') {
      list = [...list].sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [products, selectedCategory, search, sort]);

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const subtotal = cart.reduce(
    (sum, item) =>
      sum +
      (products.find(
        (product) => String(product.id) === String(item.productId)
      )?.price || 0) *
      item.quantity,
    0
  );

  const cartProducts = cart
    .map((line) => ({
      ...line,
      product: products.find(
        (product) => String(product.id) === String(line.productId)
      ),
    }))
    .filter(
      (line): line is CartLine & { product: Product } =>
        Boolean(line.product)
    );

  // Restore saved cart and favorites.
  useEffect(() => {
    const savedCart = localStorage.getItem('unicraft-cart');
    const savedFavorites = localStorage.getItem('unicraft-favorites');

    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch {
        localStorage.removeItem('unicraft-cart');
      }
    }

    if (savedFavorites) {
      try {
        setFavorites(JSON.parse(savedFavorites));
      } catch {
        localStorage.removeItem('unicraft-favorites');
      }
    }
  }, []);

  // Load published artists (makers) from Supabase.
  useEffect(() => {
    let cancelled = false;

    async function loadCreators() {
      setCreatorsLoading(true);

      try {
        const [
          { data: artistRows, error: artistError },
          { data: productRows, error: productError },
        ] = await Promise.all([
          supabase
            .from('artist_profiles')
            .select(`
              user_id,
              display_name,
              location,
              specialty,
              bio,
              avatar_url,
              cover_image_url,
              is_published
            `)
            .eq('is_published', true),

          supabase
            .from('products')
            .select('artist_id')
            .eq('status', 'active')
            .not('artist_id', 'is', null),
        ]);

        if (artistError) throw artistError;
        if (productError) throw productError;

        const productCounts = new Map<string, number>();

        (productRows || []).forEach((product) => {
          if (product.artist_id) {
            productCounts.set(
              product.artist_id,
              (productCounts.get(product.artist_id) || 0) + 1
            );
          }
        });

        const loadedCreators: Creator[] = (artistRows || []).map((artist) => ({
          id: artist.user_id,
          name: artist.display_name || 'UniCraft Maker',
          location: artist.location || 'Bangladesh',
          specialty: artist.specialty || 'Handmade crafts',
          bio: artist.bio || 'A creative maker in the UniCraft community.',
          image: artist.avatar_url || '',
          cover: artist.cover_image_url || '',
          verified: true,
          products: productCounts.get(artist.user_id) || 0,
        }));

        if (!cancelled) {
          setCreators(loadedCreators);
        }
      } catch (error) {
        console.error('Could not load makers:', error);

        if (!cancelled) {
          setCreators([]);
        }
      } finally {
        if (!cancelled) {
          setCreatorsLoading(false);
        }
      }
    }

    void loadCreators();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load active product categories from Supabase.
  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      setCategoriesLoading(true);

      try {
        const { data, error } = await supabase
          .from('product_categories')
          .select('id, name, image_url')
          .eq('is_active', true)
          .order('sort_order', { ascending: true });

        if (error) throw error;

        if (!cancelled) {
          setCategories(data || []);
        }
      } catch (error) {
        console.error('Could not load categories:', error);

        if (!cancelled) {
          setCategories([]);
        }
      } finally {
        if (!cancelled) {
          setCategoriesLoading(false);
        }
      }
    }

    void loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  // Save cart whenever it changes.
  useEffect(() => {
    localStorage.setItem('unicraft-cart', JSON.stringify(cart));
  }, [cart]);

  // Save favorites whenever they change.
  useEffect(() => {
    localStorage.setItem('unicraft-favorites', JSON.stringify(favorites));
  }, [favorites]);

  // Load active products from Supabase.
  useEffect(() => {
    let cancelled = false;

    async function loadDatabaseProducts() {
      setProductsLoading(true);

      try {
        const { data: rows, error } = await supabase
          .from('products')
          .select('*')
          .eq('status', 'active')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Could not load shop products:', error);

          if (!cancelled) {
            setProducts([]);
            setProductsLoading(false);
          }

          return;
        }

        if (!rows || cancelled) {
          if (!cancelled) {
            setProducts([]);
            setProductsLoading(false);
          }

          return;
        }

        const [
          { data: categoryRows, error: categoryError },
          { data: artistRows, error: artistError },
          { data: imageRows, error: imageError },
        ] = await Promise.all([
          supabase
            .from('product_categories')
            .select('id, name'),

          supabase
            .from('artist_profiles')
            .select('user_id, display_name'),

          supabase
            .from('product_images')
            .select('product_id, image_url, sort_order')
            .order('sort_order', { ascending: true }),
        ]);

        if (categoryError) throw categoryError;
        if (artistError) throw artistError;
        if (imageError) throw imageError;

        if (cancelled) return;

        const categoryMap = new Map(
          (categoryRows || []).map((category) => [
            category.id,
            category.name,
          ])
        );

        const artistMap = new Map(
          (artistRows || []).map((artist) => [
            artist.user_id,
            artist.display_name,
          ])
        );

        const imageMap = new Map<string, string>();

        (imageRows || []).forEach((photo) => {
          if (!imageMap.has(photo.product_id)) {
            const imageUrl = photo.image_url.startsWith('http')
              ? photo.image_url
              : supabase.storage
                .from('product-images')
                .getPublicUrl(photo.image_url).data.publicUrl;

            imageMap.set(photo.product_id, imageUrl);
          }
        });

        const databaseProducts: Product[] = rows.map((row) => ({
          id: row.id,
          name: row.name,
          category: categoryMap.get(row.category_id) || 'Handmade',
          price: Number(row.price),
          creator: row.artist_id
            ? artistMap.get(row.artist_id) || 'UniCraft Artist'
            : 'UniCraft',
          creatorId: row.artist_id || 'unicraft',
          rating: 0,
          reviews: 0,
          image: imageMap.get(row.id) || '',
          badge: row.is_featured ? 'Featured' : undefined,
          description: row.description || 'A thoughtfully handmade piece.',
          stock: row.stock_quantity,
          handmade: row.is_handmade,
        }));

        if (!cancelled) {
          setProducts(databaseProducts);
          setProductsLoading(false);
        }
      } catch (error) {
        console.error('Unexpected error loading products:', error);

        if (!cancelled) {
          setProducts([]);
          setProductsLoading(false);
        }
      }
    }

    void loadDatabaseProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  // Automatically clear notifications.
  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // General navigation resets shop filters.
  const navigate = (next: View) => {
    setView(next);
    setMobileMenu(false);
    setSelectedCategory('All');
    setSearch('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Navigate to Shop while preserving the selected category.
  const openCategory = (categoryName: string) => {
    setView('shop');
    setSelectedCategory(categoryName);
    setSearch('');
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addToCart = (id: number | string) => {
    const product = products.find(
      (item) => String(item.id) === String(id)
    );

    if (!product || product.stock <= 0) {
      setToast('This product is currently out of stock.');
      return;
    }

    const existingLine = cart.find(
      (item) => String(item.productId) === String(id)
    );

    if (existingLine && existingLine.quantity >= product.stock) {
      setToast('You have reached the available stock quantity.');
      return;
    }

    setCart((current) => {
      const existing = current.find(
        (item) => String(item.productId) === String(id)
      );

      return existing
        ? current.map((item) =>
          String(item.productId) === String(id)
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
        : [...current, { productId: id, quantity: 1 }];
    });

    setToast('Added to your bag');
  };

  const updateQuantity = (id: number | string, delta: number) => {
    const product = products.find(
      (item) => String(item.id) === String(id)
    );

    setCart((current) =>
      current
        .map((item) => {
          if (String(item.productId) !== String(id)) return item;

          const nextQuantity = item.quantity + delta;

          if (nextQuantity <= 0) return null;

          if (product && nextQuantity > product.stock) {
            setToast('You have reached the available stock quantity.');
            return item;
          }

          return { ...item, quantity: nextQuantity };
        })
        .filter((item): item is CartLine => item !== null)
    );
  };

  // Guest checkout is allowed. Signed-in customers can also place orders.
  // Artist and admin accounts cannot place customer orders.
  const placeCustomerOrder = async (
    details: CheckoutDetails
  ): Promise<string> => {
    if (user && role !== 'customer') {
      throw new Error(
        'Only customer accounts can place customer orders.'
      );
    }

    if (cart.length === 0) {
      throw new Error('Your cart is empty.');
    }

    const { data, error } = await supabase.rpc(
      'create_customer_order',
      {
        p_items: cart.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
        })),
        p_recipient_name: details.recipientName,
        p_phone: details.phone,
        p_delivery_address: details.deliveryAddress,
        p_city: details.city,
        p_area: details.area || null,
        p_customer_note: details.customerNote || null,
      }
    );

    if (error) {
      throw new Error(error.message);
    }

    const result = data as {
      success?: boolean;
      order_number?: string;
    };

    if (!result?.success || !result.order_number) {
      throw new Error('Order confirmation could not be received.');
    }

    // Clear the cart only after Supabase confirms the order.
    setCart([]);

    // Update displayed stock immediately.
    setProducts((currentProducts) =>
      currentProducts.map((product) => {
        const cartItem = cart.find(
          (item) => String(item.productId) === String(product.id)
        );

        return cartItem
          ? {
            ...product,
            stock: Math.max(
              0,
              product.stock - cartItem.quantity
            ),
          }
          : product;
      })
    );

    return result.order_number;
  };

  const toggleFavorite = (id: number | string) => {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((favorite) => favorite !== id)
        : [...current, id]
    );
  };

  const openCreator = (creatorId: number | string) => {
    const found = creators.find(
      (creator) => String(creator.id) === String(creatorId)
    );

    if (found) {
      setSelectedCreator(found);
      navigate('creator');
    }
  };

  // Admins get a separate dashboard layout.
  // They never see the public storefront.
if (user && role === 'admin') {
  return (
    <div className="app-shell">
      <AdminView
        onSignOut={async () => {
          try {
            await signOut();
            setView('home');
            setToast('You have signed out.');
          } catch {
            setToast('Could not sign out. Please try again.');
          }
        }}
      />

      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}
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

        <button
          className="brand"
          onClick={() => navigate('home')}
          aria-label="Unicraft home"
        >
          <span className="brand-mark">
            <Flower2 size={25} strokeWidth={1.7} />
          </span>
          <span className="brand-name">
            uni<span>craft</span>
            <small>HANDMADE MARKETPLACE</small>
          </span>
        </button>

        <nav className={`main-nav ${mobileMenu ? 'open' : ''}`}>
          <button
            className={view === 'shop' ? 'active' : ''}
            onClick={() => navigate('shop')}
          >
            Shop
          </button>

          <button
            className={view === 'creators' ? 'active' : ''}
            onClick={() => navigate('creators')}
          >
            Meet the makers
          </button>

          <button
            className={view === 'story' ? 'active' : ''}
            onClick={() => navigate('story')}
          >
            Our story
          </button>

          <button
            className={view === 'events' ? 'active' : ''}
            onClick={() => navigate('events')}
          >
            Events
          </button>
        </nav>

        <div className="header-actions">
          <label className="header-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                if (view !== 'shop') setView('shop');
              }}
              placeholder="Search handmade..."
            />
          </label>

          <div className="account-wrap">
            <button
              type="button"
              className="icon-button account-trigger"
              onClick={() => setAccountOpen((open) => !open)}
              aria-label="Account"
            >
              <UserRound size={20} />
            </button>

            {accountOpen && (
              <div className="account-menu">
                {authLoading ? (
                  <div className="account-menu-title">
                    Loading account...
                  </div>
                ) : !user ? (
                  <>
                    <div className="account-menu-title">
                      Welcome to UniCraft
                    </div>

                    <button
                      onClick={() => {
                        setAuthOpen(true);
                        setAccountOpen(false);
                      }}
                    >
                      <UserRound size={16} /> Sign in
                    </button>
                  </>
                ) : (
                  <>
                    <div className="account-menu-title">
                      {user.email || 'Your account'}
                    </div>

                    <div className="account-menu-title">
                      Signed in as {role}
                    </div>

                    {role === 'artist' && (
                      <button
                        onClick={() => {
                          navigate('seller');
                          setAccountOpen(false);
                        }}
                      >
                        <Store size={16} /> Artist dashboard
                      </button>
                    )}

                    {role === 'admin' && (
                      <button
                        onClick={() => {
                          navigate('admin');
                          setAccountOpen(false);
                        }}
                      >
                        <LayoutDashboard size={16} /> Admin dashboard
                      </button>
                    )}

                    <button
                      onClick={async () => {
                        try {
                          await signOut();
                          navigate('home');
                          setAccountOpen(false);
                          setToast('You have signed out.');
                        } catch {
                          setToast('Could not sign out. Please try again.');
                        }
                      }}
                    >
                      <LogOut size={16} /> Sign out
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            className="bag-button"
            onClick={() => setCartOpen(true)}
            aria-label="Shopping bag"
          >
            <ShoppingBag size={19} />
            <span>Bag</span>
            <b>{cartCount}</b>
          </button>

          <button
            className="sell-link"
            onClick={() => navigate('apply')}
          >
            Apply to collaborate <ArrowUpRight size={14} />
          </button>
        </div>
      </header>

      <main>
        {view === 'home' && (
          <HomeView
            onNavigate={navigate}
            onCategory={openCategory}
            onProduct={setSelectedProduct}
            onCreator={openCreator}
            onAdd={addToCart}
            products={products}
            productsLoading={productsLoading}
            creators={creators}
            creatorsLoading={creatorsLoading}
            categories={categories}
            categoriesLoading={categoriesLoading}
          />
        )}

        {view === 'shop' && (
          <ShopView
            products={filteredProducts}
            productsLoading={productsLoading}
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
            categories={categories}
            categoriesLoading={categoriesLoading}
          />
        )}

        {view === 'creators' && (
          <CreatorsView
            onCreator={openCreator}
            onApply={() => navigate('apply')}
            creators={creators}
            creatorsLoading={creatorsLoading}
          />
        )}

        {view === 'creator' && selectedCreator && (
          <CreatorView
            creator={selectedCreator}
            products={products.filter(
              (product) =>
                String(product.creatorId) === String(selectedCreator.id)
            )}
            onProduct={setSelectedProduct}
            onAdd={addToCart}
          />
        )}

        {view === 'story' && <StoryView onNavigate={navigate} />}
        {view === 'events' && <EventsView />}

        {view === 'apply' && (
          authLoading ? (
            <div className="container page-container">
              <p>Verifying your account...</p>
            </div>
          ) : user && role === 'customer' ? (
            <ArtistApplicationView userId={user.id} />
          ) : (
            <div className="container page-container">
              <div className="empty-state">
                <ShieldCheck size={30} />
                <h3>Customer account required</h3>
                <p>
                  Please sign in with your customer account to apply
                  for an artist collaboration.
                </p>

                {!user && (
                  <button
                    className="button button-dark"
                    onClick={() => setAuthOpen(true)}
                  >
                    Sign in
                  </button>
                )}

                {user && role !== 'customer' && (
                  <button
                    className="button button-dark"
                    onClick={() => navigate('home')}
                  >
                    Return home <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>
          )
        )}

        {view === 'seller' && (
          authLoading ? (
            <div className="container page-container">
              <p>Verifying your account...</p>
            </div>
          ) : user && role === 'artist' ? (
            <ArtistDashboard userId={user.id} />
          ) : (
            <div className="container page-container">
              <div className="empty-state">
                <ShieldCheck size={30} />
                <h3>Artist access required</h3>
                <p>
                  This dashboard is only available to approved UniCraft artists.
                </p>

                <button
                  className="button button-dark"
                  onClick={() => navigate('home')}
                >
                  Return home <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )
        )}

        {view === 'admin' && (
          authLoading ? (
            <div className="container page-container">
              <p>Verifying your account...</p>
            </div>
          ) : user && role === 'admin' ? (
  <AdminView onSignOut={signOut} />
          ) : (
            <div className="container page-container">
              <div className="empty-state">
                <ShieldCheck size={30} />
                <h3>Admin access required</h3>
                <p>This area is only available to UniCraft administrators.</p>

                <button
                  className="button button-dark"
                  onClick={() => navigate('home')}
                >
                  Return home <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onSell={() => navigate('apply')}
      />

      {cartOpen && (
        <CartDrawer
          lines={cartProducts}
          subtotal={subtotal}
          onClose={() => setCartOpen(false)}
          onQuantity={updateQuantity}
          onCheckout={() => {
            setCartOpen(false);

            if (user && role !== 'customer') {
              setToast('Only customer accounts can place orders.');
              return;
            }

            setCheckoutOpen(true);
          }}
        />
      )}

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          creator={creators.find(
            (creator) =>
              String(creator.id) === String(selectedProduct.creatorId)
          )}
          onClose={() => setSelectedProduct(null)}
          onAdd={() => addToCart(selectedProduct.id)}
          onCreator={openCreator}
        />
      )}

      {checkoutOpen && (
        <CheckoutModal
          subtotal={subtotal}
          onClose={() => setCheckoutOpen(false)}
          onPlace={placeCustomerOrder}
        />
      )}

      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onAuthenticated={async (userId) => {
            const userRole = await handleAuthenticated(userId);

            if (userRole === 'admin') {
              navigate('admin');
            } else if (userRole === 'artist') {
              navigate('seller');
            } else {
              navigate('home');
            }

            setAuthOpen(false);
            setAccountOpen(false);
            setToast('Welcome to UniCraft!');
          }}
        />
      )}

      {recoveryMode && (
        <PasswordRecoveryModal
          onComplete={() => {
            setRecoveryMode(false);
            setToast('Your password has been updated!');
          }}
        />
      )}

      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  link,
  onLink,
}: {
  eyebrow: string;
  title: string;
  link?: string;
  onLink?: () => void;
}) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
      </div>
      {link && (
        <button className="text-link" onClick={onLink}>
          {link}
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}
function HomeView({
  onNavigate,
  onCategory,
  onProduct,
  onCreator,
  onAdd,
  products,
  productsLoading,
  creators,
  creatorsLoading,
  categories,
  categoriesLoading,
}: {
  onNavigate: (v: View) => void;
  onCategory: (s: string) => void;
  onProduct: (p: Product) => void;
  onCreator: (id: number | string) => void;
  onAdd: (id: number | string) => void;
  products: Product[];
  productsLoading: boolean;
  creators: Creator[];
  creatorsLoading: boolean;
  categories: Category[];
  categoriesLoading: boolean;
}) {
  return (
    <>
      <section className="hero-section container">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            A marketplace with a human touch
          </div>
          <h1>
            Find things
            <br />
            made with <em>heart.</em>
          </h1>
          <p>
            Thoughtful pieces, made by creative hands. Discover the makers,
            stories and little details behind things worth keeping.
          </p>
          <div className="hero-actions">
            <button className="button button-dark" onClick={() => onNavigate('shop')}>
              Explore the collection <ArrowRight size={17} />
            </button>
            <button className="button button-plain" onClick={() => onNavigate('creators')}>
              Meet our makers <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="hero-proof">
            <div className="avatar-stack">
              {creators.slice(0, 3).map((creator) => (
                <img
                  key={creator.id}
                  src={creator.image || '/placeholder-maker.png'}
                  alt={creator.name}
                />
              ))}
            </div>
            <span>
              <b>Independent creators</b>
              <small>Real people. Original pieces.</small>
            </span>
            <span className="hero-proof-divider" />
            <span className="rating-proof">
              <Star size={14} fill="currentColor" /> 4.9/5
              <small>maker-loved finds</small>
            </span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-image-main">
            <img
              src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1100&q=90"
              alt="Handmade objects and home decor"
            />
          </div>
          <div className="hero-image-small">
            <img
              src="https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=600&q=85"
              alt="Handmade ceramic pottery"
            />
          </div>
          <div className="hero-stamp">
            <span>THE ART OF</span>
            <Flower2 size={22} />
            <b>
              MADE
              <br />
              BY HAND
            </b>
          </div>
          <div className="hero-note">
            <span className="note-dot" />
            A little more meaningful
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <div>
          <ShieldCheck size={20} />
          <span>
            <b>Verified makers</b>
            <small>Know who made it</small>
          </span>
        </div>
        <div>
          <HandmadeMark />
          <span>
            <b>Made by hand</b>
            <small>Not mass-produced</small>
          </span>
        </div>
        <div>
          <Truck size={20} />
          <span>
            <b>Thoughtful delivery</b>
            <small>From maker to you</small>
          </span>
        </div>
        <div>
          <Heart size={20} />
          <span>
            <b>Made to be kept</b>
            <small>Buy less, love longer</small>
          </span>
        </div>
      </div>

      <section className="container section-block">
        <SectionHeading
          eyebrow="Browse by feeling"
          title="A little something for every corner"
          link="View all categories"
          onLink={() => onNavigate('shop')}
        />
        <div className="category-grid">
          {categoriesLoading ? (
            <p>Loading categories...</p>
          ) : categories.length > 0 ? (
            categories.map((cat) => (
              <button
                className="category-card"
                key={cat.id}
                onClick={() => onCategory(cat.name)}
              >
                <div className="category-image">
                <img
  src={cat.image_url || '/images/category-placeholder.jpg'}
  alt={cat.name}
  loading="lazy"
/>
                  <span><ArrowUpRight size={17} /></span>
                </div>
                <b>{cat.name}</b>
                <small>Explore collection</small>
              </button>
            ))
          ) : (
            <p>No categories are available yet.</p>
          )}
        </div>
      </section>

      <section className="container section-block featured-block">
        <SectionHeading
          eyebrow="Picked with care"
          title="Pieces you'll want to keep"
          link="Shop everything"
          onLink={() => onNavigate('shop')}
        />
        <div className="product-grid">
          {productsLoading ? (
            <p>Loading handmade pieces...</p>
          ) : products.length > 0 ? (
            products.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onProduct={onProduct}
                onAdd={onAdd}
              />
            ))
          ) : (
            <p>No handmade pieces are available yet.</p>
          )}
        </div>
      </section>

      <section className="maker-feature container">
        <div className="maker-feature-image">
          <img
            src="https://images.unsplash.com/photo-1565193298595-6fd176e1a9d1?auto=format&fit=crop&w=1000&q=90"
            alt="Artisan shaping a handmade ceramic piece"
          />
          <div className="image-caption">
            <span>IN THE MAKER'S STUDIO</span>
            <b>Every piece has a process.</b>
          </div>
        </div>
        <div className="maker-feature-copy">
          <div className="eyebrow">More than just a product</div>
          <h2>
            Behind every handmade piece is a pair of hands, and a story.
          </h2>
          <p>
            We bring independent makers and thoughtful buyers together. From
            the first sketch to the final finish, every object carries a little
            bit of its maker with it.
          </p>
          <button className="button button-outline" onClick={() => onNavigate('story')}>
            Get to know Unicraft <ArrowRight size={16} />
          </button>
          <div className="maker-signature">
            Made with care, <span>always.</span>
          </div>
        </div>
      </section>

      <section className="container section-block makers-section">
        <SectionHeading
          eyebrow="People behind the pieces"
          title="Meet the makers"
          link="Meet all creators"
          onLink={() => onNavigate('creators')}
        />
        <div className="creator-mini-grid">
          {creatorsLoading ? (
            <p>Loading our makers...</p>
          ) : creators.length > 0 ? (
            creators.slice(0, 4).map((c) => (
              <button
                className="creator-mini"
                key={c.id}
                onClick={() => onCreator(c.id)}
              >
                <img
                  src={c.image || '/placeholder-maker.png'}
                  alt={c.name}
                />
                <span>
                  <b>
                    {c.name}
                    {c.verified && <BadgeCheck size={14} />}
                  </b>
                  <small>{c.specialty}</small>
                  <em>{c.location}</em>
                </span>
                <ArrowUpRight size={17} />
              </button>
            ))
          ) : (
            <p>Our makers will appear here once their profiles are published.</p>
          )}
        </div>
      </section>

      <section className="newsletter-section">
        <div className="newsletter-inner container">
          <div>
            <div className="eyebrow">A note from Unicraft</div>
            <h2>Good things, made by good people.</h2>
            <p>
              Get first dibs on new makers, limited pieces and little stories
              from the world of handmade.
            </p>
          </div>
          <Newsletter />
        </div>
      </section>
    </>
  );
}

function HandmadeMark() {
  return (
    <span className="handmade-mark">
      <Sparkles size={20} />
    </span>
  );
}

function ProductCard({
  product,
  onProduct,
  onAdd,
  compact = false,
  favorite,
  onFavorite,
}: {
  product: Product;
  onProduct: (p: Product) => void;
  onAdd: (id: number | string) => void;
  compact?: boolean;
  favorite?: boolean;
  onFavorite?: (id: number | string) => void;
}) {
  return (
    <article className={`product-card ${compact ? 'compact' : ''}`}>
      <div className="product-image-wrap">
        <button
          className="product-image-button"
          onClick={() => onProduct(product)}
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
          />
        </button>

        {product.badge && (
          <span className="product-badge">{product.badge}</span>
        )}

        {onFavorite && (
          <button
            className={`favorite-button ${favorite ? 'is-favorite' : ''}`}
            onClick={() => onFavorite(product.id)}
            aria-label="Save to wishlist"
          >
            <Heart
              size={17}
              fill={favorite ? 'currentColor' : 'none'}
            />
          </button>
        )}

        <button
          className="quick-add"
          onClick={() => onAdd(product.id)}
          disabled={product.stock <= 0}
        >
          <Plus size={16} />
          <span>{product.stock <= 0 ? 'Out of stock' : 'Quick add'}</span>
        </button>
      </div>

      <div className="product-info">
        <div className="product-meta">
          <span>{product.category}</span>
          <span className="product-rating">
            <Star size={12} fill="currentColor" />
            {product.rating.toFixed(1)}
            <i>({product.reviews})</i>
          </span>
        </div>

        <button
          className="product-name"
          onClick={() => onProduct(product)}
        >
          {product.name}
        </button>

        <div className="product-bottom">
          <span className="product-creator">by {product.creator}</span>
          <b>{money(product.price)}</b>
        </div>
      </div>
    </article>
  );
}

function ShopView({
  products,
  productsLoading,
  selectedCategory,
  setCategory,
  search,
  setSearch,
  sort,
  setSort,
  onProduct,
  onAdd,
  favorites,
  onFavorite,
  categories,
  categoriesLoading,
}: {
  products: Product[];
  productsLoading: boolean;
  selectedCategory: string;
  setCategory: (s: string) => void;
  search: string;
  setSearch: (s: string) => void;
  sort: string;
  setSort: (s: string) => void;
  onProduct: (p: Product) => void;
  onAdd: (id: number | string) => void;
  favorites: (number | string)[];
  onFavorite: (id: number | string) => void;
  categories: Category[];
  categoriesLoading: boolean;
}) {
  return (
    <div className="container page-container">
      <div className="page-intro shop-intro">
        <div className="eyebrow">The Unicraft collection</div>
        <h1>
          Good things, <em>made by hand.</em>
        </h1>
        <p>
          One-of-a-kind details, thoughtful materials and pieces with a story.
        </p>
      </div>

      <div className="shop-toolbar">
        <div className="shop-count">
          Showing <b>{productsLoading ? '...' : products.length}</b>{' '}
          thoughtfully made pieces
        </div>

        <div className="shop-tools">
          <label className="shop-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find your something..."
            />
          </label>

          <label className="sort-select">
            <SlidersHorizontal size={15} />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="top-rated">Top rated</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
      </div>

      <div className="filter-row">
        <button
          className={selectedCategory === 'All' ? 'selected' : ''}
          onClick={() => setCategory('All')}
        >
          All
        </button>

        {categoriesLoading ? (
          <span>Loading categories...</span>
        ) : (
          categories.map((category) => (
            <button
              key={category.id}
              className={
                selectedCategory === category.name ? 'selected' : ''
              }
              onClick={() => setCategory(category.name)}
            >
              {category.name}
            </button>
          ))
        )}
      </div>


            {productsLoading ? (
        <div className="empty-state">
          <p>Loading handmade pieces...</p>
        </div>
      ) : products.length > 0 ? (
        <div className="product-grid shop-product-grid">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onProduct={onProduct}
              onAdd={onAdd}
              favorite={favorites.includes(p.id)}
              onFavorite={onFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={30} />
          <h3>No pieces found just yet</h3>
          <p>Try another search or choose a different category.</p>
          <button
            className="button button-outline"
            onClick={() => {
              setSearch('');
              setCategory('All');
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

function CreatorsView({
  onCreator,
  onApply,
  creators,
  creatorsLoading,
}: {
  onCreator: (id: number | string) => void;
  onApply: () => void;
  creators: Creator[];
  creatorsLoading: boolean;
}) {
  return (
    <div className="container page-container">
      <div className="page-intro creator-intro">
        <div className="eyebrow">Meet the people behind the pieces</div>
        <h1>Small studios.<br /><em>Big heart.</em></h1>
        <p>
          Get to know the independent makers bringing thoughtful, handmade
          things into the world.
        </p>
      </div>

      <div className="creator-feature-banner">
        <img
          src="https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1500&q=85"
          alt="A maker working in a creative studio"
        />
        <div>
          <span>THE UNICRAFT COMMUNITY</span>
          <h2>Made in small batches,<br />with a whole lot of care.</h2>
        </div>
      </div>

      <div className="creator-directory-heading">
        <div>
          <div className="eyebrow">Our creative community</div>
          <h2>Find your favourite maker</h2>
        </div>
        <span>
          {creatorsLoading ? 'Loading makers...' : `${creators.length} studios`}
        </span>
      </div>

      <div className="creator-directory">
        {creatorsLoading ? (
          <div className="empty-state"><p>Loading our makers...</p></div>
        ) : creators.length === 0 ? (
          <div className="empty-state">
            <Users size={30} />
            <h3>No makers have been published yet</h3>
            <p>
              Our creative community will appear here as maker profiles
              are approved and published.
            </p>
          </div>
        ) : (
          creators.map((c) => (
            <button
              className="creator-card"
              key={c.id}
              onClick={() => onCreator(c.id)}
            >
              <div className="creator-card-cover">
                <img src={c.cover || '/placeholder-maker.png'} alt={`${c.name} studio`} />
                <span><ArrowUpRight size={17} /></span>
              </div>
              <div className="creator-card-body">
                <img
                  className="creator-avatar"
                  src={c.image || '/placeholder-maker.png'}
                  alt={c.name}
                />
                <div className="creator-card-name">
                  {c.name} {c.verified && <BadgeCheck size={16} />}
                </div>
                <div className="creator-specialty">{c.specialty}</div>
                <p>{c.bio}</p>
                <div className="creator-card-foot">
                  <span><MapPin size={13} />{c.location}</span>
                  <b>{c.products} pieces <ArrowRight size={14} /></b>
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      <div className="join-maker-cta">
        <div>
          <div className="eyebrow">Are you a maker?</div>
          <h2>Your work deserves a wider audience.</h2>
          <p>
            Apply to collaborate with UniCraft and let more people discover
            your work.
          </p>
        </div>
        <button className="button button-dark" onClick={onApply}>
          Apply to collaborate <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

function CreatorView({
  creator,
  products,
  onProduct,
  onAdd,
}: {
  creator: Creator;
  products: Product[];
  onProduct: (p: Product) => void;
  onAdd: (id: number | string) => void;
}) {
  return (
    <div className="container page-container">
      <button
        className="back-link"
        onClick={() =>
          window.history.length > 1
            ? window.history.back()
            : window.scrollTo({ top: 0 })
        }
      >
        <ChevronLeft size={15} /> Back to makers
      </button>

      <div className="creator-store-cover">
        <img src={creator.cover} alt={`${creator.name} studio`} />
        <div className="creator-store-overlay">
          <div>
            <div className="eyebrow">A creator's corner</div>
            <h1>{creator.name}</h1>
            <p>
              {creator.specialty} · {creator.location}
            </p>
          </div>
          <span className="verified-pill">
            <BadgeCheck size={14} />
            {creator.verified ? 'Verified creator' : 'Community creator'}
          </span>
        </div>
      </div>

      <div className="creator-store-about">
        <img src={creator.image} alt={creator.name} />
        <div>
          <h2>A little about the maker</h2>
          <p>
            {creator.bio} Every item is made with intention, in small batches
            and with a focus on details that matter.
          </p>
        </div>
        <div className="creator-store-stats">
          <span>
            <b>{creator.products}</b>
            <small>Pieces made</small>
          </span>
          <span>
            <b>4.9</b>
            <small>Average rating</small>
          </span>
        </div>
      </div>

      <div className="section-heading store-products-heading">
        <div>
          <div className="eyebrow">Made in this studio</div>
          <h2>Shop {creator.name}</h2>
        </div>
        <span className="muted-text">{products.length} products</span>
      </div>

      {products.length ? (
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onProduct={onProduct}
              onAdd={onAdd}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Package size={28} />
          <h3>New pieces are on the way</h3>
          <p>This maker is preparing their next collection.</p>
        </div>
      )}
    </div>
  );
}

function StoryView({ onNavigate }: { onNavigate: (v: View) => void }) {
  return (
    <div className="story-page">
      <div className="container page-container">
        <div className="page-intro story-intro">
          <div className="eyebrow">A marketplace with meaning</div>
          <h1>
            We believe in the beauty of <em>made by hand.</em>
          </h1>
          <p>
            Unicraft is a home for handmade, home decor and gift items made
            by creative people.
          </p>
        </div>

        <div className="story-hero-image">
          <img
            src="https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1600&q=90"
            alt="A creative maker's working table"
          />
        </div>

        <div className="story-columns">
          <div>
            <div className="eyebrow">Why we started</div>
            <h2>
              Creative people need a place to be seen. Buyers need one place
              to find them.
            </h2>
          </div>
          <div>
            <p>
              Talented makers often have no easy way to showcase their work
              or grow a small business. At the same time, handmade finds are
              scattered across social pages and small shops.
            </p>
            <p>
              Unicraft brings those worlds together: one thoughtful
              marketplace where creators can show their work, buyers can
              discover something special, and every purchase supports a real
              person.
            </p>
          </div>
        </div>

        <div className="story-values">
          <div>
            <span>01</span>
            <h3>Celebrate creativity</h3>
            <p>
              Make room for independent makers, new ideas and traditional
              skills.
            </p>
          </div>
          <div>
            <span>02</span>
            <h3>Shop with confidence</h3>
            <p>
              Clear creator profiles, honest product details and customer
              reviews.
            </p>
          </div>
          <div>
            <span>03</span>
            <h3>Keep craft thriving</h3>
            <p>
              Give handmade businesses more visibility and a way to grow.
            </p>
          </div>
        </div>

        <div className="story-cta">
          <h2>Find something that feels like you.</h2>
          <button
            className="button button-dark"
            onClick={() => onNavigate('shop')}
          >
            Explore handmade <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

function EventsView() {
  return (
    <div className="container page-container">
      <div className="page-intro events-intro">
        <div className="eyebrow">Beyond the screen</div>
        <h1>
          Come meet the makers <em>in person.</em>
        </h1>
        <p>
          Pop-up stalls, craft fairs and little moments to discover the people
          behind the pieces.
        </p>
      </div>

      <div className="events-feature">
        <img
          src="https://images.unsplash.com/photo-1517457373958-b7rijkf82525?auto=format&fit=crop&w=1500&q=85"
          alt="Craft market stalls"
        />
        <div className="events-feature-copy">
          <span className="event-label">COMMUNITY NOTE</span>
          <h2>Our next makers' market is taking shape.</h2>
          <p>
            We are working with local creators on a space to meet, browse,
            learn and shop handmade in person.
          </p>
          <div className="event-info">
            <span>
              <CalendarDays size={16} /> Date to be announced
            </span>
            <span>
              <MapPin size={16} /> Dhaka, Bangladesh
            </span>
          </div>
          <button
            className="button button-dark"
            onClick={() =>
              alert('Event announcements will be shared here soon.')
            }
          >
            Notify me when announced <Bell size={15} />
          </button>
        </div>
      </div>

      <div className="offline-cards">
        <div>
          <Store size={22} />
          <h3>Pop-up stalls</h3>
          <p>Meet makers and explore their collections up close.</p>
        </div>
        <div>
          <Package size={22} />
          <h3>Pickup points</h3>
          <p>Convenient collection options for your favourite finds.</p>
        </div>
        <div>
          <Users size={22} />
          <h3>Creator showcases</h3>
          <p>Discover new talent and the stories behind their work.</p>
        </div>
      </div>
    </div>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  return (
    <form
      className="newsletter-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (email.includes('@')) setSubscribed(true);
      }}
    >
      <div className="newsletter-input">
        <Mail size={16} />
        <input
          type="email"
          required
          placeholder="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit">
          <ArrowRight size={17} />
        </button>
      </div>
      <small>
        {subscribed
          ? 'You’re on the list — thank you!'
          : 'A thoughtful note now and then. No clutter, ever.'}
      </small>
    </form>
  );
}

function Footer({
  onNavigate,
  onSell,
}: {
  onNavigate: (v: View) => void;
  onSell: () => void;
}) {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand-col">
          <button
            className="brand footer-brand"
            onClick={() => onNavigate('home')}
          >
            <span className="brand-mark">
              <Flower2 size={25} />
            </span>
            <span className="brand-name">
              uni<span>craft</span>
              <small>HANDMADE MARKETPLACE</small>
            </span>
          </button>
          <p>
            A home for handmade, home decor and gift items made by creative
            people.
          </p>
          <div className="social-links">
            <a
              href="https://www.instagram.com/"
              aria-label="Instagram"
              target="_blank"
              rel="noreferrer"
            >
              <Instagram size={17} />
            </a>
            <a
              href="https://www.facebook.com/"
              aria-label="Facebook"
              target="_blank"
              rel="noreferrer"
            >
              <Facebook size={17} />
            </a>
          </div>
        </div>

        <div className="footer-link-col">
          <b>Explore</b>
          <button onClick={() => onNavigate('shop')}>Shop all</button>
          <button onClick={() => onNavigate('creators')}>
            Meet the makers
          </button>
          <button onClick={() => onNavigate('events')}>
            Events & pop-ups
          </button>
          <button onClick={() => onNavigate('story')}>Our story</button>
        </div>

        <div className="footer-link-col">
          <b>For creators</b>
          <button onClick={onSell}>Apply to collaborate</button>
          <button onClick={onSell}>Become a UniCraft artist</button>
          <button onClick={onSell}>How it works</button>
        </div>

        <div className="footer-link-col">
          <b>Need a hand?</b>
          <a href="mailto:hello@unicraft.example">Contact us</a>
          <button
            onClick={() =>
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
          >
            Shipping & delivery
          </button>
          <button
            onClick={() =>
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
          >
            FAQs
          </button>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© 2026 Unicraft. Made with care in Bangladesh.</span>
        <span>Thoughtfully made. Thoughtfully found.</span>
      </div>
    </footer>
  );
}

export default App;
