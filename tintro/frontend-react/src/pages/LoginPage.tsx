import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Palette,
  Star,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useStores } from '../stores/RootStore';
import styles from './LoginPage.module.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginPage = observer(function LoginPage() {
  const { workspaceStore } = useStores();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(
    searchParams.get('email') ?? workspaceStore.user?.email ?? '',
  );
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(workspaceStore.user?.remember ?? false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState<{
    text: string;
    tone: 'success' | 'error';
  } | null>(null);

  const signupHref = email.trim()
    ? `/signup?email=${encodeURIComponent(email.trim())}`
    : '/signup';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmailError('');
    setPasswordError('');
    setFormMessage(null);

    const trimmedEmail = email.trim();
    let valid = true;

    if (!trimmedEmail) {
      setEmailError('Please enter your email.');
      valid = false;
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      valid = false;
    }

    if (!password.trim()) {
      setPasswordError('Please enter your password.');
      valid = false;
    }

    if (!valid) return;

    setSubmitting(true);
    const result = await workspaceStore.authenticateDemo(
      trimmedEmail,
      password,
      remember,
    );
    setSubmitting(false);

    if (!result.ok) {
      setFormMessage({
        text: result.error ?? 'Could not sign in.',
        tone: 'error',
      });
      return;
    }

    setFormMessage({
      text: 'Signed in to local workspace! Opening dashboard…',
      tone: 'success',
    });

    window.setTimeout(() => {
      navigate('/home');
    }, 550);
  };

  return (
    <main className={styles.authContainer}>
      <section className={styles.visualPanel}>
        <Link to="/" className={styles.brand}>
          <BrandMark
            size={40}
            iconSize={20}
            borderRadius={12}
            gradient="linear-gradient(135deg, #6c8cff, #8f6bff)"
            pulse
          />
          <span>Tintro</span>
        </Link>

        <div className={styles.visualContent}>
          <span className={styles.eyebrow}>YOUR CREATIVE SPACE</span>
          <h1>
            Ideas deserve
            <span>to be seen.</span>
          </h1>
          <p>
            Discover inspiration, create something unique and share your
            creativity with the world.
          </p>

          <div className={styles.artwork} aria-hidden="true">
            <div className={`${styles.artCard} ${styles.artCardOne}`}>
              <span>CREATE</span>
              <h2>
                Think.
                <br />
                Design.
                <br />
                Inspire.
              </h2>
              <Star size={26} fill="#ffdb83" className={styles.starIcon} />
            </div>

            <div className={`${styles.artCard} ${styles.artCardTwo}`}>
              <Palette size={28} />
              <span>YOUR IDEAS</span>
            </div>

            <div className={`${styles.artCircle} ${styles.circleOne}`} />
            <div className={`${styles.artCircle} ${styles.circleTwo}`} />
          </div>
        </div>

        <div className={styles.visualFooter}>
          <p>Discover. Create. Inspire.</p>
          <span>© 2026 Tintro</span>
        </div>
      </section>

      <section className={styles.formPanel}>
        <div className={styles.mobileBrand}>
          <Link to="/">Tintro.</Link>
        </div>

        <div className={styles.loginWrapper}>
          <div className={styles.formHeading}>
            <span className={styles.welcomeTag}>WELCOME BACK</span>
            <h2>Sign in to Tintro</h2>
            <p>Pick up where your creativity left off.</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className={styles.inputGroup}>
              <label htmlFor="email">Email address</label>
              <div className={styles.inputField}>
                <Mail size={16} className={styles.fieldIcon} />
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError('');
                  }}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>
              {emailError && (
                <small className={styles.errorMessage}>{emailError}</small>
              )}
            </div>

            <div className={styles.inputGroup}>
              <div className={styles.passwordHeading}>
                <label htmlFor="password">Password</label>
                <button
                  type="button"
                  className={styles.textAction}
                  onClick={() =>
                    setFormMessage({
                      text: 'Password reset connects to your backend auth provider (e.g. Supabase/Firebase).',
                      tone: 'error',
                    })
                  }
                >
                  Forgot password?
                </button>
              </div>
              <div className={styles.inputField}>
                <Lock size={16} className={styles.fieldIcon} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className={styles.togglePassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {passwordError && (
                <small className={styles.errorMessage}>{passwordError}</small>
              )}
            </div>

            <div className={styles.formOptions}>
              <label className={styles.remember}>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
            </div>

            <button
              type="submit"
              className={styles.loginBtn}
              disabled={submitting}
            >
              <span>{submitting ? 'Signing in…' : 'Sign In'}</span>
              <ArrowRight size={17} />
            </button>

            {formMessage && (
              <p
                className={`${styles.formMessage} ${
                  formMessage.tone === 'success'
                    ? styles.formMessageSuccess
                    : styles.formMessageError
                }`}
                role="status"
                aria-live="polite"
              >
                {formMessage.text}
              </p>
            )}

            <div className={styles.divider}>
              <span>OR CONTINUE WITH</span>
            </div>

            <button
              type="button"
              className={styles.googleBtn}
              onClick={() =>
                setFormMessage({
                  text: 'Google OAuth is not configured yet — create an account below to sign in locally.',
                  tone: 'error',
                })
              }
            >
              Continue with Google
            </button>

            <div className={styles.signupLink}>
              Don&apos;t have an account?
              <Link to={signupHref} className={styles.textAction}>
                Create account
              </Link>
            </div>
          </form>
        </div>

        <div className={styles.formFooter}>
          By continuing, you agree to Tintro&apos;s{' '}
          <a href="#terms" onClick={(e) => e.preventDefault()}>
            Terms
          </a>{' '}
          and{' '}
          <a href="#privacy" onClick={(e) => e.preventDefault()}>
            Privacy Policy
          </a>
          .
        </div>
      </section>
    </main>
  );
});
