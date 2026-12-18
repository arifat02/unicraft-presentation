
import CategoryManagement from './CategoryManagement';
import MakerManagement from './MakerManagement';
import OrderManagement from './OrderManagement';
import ProductManagement from './ProductManagement';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

import {
  ArrowUpRight,
  ChevronRight,
  CircleHelp,
  Flower2,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
  X,
} from 'lucide-react';

type ArtistApplication = {
  id: string;
  user_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  specialty: string | null;
  bio: string | null;
  portfolio_url: string | null;
  status: string;
  submitted_at: string;
  reviewed_at?: string | null;
};

type DashboardStats = {
  artists: number;
  products: number;
  orders: number;
  pendingApplications: number;
};

type AdminSection =
  | 'artists'
  | 'products'
  | 'orders'
  | 'events';

type AdminViewProps = {
  onSignOut: () => void;
};

export default function AdminView({ onSignOut }: AdminViewProps) {
  const [applications, setApplications] = useState<ArtistApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  const [error, setError] = useState('');
  const [statsError, setStatsError] = useState('');
  const [actionError, setActionError] = useState('');

  const [actionLoading, setActionLoading] = useState(false);

  const [activeSection, setActiveSection] =
    useState<AdminSection>('artists');

  const [stats, setStats] = useState<DashboardStats>({
    artists: 0,
    products: 0,
    orders: 0,
    pendingApplications: 0,
  });

  const [selectedApplication, setSelectedApplication] =
    useState<ArtistApplication | null>(null);

  useEffect(() => {
    void refreshDashboard();
  }, []);

  async function fetchApplications() {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('artist_applications')
        .select('*')
        .order('submitted_at', { ascending: false });

      if (error) throw error;

      setApplications((data || []) as ArtistApplication[]);
    } catch (error: unknown) {
      console.error('Could not load applications:', error);

      setError(
        error instanceof Error
          ? error.message
          : 'Could not load artist applications.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function fetchDashboardStats() {
    setStatsLoading(true);
    setStatsError('');

    try {
      const [
        artistsResult,
        productsResult,
        ordersResult,
        pendingResult,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'artist'),

        supabase
          .from('products')
          .select('id', { count: 'exact', head: true }),

        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true }),

        supabase
          .from('artist_applications')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending'),
      ]);

      const results = [
        artistsResult,
        productsResult,
        ordersResult,
        pendingResult,
      ];

      const failedResult = results.find((result) => result.error);

      if (failedResult?.error) {
        throw failedResult.error;
      }

      setStats({
        artists: artistsResult.count ?? 0,
        products: productsResult.count ?? 0,
        orders: ordersResult.count ?? 0,
        pendingApplications: pendingResult.count ?? 0,
      });
    } catch (error: unknown) {
      console.error('Could not load dashboard statistics:', error);

      setStatsError(
        error instanceof Error
          ? error.message
          : 'Could not load dashboard statistics.'
      );
    } finally {
      setStatsLoading(false);
    }
  }

  async function refreshDashboard() {
    await Promise.all([
      fetchApplications(),
      fetchDashboardStats(),
    ]);
  }

  async function handleReview(action: 'approve' | 'reject') {
    if (!selectedApplication) return;

    const application = selectedApplication;

    if (action === 'approve' && !application.user_id) {
      setActionError(
        'This application is not linked to a customer account and cannot be approved automatically.'
      );
      return;
    }

    const actionLabel = action === 'approve' ? 'approve' : 'reject';

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} ${application.full_name}'s application?`
    );

    if (!confirmed) return;

    setActionLoading(true);
    setActionError('');

    try {
      const functionName =
        action === 'approve'
          ? 'approve_artist_application'
          : 'reject_artist_application';

      const { error } = await supabase.rpc(functionName, {
        p_application_id: application.id,
      });

      if (error) throw error;

      setSelectedApplication(null);

      await refreshDashboard();
    } catch (error: unknown) {
      console.error('Application review failed:', error);

      setActionError(
        error instanceof Error
          ? error.message
          : 'Something went wrong while reviewing this application.'
      );
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <>
      {/* Admin header */}
      <header className="site-header">
        <div className="brand">
          <span className="brand-mark">
            <Flower2 size={25} strokeWidth={1.7} />
          </span>

          <span className="brand-name">
            uni<span>craft</span>
            <small>HANDMADE MARKETPLACE</small>
          </span>
        </div>

        <nav className="main-nav">
          <button
            type="button"
            className={activeSection === 'artists' ? 'active' : ''}
            onClick={() => setActiveSection('artists')}
          >
            Artist Management
          </button>

          <button
            type="button"
            className={activeSection === 'products' ? 'active' : ''}
            onClick={() => setActiveSection('products')}
          >
            Product Management
          </button>

          <button
            type="button"
            className={activeSection === 'orders' ? 'active' : ''}
            onClick={() => setActiveSection('orders')}
          >
            Customer Orders
          </button>

          <button
            type="button"
            className={activeSection === 'events' ? 'active' : ''}
            onClick={() => setActiveSection('events')}
          >
            Event Management
          </button>
        </nav>

        <div className="header-actions">
          <span className="admin-mode-pill">
            <ShieldCheck size={15} /> Admin
          </span>

          <button
            type="button"
            className="button button-plain"
            onClick={onSignOut}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </header>

      <div className="dashboard-page">
        <div className="container page-container">
          {/* Dashboard heading */}
          <div className="dashboard-topline">
            <div>
              <div className="eyebrow">
                UNICRAFT / PLATFORM OVERVIEW
              </div>

              <h1>
                Marketplace <em>at a glance.</em>
              </h1>

              <p>
                Manage the community, listings and customer experience.
              </p>
            </div>

            <span className="admin-mode-pill">
              <ShieldCheck size={15} /> Admin preview
            </span>
          </div>

          {/* Dashboard notice */}
          <div className="demo-notice">
            <CircleHelp size={16} />

            <span>
              <b>Live admin dashboard</b> — Statistics and artist
              applications are loaded from Supabase.
            </span>
          </div>

          {/* Dashboard statistics */}
          <div className="dashboard-stats">
            <div>
              <span className="stat-icon">
                <Users size={19} />
              </span>

              <small>Registered creators</small>
              <b>{statsLoading ? '...' : stats.artists}</b>
              <em>From Supabase</em>
            </div>

            <div>
              <span className="stat-icon">
                <Package size={19} />
              </span>

              <small>Product listings</small>
              <b>{statsLoading ? '...' : stats.products}</b>
              <em>From Supabase</em>
            </div>

            <div>
              <span className="stat-icon">
                <ShoppingBag size={19} />
              </span>

              <small>Total orders</small>
              <b>{statsLoading ? '...' : stats.orders}</b>
              <em>From Supabase</em>
            </div>

            <div>
              <span className="stat-icon">
                <Wallet size={19} />
              </span>

              <small>Pending applications</small>
              <b>
                {statsLoading ? '...' : stats.pendingApplications}
              </b>
              <em>From Supabase</em>
            </div>
          </div>

          {/* Statistics error */}
          {statsError && (
            <p role="alert" style={{ color: '#b42318' }}>
              Could not load dashboard statistics: {statsError}
            </p>
          )}

          {/* ARTIST MANAGEMENT */}
          {activeSection === 'artists' && (
            <div className="admin-section">
              <section
                className="dashboard-panel"
                style={{ marginBottom: 24 }}
              >
                <div className="panel-heading">
                  <div>
                    <h2>Artist applications</h2>
                    <p>
                      Review people who want to collaborate with UniCraft.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="button button-plain"
                    onClick={refreshDashboard}
                    disabled={loading || statsLoading}
                  >
                    {loading || statsLoading ? 'Loading...' : 'Refresh'}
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

                {!loading &&
                  !error &&
                  applications.map((application) => (
                    <div
                      className="moderation-row"
                      key={application.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setSelectedApplication(application);
                        setActionError('');
                      }}
                    >
                      <div className="moderation-thumb">
                        <Users size={17} />
                      </div>

                      <div style={{ flex: 1 }}>
                        <b>{application.full_name}</b>

                        <small>
                          {application.specialty ||
                            'Specialty not provided'}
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

              {/* Approved artist / maker management */}
              <MakerManagement />
            </div>
          )}

          {/* PRODUCT MANAGEMENT */}
          {activeSection === 'products' && (
            <div className="admin-section">
              <ProductManagement />
              <CategoryManagement />
            </div>
          )}

          {/* CUSTOMER ORDERS */}
          {activeSection === 'orders' && (
            <div className="admin-section">
              <OrderManagement />
            </div>
          )}

          {/* EVENT MANAGEMENT */}
          {activeSection === 'events' && (
            <div className="admin-section">
              <section className="dashboard-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Event Management</h2>
                    <p>
                      Create and manage UniCraft events.
                    </p>
                  </div>
                </div>

                <p>
                  Event management functionality will be added here.
                </p>
              </section>
            </div>
          )}
        </div>

        {/* ARTIST APPLICATION DETAILS MODAL */}
        {selectedApplication && (
          <div
            className="modal-backdrop"
            onClick={() => {
              if (!actionLoading) {
                setSelectedApplication(null);
                setActionError('');
              }
            }}
          >
            <div
              className="modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="panel-heading">
                <div>
                  <div className="eyebrow">
                    ARTIST APPLICATION
                  </div>

                  <h2>{selectedApplication.full_name}</h2>
                </div>

                <button
                  type="button"
                  className="icon-button"
                  onClick={() => {
                    setSelectedApplication(null);
                    setActionError('');
                  }}
                  disabled={actionLoading}
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              <p>
                <b>Email:</b> {selectedApplication.email}
              </p>

              <p>
                <b>Phone:</b>{' '}
                {selectedApplication.phone || 'Not provided'}
              </p>

              <p>
                <b>Specialty:</b>{' '}
                {selectedApplication.specialty || 'Not provided'}
              </p>

              <p>
                <b>About the artist:</b>{' '}
                {selectedApplication.bio || 'Not provided'}
              </p>

              <p>
                <b>Portfolio:</b>{' '}
                {selectedApplication.portfolio_url ? (
                  <a
                    href={selectedApplication.portfolio_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View portfolio <ArrowUpRight size={14} />
                  </a>
                ) : (
                  'Not provided'
                )}
              </p>

              <p>
                <b>Status:</b> {selectedApplication.status}
              </p>

              <p>
                <b>Submitted:</b>{' '}
                {new Date(
                  selectedApplication.submitted_at
                ).toLocaleString()}
              </p>

              {actionError && (
                <p
                  role="alert"
                  style={{
                    color: '#b42318',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {actionError}
                </p>
              )}

              {selectedApplication.status === 'pending' ? (
                <div
                  style={{
                    display: 'flex',
                    gap: 12,
                    flexWrap: 'wrap',
                    marginTop: 20,
                  }}
                >
                  <button
                    type="button"
                    className="button button-dark"
                    onClick={() => handleReview('approve')}
                    disabled={actionLoading}
                  >
                    {actionLoading
                      ? 'Processing...'
                      : 'Approve application'}
                  </button>

                  <button
                    type="button"
                    className="button button-plain"
                    onClick={() => handleReview('reject')}
                    disabled={actionLoading}
                  >
                    {actionLoading ? 'Processing...' : 'Reject'}
                  </button>
                </div>
              ) : (
                <p>This application has already been reviewed.</p>
              )}

              <button
                type="button"
                className="button button-plain"
                style={{ marginTop: 12 }}
                onClick={() => setSelectedApplication(null)}
                disabled={actionLoading}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
