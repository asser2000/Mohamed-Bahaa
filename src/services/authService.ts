import { StaffRole } from '../types/clinic';

export interface AuthenticatedStaff {
  username: string;
  role: StaffRole;
  displayNameAr: string;
  displayNameEn: string;
}

// Keep the session token strictly in JavaScript memory (never in localStorage/sessionStorage).
let memoryToken: string | null = null;

export const authService = {
  getToken(): string | null {
    return memoryToken;
  },

  async login(
    username: string,
    password: string
  ): Promise<{ user: AuthenticatedStaff; token: string }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: AuthenticatedStaff;
      error?: string;
    };

    if (!res.ok || !data.token || !data.user) {
      throw new Error(data.error || 'تعذر تسجيل الدخول، يرجى المحاولة مرة أخرى.');
    }

    memoryToken = data.token;
    return { user: data.user, token: data.token };
  },

  async listStaffAccounts(): Promise<AuthenticatedStaff[]> {
    if (!memoryToken) {
      throw new Error('يرجى تسجيل الدخول أولاً.');
    }
    const res = await fetch('/api/auth/accounts', {
      headers: {
        Authorization: `Bearer ${memoryToken}`,
      },
    });
    const data = (await res.json().catch(() => ({}))) as {
      accounts?: AuthenticatedStaff[];
      error?: string;
    };
    if (!res.ok || !Array.isArray(data.accounts)) {
      throw new Error(data.error || 'تعذر تحميل قائمة الحسابات.');
    }
    return data.accounts;
  },

  async changeStaffPassword(targetUsername: string, newPassword: string): Promise<void> {
    if (!memoryToken) {
      throw new Error('انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى.');
    }
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memoryToken}`,
      },
      body: JSON.stringify({ targetUsername, newPassword }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'تعذر تحديث كلمة المرور.');
    }
  },

  async logout(): Promise<void> {
    const token = memoryToken;
    memoryToken = null;
    if (!token) return;
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch {
      // Ignore network errors on logout; in-memory session is already cleared.
    }
  },
};
