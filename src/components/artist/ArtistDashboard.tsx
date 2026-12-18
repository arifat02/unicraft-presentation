
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  BadgeCheck,
  CalendarDays,
  CircleHelp,
  Package,
  Sparkles,
  Wallet,
  ShoppingBag,
  Clock3,
} from 'lucide-react';

type ArtistDashboardProps = {
  userId: string;
};

type ArtistProfile = {
  display_name: string;
  specialty: string | null;
  location: string | null;
  bio: string | null;
};

type ArtistProduct = {
  id: string;
  name: string;
  price: number;
  stock_quantity: number;
  status: string;
};

type ArtistSale = {
  order_id: string;
  product_name: string;
  quantity: number;
  line_total: number;
  created_at: string;
};

type ArtistEarning = {
  id: string;
  net_amount: number;
  status: string;
  earned_at: string;
};

type ArtistPayout = {
  id: string;
  amount: number;
  status: string;
  payout_method: string | null;
  requested_at: string;
};

const money = (amount: number) =>
  `৳${Number(amount || 0).toLocaleString('en-BD')}`;

export default function ArtistDashboard({ userId }: ArtistDashboardProps) {
  const [profile, setProfile] = useState<ArtistProfile | null>(null);
  const [products, setProducts] = useState<ArtistProduct[]>([]);
  const [sales, setSales] = useState<ArtistSale[]>([]);
  const [earnings, setEarnings] = useState<ArtistEarning[]>([]);
  const [payouts, setPayouts] = useState<ArtistPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) {
      setError('Please sign in to view your artist dashboard.');
      setLoading(false);
      return;
    }

    fetchDashboard();
  }, [userId]);

  async function fetchDashboard() {
    setLoading(true);
    setError('');

    try {
      const [
        profileResult,
        productsResult,
        salesResult,
        earningsResult,
        payoutsResult,
      ] = await Promise.all([
        supabase
          .from('artist_profiles')
          .select('display_name, specialty, location, bio')
          .eq('user_id', userId)
          .maybeSingle(),

        supabase
          .from('products')
          .select('id, name, price, stock_quantity, status')
          .eq('artist_id', userId)
          .order('created_at', { ascending: false }),

        supabase
          .from('order_items')
          .select('order_id, product_name, quantity, line_total, created_at')
          .eq('artist_id', userId)
          .order('created_at', { ascending: false }),

        supabase
          .from('artist_earnings')
          .select('id, net_amount, status, earned_at')
          .eq('artist_id', userId)
          .order('earned_at', { ascending: false }),

        supabase
          .from('artist_payouts')
          .select('id, amount, status, payout_method, requested_at')
          .eq('artist_id', userId)
          .order('requested_at', { ascending: false }),
      ]);

      const queryError =
        profileResult.error ||
        productsResult.error ||
        salesResult.error ||
        earningsResult.error ||
        payoutsResult.error;

      if (queryError) throw queryError;

      setProfile(profileResult.data);
      setProducts(productsResult.data || []);
      setSales(salesResult.data || []);
      setEarnings(earningsResult.data || []);
      setPayouts(payoutsResult.data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load your artist dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }

  const activeProducts = products.filter(
    (product) => product.status === 'active'
  );

  const totalUnitsSold = sales.reduce(
    (total, sale) => total + Number(sale.quantity || 0),
    0
  );

  const totalSales = sales.reduce(
    (total, sale) => total + Number(sale.line_total || 0),
    0
  );

  const availableEarnings = earnings
    .filter((earning) => earning.status === 'available')
    .reduce((total, earning) => total + Number(earning.net_amount || 0), 0);

  const totalEarnings = earnings
    .filter((earning) => earning.status !== 'void')
    .reduce((total, earning) => total + Number(earning.net_amount || 0), 0);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="container page-container">
          <p>Loading your artist dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="container page-container">
        <div className="dashboard-topline">
          <div>
            <div className="eyebrow">CREATOR SPACE / ARTIST DASHBOARD</div>
            <h1>
              Welcome, <em>{profile?.display_name || 'maker'}.</em>
            </h1>
            <p>Your UniCraft collaboration overview.</p>
          </div>

          <span className="admin-mode-pill">
            <BadgeCheck size={15} /> Verified artist
          </span>
        </div>

        <div className="demo-notice">
          <CircleHelp size={16} />
          <span>
            <b>Your artist workspace</b> — Your products, sales, earnings and
            payouts are displayed here. UniCraft manages listings, inventory,
            pricing and customer orders.
          </span>
        </div>

        {error && (
          <div className="demo-notice" style={{ color: '#b42318' }}>
            {error}
          </div>
        )}

        {!error && !profile && (
          <div className="demo-notice">
            Your artist profile has not been created yet. Please contact
            UniCraft's administration team.
          </div>
        )}

        <div className="dashboard-stats">
          <div>
            <span className="stat-icon"><Package size={19} /></span>
            <small>Active products</small>
            <b>{activeProducts.length}</b>
            <em>Managed by UniCraft</em>
          </div>

          <div>
            <span className="stat-icon"><ShoppingBag size={19} /></span>
            <small>Units sold</small>
            <b>{totalUnitsSold}</b>
            <em>{sales.length} sales records</em>
          </div>

          <div>
            <span className="stat-icon"><Wallet size={19} /></span>
            <small>Total net earnings</small>
            <b>{money(totalEarnings)}</b>
            <em>After platform commission</em>
          </div>

          <div>
            <span className="stat-icon"><Clock3 size={19} /></span>
            <small>Available earnings</small>
            <b>{money(availableEarnings)}</b>
            <em>Recorded by UniCraft</em>
          </div>
        </div>

        <div className="dashboard-grid">
          <section className="dashboard-panel inventory-panel">
            <div className="panel-heading">
              <div>
                <h2>Your products</h2>
                <p>Products assigned to your artist profile.</p>
              </div>
            </div>

            {products.length === 0 ? (
              <p className="panel-hint">
                No products have been assigned to your artist profile yet.
                UniCraft will add your approved products here.
              </p>
            ) : (
              <div className="inventory-list">
                {products.map((product) => (
                  <div className="inventory-row" key={product.id}>
                    <div className="inventory-name">
                      <b>{product.name}</b>
                      <small>
                        {product.status === 'active'
                          ? 'Active listing'
                          : product.status}
                      </small>
                    </div>

                    <b>{money(product.price)}</b>

                    <span className="status-live">
                      {product.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <p className="panel-hint">
              Product prices, listings and stock are managed by UniCraft.
            </p>
          </section>

          <section className="dashboard-panel orders-panel">
            <div className="panel-heading">
              <div>
                <h2>Recent sales</h2>
                <p>Your products' sales activity.</p>
              </div>
            </div>

            {sales.length === 0 ? (
              <p className="panel-hint">
                Your sales records will appear here when your products are sold.
              </p>
            ) : (
              sales.slice(0, 5).map((sale, index) => (
                <div className="order-row" key={`${sale.order_id}-${index}`}>
                  <div>
                    <b>{sale.product_name}</b>
                    <small>
                      {sale.quantity} sold · {formatDate(sale.created_at)}
                    </small>
                  </div>
                  <b>{money(sale.line_total)}</b>
                </div>
              ))
            )}
          </section>
        </div>

        <div className="dashboard-grid" style={{ marginTop: 24 }}>
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h2>Earnings history</h2>
                <p>Your recorded earnings after commission.</p>
              </div>
            </div>

            {earnings.length === 0 ? (
              <p className="panel-hint">
                Your earnings will appear here after completed sales are
                processed.
              </p>
            ) : (
              earnings.slice(0, 5).map((earning) => (
                <div className="order-row" key={earning.id}>
                  <div>
                    <b>{money(earning.net_amount)}</b>
                    <small>{formatDate(earning.earned_at)}</small>
                  </div>
                  <span className="order-status">{earning.status}</span>
                </div>
              ))
            )}
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h2>Payout history</h2>
                <p>Updates on your artist payouts.</p>
              </div>
            </div>

            {payouts.length === 0 ? (
              <p className="panel-hint">
                No payout records are available yet.
              </p>
            ) : (
              payouts.slice(0, 5).map((payout) => (
                <div className="order-row" key={payout.id}>
                  <div>
                    <b>{money(payout.amount)}</b>
                    <small>
                      {payout.payout_method || 'Payout'} ·{' '}
                      {formatDate(payout.requested_at)}
                    </small>
                  </div>
                  <span className="order-status">{payout.status}</span>
                </div>
              ))
            )}
          </section>
        </div>

        <div className="dashboard-bottom">
          <div className="dashboard-panel tip-panel">
            <span className="tip-icon"><Sparkles size={20} /></span>
            <div>
              <b>A little note from UniCraft</b>
              <p>
                Keep creating beautiful handmade pieces. Our team manages your
                product listings and customer orders while you focus on your
                craft.
              </p>
            </div>
          </div>

          <div className="dashboard-panel commission-panel">
            <div>
              <h3>Your artist profile</h3>
              <p>{profile?.specialty || 'Specialty not added yet'}</p>
              <small>{profile?.location || 'Location not added yet'}</small>
            </div>
            <CalendarDays size={22} />
          </div>
        </div>
      </div>
    </div>
  );
}
