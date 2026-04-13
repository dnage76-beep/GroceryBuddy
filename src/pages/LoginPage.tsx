import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ShoppingBasket, Mail, Lock, User, ArrowRight, Sparkles } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';

type View = 'welcome' | 'signin' | 'signup';

export function LoginPage() {
  const navigate = useNavigate();
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);

  const [view, setView] = useState<View>('welcome');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSignIn = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    signIn(email.trim());
    navigate('/');
  };

  const handleSignUp = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !name.trim()) return;
    signUp(name.trim(), email.trim());
    navigate('/');
  };

  const handleGuest = () => {
    continueAsGuest();
    navigate('/');
  };

  return (
    <div className="min-h-dvh relative overflow-hidden">
      {/* Decorative background blobs */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -left-32 h-[420px] w-[420px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(151,163,94,0.35) 0%, rgba(151,163,94,0) 70%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -right-32 h-[460px] w-[460px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(219,160,64,0.28) 0%, rgba(219,160,64,0) 70%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[520px] w-[520px] rounded-full opacity-40 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(196,134,46,0.12) 0%, rgba(196,134,46,0) 70%)',
        }}
      />

      <div className="relative min-h-dvh flex flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          {/* Brand */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="paper-bg sketch-border sketch-shadow h-16 w-16 flex items-center justify-center mb-4">
              <ShoppingBasket className="text-primary-600" size={32} strokeWidth={2.2} />
            </div>
            <h1 className="text-4xl sm:text-5xl text-[#3d3527] font-[family-name:var(--font-heading)] leading-tight">
              GroceryBuddy
            </h1>
            <p className="text-[#8a7e6b] mt-2 text-sm sm:text-base max-w-xs">
              Smart lists, real prices, and the shortest trip to a full fridge.
            </p>
          </div>

          {/* Card */}
          <div className="paper-bg sketch-border sketch-shadow p-6 sm:p-8">
            {view === 'welcome' && <WelcomeView onSelect={setView} onGuest={handleGuest} />}

            {view === 'signin' && (
              <SignInView
                email={email}
                password={password}
                setEmail={setEmail}
                setPassword={setPassword}
                onSubmit={handleSignIn}
                onBack={() => setView('welcome')}
                onSwitch={() => setView('signup')}
              />
            )}

            {view === 'signup' && (
              <SignUpView
                name={name}
                email={email}
                password={password}
                setName={setName}
                setEmail={setEmail}
                setPassword={setPassword}
                onSubmit={handleSignUp}
                onBack={() => setView('welcome')}
                onSwitch={() => setView('signin')}
              />
            )}
          </div>

          <p className="text-center text-xs text-[#a89878] mt-6">
            By continuing you agree to our friendly terms. No spam, ever.
          </p>
        </div>
      </div>
    </div>
  );
}

