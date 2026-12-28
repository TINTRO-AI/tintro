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
  User,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useStores } from '../stores/RootStore';
import styles from './LoginPage.module.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SignupPage = observer(function SignupPage() {
  const { workspaceStore } = useStores();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [termsError, setTermsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState<{
    text: string;
    tone: 'success' | 'error';
  } | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNameError('');
    setEmailError('');
    setPasswordError('');
    setConfirmError('');
    setTermsError('');
    setFormMessage(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    let valid = true;

    if (!trimmedName) {
      setNameError('Please enter your full name.');
      valid = false;
    }

    if (!trimmedEmail) {
      setEmailError('Please enter your email.');
      valid = false;
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      valid = false;
    }

    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      valid = false;
    }

    if (confirmPassword !== password) {
      setConfirmError('Passwords do not match.');
      valid = false;
    }

    if (!acceptTerms) {
      setTermsError('Please agree to the Terms and Privacy Policy.');
      valid = false;
    }

    if (!valid) return;

    setSubmitting(true);
    const result = await workspaceStore.registerDemoAccount(
      trimmedName,
      trimmedEmail,
      password,
    );
    setSubmitting(false);

    if (!result.ok) {
      setFormMessage({
        text: result.error ?? 'Could not create account.',
        tone: 'error',
      });
      return;
    }

    setFormMessage({
      text: 'Account created in your local workspace! Redirecting to dashboard…',
      tone: 'success',
    });

    window.setTimeout(() => {
      navigate('/home');
    }, 600);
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
          <span className={styles.eyebrow}>START CREATING</span>
          <h1>
            Build your next
            <span>big idea.</span>
          </h1>
          <p>
            Create a free local workspace account to save favorites, customize
            templates, and design inside Tintro Studio.
          </p>

          <div className={styles.artwork} aria-hidden="true">
            <div className={`${styles.artCard} ${styles.artCardOne}`}>
              <span>JOIN TINTRO</span>
              <h2>
                Plan.
                <br />
                Design.
                <br />
                Share.
              </h2>
              <Star size={26} fill="#ffdb83" className={styles.starIcon} />
            </div>

            <div className={`${styles.artCard} ${styles.artCardTwo}`}>
              <Palette size={28} />
              <span>FREE STUDIO</span>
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
            <span className={styles.welcomeTag}>GET STARTED FREE</span>
            <h2>Create your account</h2>
            <p>Demo accounts are stored locally in your browser.</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className={styles.inputGroup}>
              <label htmlFor="signup-name">Full name</label>
              <div className={styles.inputField}>
                <User size={16} className={styles.fieldIcon} />
                <input
                  type="text"
                  id="signup-name"
                  name="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setNameError('');
                  }}
                  placeholder="Enter your name"
                  autoComplete="name"
                  required
                />
              </div>
              {nameError && (
                <small className={styles.errorMessage}>{nameError}</small>
              )}
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="signup-email">Email address</label>
              <div className={styles.inputField}>
                <Mail size={16} className={styles.fieldIcon} />
                <input
                  type="email"
                  id="signup-email"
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
              <label htmlFor="signup-password">Password</label>
              <div className={styles.inputField}>
                <Lock size={16} className={styles.fieldIcon} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="signup-password"
                  name="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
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

            <div className={styles.inputGroup}>
              <label htmlFor="signup-confirm">Confirm password</label>
              <div className={styles.inputField}>
                <Lock size={16} className={styles.fieldIcon} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="signup-confirm"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setConfirmError('');
                  }}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  required
                />
              </div>
              {confirmError && (
                <small className={styles.errorMessage}>{confirmError}</small>
              )}
            </div>

            <div className={styles.formOptions}>
              <label className={styles.remember}>
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => {
                    setAcceptTerms(e.target.checked);
                    setTermsError('');
                  }}
                />
                <span>I agree to Tintro&apos;s Terms and Privacy Policy</span>
              </label>
            </div>
            {termsError && (
              <small className={styles.errorMessage} style={{ marginTop: '-14px', marginBottom: '16px' }}>
                {termsError}
              </small>
            )}

            <button
              type="submit"
              className={styles.loginBtn}
              disabled={submitting}
            >
              <span>{submitting ? 'Creating account…' : 'Create Account'}</span>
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

            <div className={styles.signupLink}>
              Already have an account?
              <Link
                to={email.trim() ? `/login?email=${encodeURIComponent(email.trim())}` : '/login'}
                className={styles.textAction}
              >
                Sign in
              </Link>
            </div>
          </form>
        </div>

        <div className={styles.formFooter}>
          Local demo auth uses SHA-256 hashing in browser storage. Connect
          Supabase or Firebase Auth before production launch.
        </div>
      </section>
    </main>
  );
});
