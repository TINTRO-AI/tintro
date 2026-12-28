import { makeAutoObservable } from 'mobx';

const FAVORITES_KEY = 'tintro-favorites';
const SESSION_KEY = 'tintro-demo-user';
const ACCOUNTS_KEY = 'tintro-demo-accounts';

export interface DemoUser {
  name: string;
  email: string;
  remember: boolean;
}

interface StoredDemoAccount {
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  reason?: 'duplicate' | 'not_found' | 'invalid_credentials';
}

async function hashDemoPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`tintro-demo:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback for non-secure contexts where SubtleCrypto is unavailable (demo-only).
  let acc = 0;
  for (let i = 0; i < password.length; i += 1) {
    acc = (acc * 31 + password.charCodeAt(i)) >>> 0;
  }
  return `demo-${acc.toString(16)}`;
}

export class WorkspaceStore {
  favorites: string[] = [];
  user: DemoUser | null = null;
  private accounts: StoredDemoAccount[] = [];

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
    this.loadState();
  }

  private loadState(): void {
    try {
      const favRaw = localStorage.getItem(FAVORITES_KEY);
      if (favRaw) {
        const parsed = JSON.parse(favRaw) as unknown;
        if (Array.isArray(parsed)) {
          this.favorites = parsed.filter((item): item is string => typeof item === 'string');
        }
      }

      const accountsRaw = localStorage.getItem(ACCOUNTS_KEY);
      if (accountsRaw) {
        const parsed = JSON.parse(accountsRaw) as unknown;
        if (Array.isArray(parsed)) {
          this.accounts = parsed.filter(
            (item): item is StoredDemoAccount =>
              Boolean(item) &&
              typeof (item as StoredDemoAccount).email === 'string' &&
              typeof (item as StoredDemoAccount).passwordHash === 'string',
          );
        }
      }

      const userRaw = localStorage.getItem(SESSION_KEY);
      if (userRaw) {
        const parsed = JSON.parse(userRaw) as Partial<DemoUser>;
        if (parsed && typeof parsed.email === 'string') {
          this.user = {
            name: typeof parsed.name === 'string' && parsed.name ? parsed.name : parsed.email.split('@')[0],
            email: parsed.email,
            remember: Boolean(parsed.remember),
          };
        }
      }
    } catch {
      // Ignore invalid localStorage data
    }
  }

  private persistAccounts(): void {
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(this.accounts));
    } catch {
      // Ignore quota errors
    }
  }

  private persistSession(): void {
    try {
      if (this.user) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(this.user));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }

  isFavorite(title: string): boolean {
    return this.favorites.includes(title);
  }

  toggleFavorite(title: string): void {
    if (this.favorites.includes(title)) {
      this.favorites = this.favorites.filter((item) => item !== title);
    } else {
      this.favorites = [...this.favorites, title];
    }
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(this.favorites));
    } catch {
      // Ignore quota errors
    }
  }

  async registerDemoAccount(
    name: string,
    email: string,
    password: string,
  ): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (this.accounts.some((acc) => acc.email === normalizedEmail)) {
      return {
        ok: false,
        reason: 'duplicate',
        error: 'An account with this email already exists. Please sign in instead.',
      };
    }

    const passwordHash = await hashDemoPassword(password);
    const account: StoredDemoAccount = {
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    this.accounts = [...this.accounts, account];
    this.persistAccounts();

    this.user = {
      name: trimmedName,
      email: normalizedEmail,
      remember: true,
    };
    this.persistSession();

    return { ok: true };
  }

  async authenticateDemo(
    email: string,
    password: string,
    remember: boolean,
  ): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const account = this.accounts.find((acc) => acc.email === normalizedEmail);

    if (!account) {
      return {
        ok: false,
        reason: 'not_found',
        error: 'No account found for this email. Create an account first to sign in.',
      };
    }

    const passwordHash = await hashDemoPassword(password);
    if (account.passwordHash !== passwordHash) {
      return {
        ok: false,
        reason: 'invalid_credentials',
        error: 'Incorrect password. Please try again.',
      };
    }

    this.user = {
      name: account.name,
      email: account.email,
      remember,
    };
    this.persistSession();

    return { ok: true };
  }

  signOut(): void {
    this.user = null;
    this.persistSession();
  }
}
