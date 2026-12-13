import { BookOpen, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function AuthModal() {
  const {
    isAuthModalOpen,
    authModalMode,
    authPromptMessage,
    closeAuthModal,
    login,
    register,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(authModalMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(authModalMode);
    setError('');
  }, [authModalMode, isAuthModalOpen]);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(username.trim(), password);
      } else {
        await register({
          username: username.trim(),
          email: email.trim(),
          full_name: fullName.trim(),
          password,
        });
      }
      setUsername('');
      setEmail('');
      setFullName('');
      setPassword('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach backend server. Ensure Flask is running on port 5000.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (demoUser: string, demoPass: string) => {
    setError('');
    setSubmitting(true);
    try {
      await login(demoUser, demoPass);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reach backend server.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Sign in to Bookmark' : 'Create account'}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#E5DEC9] bg-[#FAF8F3] p-6 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E5DEC9] bg-white text-[#1A1816] transition hover:bg-[#1A1816] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1A1816] text-[#FAF8F3]">
            <BookOpen className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-serif text-xl font-bold text-[#1A1816]">
              {mode === 'login' ? 'Welcome Back' : 'Join Bookmark'}
            </h2>
            <p className="text-xs text-[#5C554E]">
              {mode === 'login'
                ? 'Sign in to sync your bag and track orders'
                : 'Create a reader account in seconds'}
            </p>
          </div>
        </div>

        {authPromptMessage && (
          <div className="mt-4 rounded-xl border border-[#B85028]/30 bg-[#B85028]/10 px-3.5 py-2.5 text-xs font-medium text-[#8C3B2B]">
            {authPromptMessage}
          </div>
        )}

        {/* Mode toggle */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-[#E5DEC9] bg-[#F2EDE2] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
              mode === 'login'
                ? 'bg-[#1A1816] text-[#FAF8F3]'
                : 'text-[#5C554E] hover:text-[#1A1816]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
              mode === 'register'
                ? 'bg-[#1A1816] text-[#FAF8F3]'
                : 'text-[#5C554E] hover:text-[#1A1816]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#5C554E]">
              {mode === 'login' ? 'Username or Email' : 'Username'}
            </label>
            <div className="relative mt-1">
              <UserIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8D847B]" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={mode === 'login' ? 'reader or reader@example.com' : 'janedoe'}
                className="w-full rounded-xl border border-[#E5DEC9] bg-white py-2 pr-3 pl-9 text-sm text-[#1A1816] focus:border-[#B85028] focus:outline-none"
              />
            </div>
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#5C554E]">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jane Doe"
                  className="mt-1 w-full rounded-xl border border-[#E5DEC9] bg-white px-3.5 py-2 text-sm text-[#1A1816] focus:border-[#B85028] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C554E]">
                  Email Address
                </label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8D847B]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className="w-full rounded-xl border border-[#E5DEC9] bg-white py-2 pr-3 pl-9 text-sm text-[#1A1816] focus:border-[#B85028] focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#5C554E]">
              Password
            </label>
            <div className="relative mt-1">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8D847B]" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[#E5DEC9] bg-white py-2 pr-3 pl-9 text-sm text-[#1A1816] focus:border-[#B85028] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-[#B85028]/10 px-3 py-2 text-xs font-medium text-[#B85028]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl bg-[#B85028] py-2.5 text-sm font-semibold text-white transition hover:bg-[#9C411E] disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="mt-5 border-t border-[#E5DEC9] pt-4">
            <p className="text-[11px] font-semibold tracking-wider text-[#7B736A] uppercase">
              Quick Demo Accounts
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('reader', 'Reader@123')}
                className="cursor-pointer rounded-lg border border-[#E5DEC9] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1816] transition hover:border-[#1A1816]"
              >
                Reader Demo
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('admin', 'Admin@123')}
                className="cursor-pointer rounded-lg border border-[#E5DEC9] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1816] transition hover:border-[#1A1816]"
              >
                Admin Demo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