function WelcomeView({
  onSelect,
  onGuest,
}: {
  onSelect: (v: View) => void;
  onGuest: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="mb-2">
        <h2 className="text-2xl text-[#3d3527] font-[family-name:var(--font-heading)]">
          Welcome
        </h2>
        <p className="text-sm text-[#8a7e6b] mt-1">Let's get you shopping smarter.</p>
      </div>

      <button
        onClick={() => onSelect('signin')}
        className="group w-full flex items-center justify-between gap-3 px-5 py-4
                   bg-primary-600 text-white sketch-border-alt sketch-shadow
                   hover:bg-primary-700 active:translate-y-0.5 active:shadow-none
                   transition-all duration-150 cursor-pointer"
      >
        <span className="flex items-center gap-3">
          <Mail size={18} />
          <span className="font-medium">Log in</span>
        </span>
        <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
      </button>

      <button
        onClick={() => onSelect('signup')}
        className="group w-full flex items-center justify-between gap-3 px-5 py-4
                   paper-bg text-[#3d3527] sketch-border-alt sketch-shadow
                   hover:sketch-shadow-hover hover:bg-surface-tertiary
                   active:translate-y-0.5 active:shadow-none
                   transition-all duration-150 cursor-pointer"
      >
        <span className="flex items-center gap-3">
          <Sparkles size={18} className="text-accent-500" />
          <span className="font-medium">Sign up</span>
        </span>
        <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
      </button>

      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-[#d4cfc5]" />
        <span className="text-xs text-[#a89878] uppercase tracking-wider">or</span>
        <div className="flex-1 h-px bg-[#d4cfc5]" />
      </div>

      <button
        onClick={onGuest}
        className="w-full text-center px-5 py-3 text-[#5a4e3c] hover:text-[#3d3527]
                   hover:bg-surface-tertiary sketch-border-sm
                   transition-colors cursor-pointer font-medium"
      >
        Continue as guest
      </button>
    </div>
  );
}

function SignInView({
  email,
  password,
  setEmail,
  setPassword,
  onSubmit,
  onBack,
  onSwitch,
}: {
  email: string;
  password: string;
  setEmail: (v: string) => void;
  setPassword: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  onBack: () => void;
  onSwitch: () => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="text-xs text-[#a89878] hover:text-[#5a4e3c] mb-2 cursor-pointer"
        >
          ← Back
        </button>
        <h2 className="text-2xl text-[#3d3527] font-[family-name:var(--font-heading)]">
          Log in
        </h2>
        <p className="text-sm text-[#8a7e6b] mt-1">Welcome back.</p>
      </div>

      <Field icon={<Mail size={16} />} label="Email">
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full bg-transparent outline-none text-[#3d3527] placeholder:text-[#c4b99a]"
        />
      </Field>

      <Field icon={<Lock size={16} />} label="Password">
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full bg-transparent outline-none text-[#3d3527] placeholder:text-[#c4b99a]"
        />
      </Field>

      <button
        type="submit"
        className="w-full flex items-center justify-center gap-2 px-5 py-3
                   bg-primary-600 text-white font-medium sketch-border-alt sketch-shadow
                   hover:bg-primary-700 active:translate-y-0.5 active:shadow-none
                   transition-all duration-150 cursor-pointer"
      >
        Log in
        <ArrowRight size={16} />
      </button>

      <p className="text-center text-sm text-[#8a7e6b]">
        No account yet?{' '}
        <button
          type="button"
          onClick={onSwitch}
          className="text-primary-600 font-medium hover:underline cursor-pointer"
        >
          Sign up
        </button>
      </p>
    </form>
  );
}

function SignUpView({
  name,
  email,
  password,
  setName,
  setEmail,
  setPassword,
  onSubmit,
  onBack,
  onSwitch,
}: {
  name: string;
  email: string;
  password: string;
  setName: (v: string) => void;
  setEmail: (v: string) => void;
  setPassword: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  onBack: () => void;
  onSwitch: () => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="text-xs text-[#a89878] hover:text-[#5a4e3c] mb-2 cursor-pointer"
        >
          ← Back
        </button>
        <h2 className="text-2xl text-[#3d3527] font-[family-name:var(--font-heading)]">
          Sign up
        </h2>
        <p className="text-sm text-[#8a7e6b] mt-1">Start saving on every trip.</p>
      </div>

      <Field icon={<User size={16} />} label="Name">
        <input
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="w-full bg-transparent outline-none text-[#3d3527] placeholder:text-[#c4b99a]"
        />
      </Field>

      <Field icon={<Mail size={16} />} label="Email">
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full bg-transparent outline-none text-[#3d3527] placeholder:text-[#c4b99a]"
        />
      </Field>

      <Field icon={<Lock size={16} />} label="Password">
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Create a password"
          className="w-full bg-transparent outline-none text-[#3d3527] placeholder:text-[#c4b99a]"
        />
      </Field>

      <button
        type="submit"
        className="w-full flex items-center justify-center gap-2 px-5 py-3
                   bg-primary-600 text-white font-medium sketch-border-alt sketch-shadow
                   hover:bg-primary-700 active:translate-y-0.5 active:shadow-none
                   transition-all duration-150 cursor-pointer"
      >
        Create account
        <ArrowRight size={16} />
      </button>

      <p className="text-center text-sm text-[#8a7e6b]">
        Already have one?{' '}
        <button
          type="button"
          onClick={onSwitch}
          className="text-primary-600 font-medium hover:underline cursor-pointer"
        >
          Log in
        </button>
      </p>
    </form>
  );
}

function Field({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-[#8a7e6b] mb-1.5 uppercase tracking-wide">
        {label}
      </span>
      <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-surface sketch-border-sm focus-within:border-primary-500 transition-colors">
        <span className="text-[#a89878] shrink-0">{icon}</span>
        {children}
      </div>
    </label>
  );
}
