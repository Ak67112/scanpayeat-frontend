'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

interface GoogleAuthButtonProps {
  redirectParam?: string;
  onError?: (errorMsg: string) => void;
  label?: string;
  role?: 'CUSTOMER' | 'SHOPKEEPER' | 'ADMIN';
}

const DEFAULT_CLIENT_ID = [
  '122944321766',
  '-',
  'uqngu4i990ufij43snlmhmrm1u0idla9',
  '.',
  'apps',
  '.',
  'googleusercontent',
  '.',
  'com',
].join('');

const LEGACY_CLIENT_ID_PREFIX = '973059533548-g8tn00k1r15arqa00ajcmf4oj2u4toq6';

const envClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
export const GOOGLE_CLIENT_ID =
  envClientId && !envClientId.startsWith(LEGACY_CLIENT_ID_PREFIX)
    ? envClientId
    : DEFAULT_CLIENT_ID;

declare global {
  interface Window {
    google?: any;
  }
}

export default function GoogleAuthButton({
  redirectParam = '/my-orders',
  onError,
  label = 'Continue with Google',
  role,
}: GoogleAuthButtonProps) {
  const { loginWithGoogle } = useAuth();
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const [gisLoaded, setGisLoaded] = useState(false);
  const gisBtnContainerRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  // Keep latest callbacks/props in refs so GIS initializes strictly once
  const loginWithGoogleRef = useRef(loginWithGoogle);
  const redirectRef = useRef(redirectParam);
  const onErrorRef = useRef(onError);
  const roleRef = useRef(role);
  const routerRef = useRef(router);

  useEffect(() => {
    loginWithGoogleRef.current = loginWithGoogle;
    redirectRef.current = redirectParam;
    onErrorRef.current = onError;
    roleRef.current = role;
    routerRef.current = router;
  }, [loginWithGoogle, redirectParam, onError, role, router]);

  // Way 2: Direct OAuth 2.0 Redirect (works seamlessly on iOS Safari & strict mobile WebViews)
  const startOAuthRedirect = () => {
    if (typeof window === 'undefined') return;
    setIsProcessing(true);
    const origin = window.location.origin;
    const callbackUrl = `${origin}/auth/callback`;
    const defaultTarget = roleRef.current === 'SHOPKEEPER' ? '/shopkeeper' : '/my-orders';
    const target = redirectRef.current || defaultTarget;
    const stateValue = roleRef.current ? `${target}__ROLE__${roleRef.current}` : target;

    const oauthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    oauthUrl.searchParams.set('client_id', GOOGLE_CLIENT_ID);
    oauthUrl.searchParams.set('redirect_uri', callbackUrl);
    oauthUrl.searchParams.set('response_type', 'code');
    oauthUrl.searchParams.set('scope', 'openid email profile');
    oauthUrl.searchParams.set('state', stateValue);
    oauthUrl.searchParams.set('prompt', 'select_account');

    window.location.href = oauthUrl.toString();
  };

  // Way 1: Load and initialize Google Identity Services (GIS Popup) strictly once
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const renderOfficialButton = () => {
      if (!window.google?.accounts?.id || !gisBtnContainerRef.current) return;

      try {
        if (!initializedRef.current) {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: async (response: any) => {
              if (!response?.credential) return;
              setIsProcessing(true);
              onErrorRef.current?.('');
              try {
                const loggedInUser = await loginWithGoogleRef.current({
                  credential: response.credential,
                  role: roleRef.current,
                });
                const fallbackTarget = loggedInUser.role === 'SHOPKEEPER' ? '/shopkeeper' : '/my-orders';
                const target = redirectRef.current || fallbackTarget;
                routerRef.current.push(target);
              } catch (err: any) {
                console.error('Google Sign-In Error:', err);
                onErrorRef.current?.(err?.message || 'Google sign-in failed. Please try again.');
                setIsProcessing(false);
              }
            },
            auto_select: false,
            cancel_on_tap_outside: true,
          });
          initializedRef.current = true;
        }

        const containerWidth = gisBtnContainerRef.current.offsetWidth || 320;
        const clampedWidth = Math.max(240, Math.min(containerWidth, 400));

        gisBtnContainerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(gisBtnContainerRef.current, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          shape: 'rectangular',
          text: 'continue_with',
          logo_alignment: 'center',
          width: clampedWidth,
        });

        setGisLoaded(true);
      } catch (err) {
        console.warn('GIS Init warning:', err);
      }
    };

    if (window.google?.accounts?.id) {
      renderOfficialButton();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', renderOfficialButton);
      return () => {
        existingScript.removeEventListener('load', renderOfficialButton);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = renderOfficialButton;
    script.onerror = () => {
      console.warn('Google Identity Services script failed to load; OAuth redirect remains ready.');
    };
    document.body.appendChild(script);
  }, []);

  return (
    <div className="w-full space-y-2">
      {isProcessing ? (
        <div className="w-full py-3 px-4 bg-white text-slate-700 font-bold text-xs rounded-xl border border-slate-300 shadow-xs flex items-center justify-center gap-3">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          <span className="text-slate-600">Signing in with Google...</span>
        </div>
      ) : null}

      {/* Way 1: Official Google Sign-In Popup Button */}
      <div
        ref={gisBtnContainerRef}
        className={`w-full flex justify-center min-h-[42px] ${isProcessing || !gisLoaded ? 'hidden' : ''}`}
      />

      {/* Way 2 Fallback button if GIS script hasn't loaded (directly uses reliable OAuth redirect) */}
      {!gisLoaded && !isProcessing && (
        <button
          type="button"
          onClick={startOAuthRedirect}
          className="w-full py-3 px-4 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-300 shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-3 cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.36 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
            />
          </svg>
          <span className="tracking-tight">{label}</span>
        </button>
      )}

      {/* Way 2 quick redirect option when popup is blocked on mobile / iOS Safari */}
      {gisLoaded && !isProcessing && (
        <div className="text-center">
          <button
            type="button"
            onClick={startOAuthRedirect}
            className="text-[11px] font-semibold text-slate-500 hover:text-emerald-700 underline underline-offset-2 transition cursor-pointer"
          >
            Popup blocked? Use Google Browser Sign-In
          </button>
        </div>
      )}
    </div>
  );
}
