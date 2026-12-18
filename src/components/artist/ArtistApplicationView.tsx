
import { useState, type FormEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ArtistApplicationViewProps {
  userId: string;
}

interface ApplicationForm {
  full_name: string;
  email: string;
  phone: string;
  specialty: string;
  bio: string;
  portfolio_url: string;
}

function ArtistApplicationView({ userId }: ArtistApplicationViewProps) {
  const [form, setForm] = useState<ApplicationForm>({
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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!userId) {
      setMessage('Please sign in before submitting an application.');
      return;
    }

    setLoading(true);
    setMessage('');
    setSuccess(false);

    const application = {
      user_id: userId,
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      specialty: form.specialty.trim(),
      bio: form.bio.trim(),
      portfolio_url: form.portfolio_url.trim() || null,
      status: 'pending',
    };

    try {
      const { error } = await supabase
        .from('artist_applications')
        .insert(application);

      if (error) {
        if (error.code === '23505') {
          throw new Error(
            'You already have a pending application. Please wait for our team to review it.'
          );
        }

        throw error;
      }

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
    } catch (error: unknown) {
      console.error('Artist application submission failed:', error);

      const supabaseError = error as {
        message?: string;
        details?: string;
        hint?: string;
        code?: string;
      };

      const errorMessage = [
        supabaseError.message,
        supabaseError.details,
        supabaseError.hint,
        supabaseError.code
          ? `Error code: ${supabaseError.code}`
          : '',
      ]
        .filter(Boolean)
        .join(' | ');

      setMessage(
        errorMessage ||
          'Unknown error. Please check the browser console.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container page-container">
      <div className="page-intro">
        <div className="eyebrow">JOIN THE UNICRAFT COMMUNITY</div>

        <h1>
          Your creativity deserves
          <br />
          <em>a bigger audience.</em>
        </h1>

        <p>
          Are you an artist or handmade creator? Apply to collaborate
          with UniCraft and let more people discover your work.
        </p>
      </div>

      <div
        className="dashboard-panel"
        style={{ maxWidth: '720px', margin: '0 auto' }}
      >
        <div className="panel-heading">
          <div>
            <h2>Artist collaboration application</h2>
            <p>Tell us a little about yourself and your creations.</p>
          </div>
        </div>

        {success ? (
          <div className="order-success">
            <span>
              <Check size={28} />
            </span>

            <h2>Thank you for applying!</h2>
            <p>{message}</p>

            <p>
              Our UniCraft team will review your application.
              If approved, we will contact you about the next steps.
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
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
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
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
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
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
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
                onChange={(e) =>
                  setForm({ ...form, specialty: e.target.value })
                }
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
                onChange={(e) =>
                  setForm({ ...form, bio: e.target.value })
                }
                placeholder="Describe your creative journey and handmade products..."
              />
            </label>

            <label>
              Portfolio or social media link
              <input
                type="url"
                maxLength={500}
                value={form.portfolio_url}
                onChange={(e) =>
                  setForm({ ...form, portfolio_url: e.target.value })
                }
                placeholder="https://instagram.com/yourstudio"
              />
            </label>

            {message && (
              <p
                role="alert"
                style={{
                  color: '#b54747',
                  overflowWrap: 'anywhere',
                }}
              >
                {message}
              </p>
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
              Submitting an application does not automatically create
              an artist account. Our team will review your application
              before approving collaboration.
            </small>
          </form>
        )}
      </div>
    </div>
  );
}

export default ArtistApplicationView;
