'use client';

import React, { useState, useRef, Suspense } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { authApi } from '../../lib/api';
import {
  User as UserIcon,
  Mail,
  Phone,
  Lock,
  Loader2,
  AlertCircle,
  Camera,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import GoogleAuthButton from '../../components/GoogleAuthButton';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
];

function RegisterContent() {
  const { register } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Image size must be less than 5MB');
      return;
    }

    setIsUploadingAvatar(true);
    setErrorMessage('');
    try {
      const uploadedUrl = await authApi.uploadImage(file);
      setAvatarUrl(uploadedUrl);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload photo to cloud storage');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');

    if (mobile.length !== 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      setIsLoading(false);
      return;
    }

    try {
      await register(name, email || undefined, password, mobile, avatarUrl || undefined);
      const redirectParam = searchParams.get('redirect') || '/my-orders';
      router.push(redirectParam);
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed. Please check inputs.');
    } finally {
      setIsLoading(false);
    }
  };

  const loginHref = `/login${
    searchParams.get('redirect')
      ? `?redirect=${encodeURIComponent(searchParams.get('redirect')!)}`
      : ''
  }`;

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center px-4 py-6 bg-[#FAF7F2]">
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-[#E8DFC8] shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Emerald Brand Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <a href="/" className="inline-flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shadow-sm">
                <img
                  src="/logo-icon.png"
                  alt="Hotel Kada"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-xl font-black tracking-tight text-white">Hotel Kada</span>
            </a>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight font-display">
              One account for every hotel &amp; cafe.
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-2.5 leading-relaxed">
              Order ahead for pickup, book tables, and track live kitchen tokens across Tamil Nadu.
            </p>
          </div>

          <div className="hidden md:flex flex-col gap-3 mt-8 pt-6 border-t border-white/15 text-xs text-emerald-50">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Direct hotel prices with 0% app fees</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Live prep timer &amp; instant token updates</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>One-tap access to past orders &amp; rewards</span>
            </div>
          </div>
        </div>

        {/* Right Compact Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight font-display">
              Create Account
            </h2>
            <p className="text-xs text-stone-500">
              Have an account?{' '}
              <a href={loginHref} className="font-bold text-emerald-700 hover:underline">
                Sign in
              </a>
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Fastest 1-Tap Google Option */}
          <GoogleAuthButton
            redirectParam={searchParams.get('redirect') || '/my-orders'}
            onError={(msg) => setErrorMessage(msg)}
            label="Continue with Google"
          />

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E8DFC8]" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase tracking-wider font-extrabold text-stone-400">
              <span className="bg-white px-2.5">Or sign up with mobile</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Compact 2-Column Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Karthik Raja"
                    className="w-full text-xs pl-9 pr-3 py-2.5 border border-[#E8DFC8] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-600 bg-white text-stone-900 placeholder:text-stone-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Mobile (10 Digits) *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    maxLength={10}
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="w-full text-xs pl-9 pr-3 py-2.5 border border-[#E8DFC8] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-600 bg-white text-stone-900 placeholder:text-stone-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center justify-between">
                  <span>Email</span>
                  <span className="text-[10px] text-stone-400 font-normal">Optional</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full text-xs pl-9 pr-3 py-2.5 border border-[#E8DFC8] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-600 bg-white text-stone-900 placeholder:text-stone-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Password (min 6) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-xs pl-9 pr-3 py-2.5 border border-[#E8DFC8] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-600 bg-white text-stone-900 placeholder:text-stone-400"
                  />
                </div>
              </div>
            </div>

            {/* Compact Single-Row Profile Photo Picker */}
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-emerald-600 bg-white flex items-center justify-center shrink-0 cursor-pointer"
                  title="Upload profile photo"
                >
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : isUploadingAvatar ? (
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                  ) : (
                    <Camera className="w-4 h-4 text-emerald-700" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] font-bold text-emerald-800 hover:underline truncate cursor-pointer"
                >
                  {isUploadingAvatar ? 'Uploading...' : 'Add photo (optional)'}
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {PRESET_AVATARS.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAvatarUrl(url)}
                    className={`w-6 h-6 rounded-full overflow-hidden border-2 transition cursor-pointer ${
                      avatarUrl === url
                        ? 'border-emerald-600 scale-110'
                        : 'border-white opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt={`Preset ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || isUploadingAvatar}
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-emerald-700/20 transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-80px)] flex items-center justify-center px-4 py-6 bg-[#FAF7F2]">
          <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-[#E8DFC8] shadow-xl flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
          </div>
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
