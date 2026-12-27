import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Coffee, KeyRound, Mail, Phone } from 'lucide-react';
import { api } from '../lib/api';
import { useAuthStore } from '../store/useAuthStore';
import type { User } from '../types';

export const AuthPage: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'register' | 'otp' | 'forgot'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();

  const handleRedirect = (user: User) => {
    if (user.role === 'ADMIN') navigate('/admin');
    else if (user.role === 'DELIVERY') navigate('/delivery');
    else navigate('/profile');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setSession(res.token, res.user);
        handleRedirect(res.user);
      } else if (mode === 'register') {
        const res = await api<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim(),
            ...(phone.trim() ? { phone: phone.trim() } : {}),
            password,
          }),
        });
        setSession(res.token, res.user);
        handleRedirect(res.user);
      } else if (mode === 'otp') {
        if (!otpSent) {
          const res = await api<{ message: string }>('/api/auth/otp/send', {
            method: 'POST',
            body: JSON.stringify({ phone }),
          });
          setOtpSent(true);
          setInfo(res.message);
        } else {
          const res = await api<{ token: string; user: User }>('/api/auth/otp/verify', {
            method: 'POST',
            body: JSON.stringify({ phone, code: otpCode }),
          });
          setSession(res.token, res.user);
          handleRedirect(res.user);
        }
      } else if (mode === 'forgot') {
        const res = await api<{ message: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setInfo(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-radial-espresso px-4 pb-20 pt-28">
      <div className="w-full max-w-md rounded-3xl border border-caramel/25 bg-espresso/95 p-8 shadow-2xl backdrop-blur">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-caramel/40 bg-espresso text-caramel">
            <Coffee className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-serif text-4xl text-warmwhite">
            {mode === 'login'
              ? 'Welcome Back'
              : mode === 'register'
                ? 'Join Food Plaza'
                : mode === 'otp'
                  ? 'Phone OTP Login'
                  : 'Reset Password'}
          </h1>
          <p className="mt-1 text-xs text-mutedgrey">
            Manage saved addresses, favourites, and live order tracking.
          </p>
        </div>

        {/* Switcher */}
        <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-full border border-cream/10 bg-coffee p-1 text-xs">
          {(['login', 'register', 'otp'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setMode(t);
                setError(null);
                setInfo(null);
              }}
              className={`rounded-full py-2 font-medium capitalize transition ${
                mode === t ? 'bg-caramel text-coffee' : 'text-cream/75 hover:text-cream'
              }`}
            >
              {t === 'otp' ? 'OTP' : t}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label className="text-xs text-mutedgrey">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ananya Sharma"
                className="input-field mt-1"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
            <div>
              <label className="flex items-center gap-1.5 text-xs text-mutedgrey">
                <Mail className="h-3.5 w-3.5 text-caramel" /> Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field mt-1"
              />
            </div>
          )}

          {(mode === 'register' || mode === 'otp') && (
            <div>
              <label className="flex items-center gap-1.5 text-xs text-mutedgrey">
                <Phone className="h-3.5 w-3.5 text-caramel" /> Mobile Number
              </label>
              <input
                required={mode === 'otp'}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 33333"
                className="input-field mt-1"
              />
            </div>
          )}

          {mode === 'otp' && otpSent && (
            <div>
              <label className="text-xs text-mutedgrey">6-Digit OTP</label>
              <input
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="input-field mt-1 tracking-[0.3em]"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <div>
              <label className="flex items-center gap-1.5 text-xs text-mutedgrey">
                <KeyRound className="h-3.5 w-3.5 text-caramel" /> Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field mt-1"
              />
            </div>
          )}

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}
          {info && (
            <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              {info}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : mode === 'otp'
                    ? otpSent
                      ? 'Verify & Sign In'
                      : 'Send OTP'
                    : 'Send Reset Link'}
          </button>

          {mode === 'login' && (
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className="w-full text-center text-xs text-mutedgrey hover:text-caramel"
            >
              Forgot your password?
            </button>
          )}
        </form>

        {/* Helpful demo credentials */}
        <div className="mt-6 rounded-2xl border border-cream/10 bg-coffee/70 p-4 text-[11px] text-mutedgrey">
          <p className="font-semibold text-caramel">Demo Accounts (Local Preview)</p>
          <p className="mt-1">Customer: customer@plazacafe.in / Customer@Plaza2026</p>
          <p>Admin: admin@plazacafe.in / Admin@Plaza2026</p>
          <p>Delivery: delivery@plazacafe.in / Delivery@Plaza2026</p>
        </div>
      </div>
    </div>
  );
};
