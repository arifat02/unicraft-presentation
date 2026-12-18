
import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { ArrowRight, Flower2 } from 'lucide-react';

type PasswordRecoveryModalProps = {
  onComplete: () => void;
};

export default function PasswordRecoveryModal({
  onComplete,
}: PasswordRecoveryModalProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const handlePasswordUpdate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    if (password.length < 8) {
      setErrorMessage('Your password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Your passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      setSuccess(true);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to update your password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="auth-modal modal-card">
        <div className="brand auth-brand">
          <span className="brand-mark">
            <Flower2 size={23} />
          </span>
          <span className="brand-name">
            uni<span>craft</span>
            <small>HANDMADE MARKETPLACE</small>
          </span>
        </div>

        {success ? (
          <>
            <h2>Password updated!</h2>
            <p>Your UniCraft password has been changed successfully.</p>
            <button
              className="button button-dark auth-continue"
              onClick={onComplete}
            >
              Continue to sign in <ArrowRight size={16} />
            </button>
          </>
        ) : (
          <>
            <h2>Set a new password.</h2>
            <p>Choose a new password for your UniCraft account.</p>

            <form className="checkout-form" onSubmit={handlePasswordUpdate}>
              <label>
                New password
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />
              </label>

              <label>
                Confirm new password
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Enter your password again"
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
                {loading ? 'Updating password...' : 'Update password'}
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
