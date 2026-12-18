
import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Maker = {
  user_id: string;
  display_name: string;
  specialty: string | null;
  location: string | null;
  is_published: boolean;
};

export default function MakerManagement() {
  const [makers, setMakers] = useState<Maker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function fetchMakers() {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('artist_profiles')
        .select(
          'user_id, display_name, specialty, location, is_published'
        )
        .order('created_at', { ascending: false });

      if (error) throw error;

      setMakers((data || []) as Maker[]);
    } catch (err: unknown) {
      console.error('Could not load makers:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load maker profiles.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchMakers();
  }, []);

  async function togglePublished(maker: Maker) {
    const nextStatus = !maker.is_published;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? 'publish' : 'unpublish'
      } ${maker.display_name}?`
    );

    if (!confirmed) return;

    setUpdatingId(maker.user_id);
    setError('');

    try {
      const { error } = await supabase
        .from('artist_profiles')
        .update({
          is_published: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', maker.user_id);

      if (error) throw error;

      await fetchMakers();
    } catch (err: unknown) {
      console.error('Could not update maker:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not update maker publication status.'
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className="dashboard-panel" style={{ marginBottom: 24 }}>
      <div className="panel-heading">
        <div>
          <h2>Maker management</h2>
          <p>Control which makers appear in the public community.</p>
        </div>

        <button
          className="button button-plain"
          onClick={() => void fetchMakers()}
          disabled={loading || updatingId !== null}
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <p role="alert" style={{ color: '#b42318' }}>
          {error}
        </p>
      )}

      {loading ? (
        <p>Loading maker profiles...</p>
      ) : makers.length === 0 ? (
        <p>No maker profiles found.</p>
      ) : (
        makers.map((maker) => (
          <div className="moderation-row" key={maker.user_id}>
            <div className="moderation-thumb">
              <Users size={17} />
            </div>

            <div style={{ flex: 1 }}>
              <b>{maker.display_name || 'Unnamed maker'}</b>
              <small>
                {maker.specialty || 'Handmade crafts'}
                {' · '}
                {maker.location || 'Bangladesh'}
              </small>
            </div>

            <span className="pending-count">
              {maker.is_published ? 'Published' : 'Unpublished'}
            </span>

            <button
              className="button button-plain"
              onClick={() => void togglePublished(maker)}
              disabled={updatingId !== null}
            >
              {updatingId === maker.user_id
                ? 'Updating...'
                : maker.is_published
                  ? <><EyeOff size={15} /> Unpublish</>
                  : <><Eye size={15} /> Publish</>}
            </button>
          </div>
        ))
      )}
    </section>
  );
}
