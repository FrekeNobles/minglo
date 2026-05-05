import { useState,type FormEvent } from 'react'
import { ShieldCheck, Eye, EyeOff, Lock, User, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {type  AuthUser } from '../types'
import clsx from 'clsx'

interface Props {
  onLogin: (user: AuthUser) => void
}

type Tab = 'login' | 'register'

export default function AuthPage({ onLogin }: Props) {
  const [tab, setTab] = useState<Tab>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  const { login, register, isLoading, error, clearError } = useAuth()

  const switchTab = (t: Tab) => {
    setTab(t)
    setValidationError(null)
    clearError()
    setUsername('')
    setPassword('')
    setConfirmPassword('')
  }

  const validate = (): boolean => {
    if (!username.trim()) {
      setValidationError('Username is required')
      return false
    }
    if (username.length < 3) {
      setValidationError('Username must be at least 3 characters')
      return false
    }
    const usernameRegex = /^[a-zA-Z0-9_-]+$/
    if (!usernameRegex.test(username)) {
      setValidationError('Username may only contain letters, digits, _ and -')
      return false
    }
    if (!password) {
      setValidationError('Password is required')
      return false
    }
    if (password.length < 6) {
      setValidationError('Password must be at least 6 characters')
      return false
    }
    if (tab === 'register' && password !== confirmPassword) {
      setValidationError('Passwords do not match')
      return false
    }
    return true
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setValidationError(null)
    if (!validate()) return

    try {
      if (tab === 'login') {
        await login(username, password)
      } else {
        await register(username, password)
      }
      // Auth context sets authUser — App.tsx watches for it
      // We call onLogin to trigger the view switch
      onLogin({
        id: '',        // filled by context
        username,
        token: '',
        publicKey: '',
      })
      
    } catch {
      // Error is handled in context — displayed below
    }
  }

  const displayError = validationError || error

  return (
    <div className="flex h-full bg-bg-primary">

      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-between w-105 
                      bg-bg-secondary border-r border-border p-10 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-accent/20 border border-accent/30 
                          flex items-center justify-center">
            <ShieldCheck size={18} className="text-accent" />
          </div>
          <span className="text-xl font-bold text-text-primary tracking-tight">
            Minglo
          </span>
        </div>

        <div>
          <h1 className="text-4xl font-bold text-text-primary leading-tight mb-4">
            Private by<br />
            <span className="text-accent">design.</span>
          </h1>
          <p className="text-text-secondary text-sm leading-relaxed mb-8">
            Every message is end-to-end encrypted using AES-GCM and RSA-OAEP.
            Your private key never leaves your device.
          </p>

          {/* Feature list */}
          {[
            { icon: '🔐', label: 'End-to-end encrypted messages' },
            { icon: '🗝️', label: 'Private keys stored on your device only' },
            { icon: '🚫', label: 'Server never sees your plaintext' },
            { icon: '⚡', label: 'Real-time encrypted messaging' },
          ].map(f => (
            <div key={f.label} className="flex items-center gap-3 mb-3">
              <span className="text-base">{f.icon}</span>
              <span className="text-sm text-text-secondary">{f.label}</span>
            </div>
          ))}
        </div>

        <p className="text-xs font-mono text-text-muted">
          🔒 Secured with Web Crypto API
        </p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">

          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <ShieldCheck size={20} className="text-accent" />
            <span className="text-lg font-bold text-text-primary">Minglo</span>
          </div>

          <h2 className="text-2xl font-bold text-text-primary mb-1">
            {tab === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p className="text-sm text-text-muted mb-7">
            {tab === 'login'
              ? 'Sign in to your encrypted inbox'
              : 'Your keys will be generated on this device'}
          </p>

          {/* Tabs */}
          <div className="flex bg-bg-secondary border border-border 
                          rounded-xl p-1 mb-6">
            {(['login', 'register'] as Tab[]).map(t => (
              <button
                key={t}
                onClick={() => switchTab(t)}
                className={clsx(
                  'flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-150',
                  tab === t
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-text-muted hover:text-text-primary'
                )}
              >
                {t === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Username */}
            <div>
              <label className="block text-xs font-mono text-text-muted 
                                uppercase tracking-widest mb-1.5">
                Username
              </label>
              <div className="relative">
                <User
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  className="w-full bg-bg-input border border-border rounded-xl 
                             pl-9 pr-4 py-2.5 text-sm text-text-primary 
                             placeholder:text-text-muted outline-none 
                             focus:border-accent/60 transition-colors font-sans"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-mono text-text-muted 
                                uppercase tracking-widest mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  className="w-full bg-bg-input border border-border rounded-xl 
                             pl-9 pr-10 py-2.5 text-sm text-text-primary 
                             placeholder:text-text-muted outline-none 
                             focus:border-accent/60 transition-colors font-sans"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 
                             text-text-muted hover:text-text-primary transition-colors"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Confirm password — register only */}
            {tab === 'register' && (
              <div>
                <label className="block text-xs font-mono text-text-muted 
                                  uppercase tracking-widest mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    className="w-full bg-bg-input border border-border rounded-xl 
                               pl-9 pr-4 py-2.5 text-sm text-text-primary 
                               placeholder:text-text-muted outline-none 
                               focus:border-accent/60 transition-colors font-sans"
                  />
                </div>
              </div>
            )}

            {/* Error message */}
            {displayError && (
              <div className="flex items-start gap-2 px-3 py-2.5 bg-red-500/10 
                              border border-red-500/20 rounded-xl">
                <span className="text-red-400 text-xs mt-0.5">⚠</span>
                <p className="text-xs text-red-400">
                  {typeof displayError === 'string'
                    ? displayError
                    : 'Something went wrong. Please try again.'}
                </p>
              </div>
            )}

            {/* Key generation notice — register only */}
            {tab === 'register' && (
              <div className="flex items-start gap-2 px-3 py-2.5 bg-accent/10 
                              border border-accent/20 rounded-xl">
                <ShieldCheck size={13} className="text-accent mt-0.5 shrink-0" />
                <p className="text-xs text-text-secondary leading-relaxed">
                  A unique RSA key pair will be generated in your browser.
                  Your private key never leaves this device.
                </p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className={clsx(
                'w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-150',
                'flex items-center justify-center gap-2',
                isLoading
                  ? 'bg-accent/50 text-white/70 cursor-not-allowed'
                  : 'bg-accent hover:bg-accent-hover text-white shadow-lg shadow-accent/20'
              )}
            >
              {isLoading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  {tab === 'register' ? 'Generating keys...' : 'Signing in...'}
                </>
              ) : (
                tab === 'login' ? 'Sign In' : 'Create Account'
              )}
            </button>
          </form>

          <p className="text-center text-xs font-mono text-text-muted mt-6">
            🔒 Secured with AES-GCM + RSA-OAEP encryption
          </p>
        </div>
      </div>
    </div>
  )
}