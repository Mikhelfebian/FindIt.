import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Magnet from '../components/motion/Magnet';
import { NeoButtonMotion } from '../components/motion/MotionPrimitives';
import { NEO_EASE, NEO_SPRING } from '../components/motion/motionTokens';
import { BrandLogo } from '../components/ui/BrandLogo';
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconEye,
  IconEyeOff,
  IconInfo,
} from '../components/ui/Icons';
import { useFindIt } from '../store/findItStore';

export const LoginPage: React.FC = () => {
  const { login, navigateTo } = useFindIt();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const triggerShake = (msg: string) => {
    setErrorMsg(msg);
    setShakeTick((t) => t + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAuthenticating) return;

    if (!username.trim() || !password.trim()) {
      triggerShake('Username atau password tidak boleh kosong.');
      return;
    }

    setIsAuthenticating(true);
    try {
      const res = await login(username, password);
      if (!res.ok) {
        triggerShake(res.error ?? 'Username atau password tidak valid.');
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="bg-dot-grid min-h-screen w-full text-zinc-900 flex flex-col py-4 sm:py-8">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        <Magnet padding={55} magnetStrength={3.2} maxOffset={8}>
          <NeoButtonMotion
            type="button"
            onClick={() => navigateTo('public')}
            className="neo-btn-secondary h-10 px-3.5 sm:px-4"
          >
            <IconArrowLeft size={16} />
            <span className="hidden sm:inline">Kembali ke Dashboard Publik</span>
            <span className="sm:hidden">Kembali</span>
          </NeoButtonMotion>
        </Magnet>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-6">
        <motion.main
          initial={{ scale: 0.96, y: 12, opacity: 0 }}
          animate={
            shakeTick > 0
              ? {
                  scale: 1,
                  y: 0,
                  opacity: 1,
                  x: [0, -10, 10, -8, 8, -4, 4, 0],
                }
              : { scale: 1, y: 0, opacity: 1, x: 0 }
          }
          transition={shakeTick > 0 ? { duration: 0.42, ease: NEO_EASE } : NEO_SPRING}
          className="w-full max-w-md neo-card p-6 sm:p-8"
        >
        <div className="flex flex-col items-center text-center mb-6">
          <BrandLogo sizeClass="w-14 h-14 mb-3" />
          <div className="font-bold text-2xl text-zinc-900 tracking-tight mb-1">
            FindIT.
          </div>
          <h1 className="font-bold text-lg tracking-tight text-zinc-900 mb-1.5">
            Masuk ke Sistem
          </h1>
          <p className="text-sm text-zinc-600 max-w-prose">
            Gunakan NIM (Mahasiswa), NIP (Staf), atau Username Petugas
          </p>
        </div>

        <AnimatePresence mode="wait">
          {errorMsg && (
            <motion.div
              key={errorMsg}
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={NEO_SPRING}
              role="alert"
              className="flex items-start gap-2.5 bg-rose-50 border-2 border-neo shadow-neo-1 rounded-lg px-3.5 py-2.5 mb-5"
            >
              <IconAlertTriangle size={16} className="text-rose-700 shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-rose-700">{errorMsg}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-username" className="text-xs font-semibold text-zinc-900">
              Username (NIM / NIP)
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              maxLength={64}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Masukkan username akun"
              className="neo-input"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="text-xs font-semibold text-zinc-900">
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={128}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Masukkan password"
                className="neo-input pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Tampilkan atau sembunyikan password"
                className="absolute right-3 text-zinc-500 hover:text-zinc-900 flex items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={showPassword ? 'eye-off' : 'eye-on'}
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.7, opacity: 0 }}
                    transition={{ duration: 0.14, ease: NEO_EASE }}
                    className="flex items-center justify-center"
                  >
                    {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
          </div>

          <Magnet
            padding={60}
            magnetStrength={3.5}
            maxOffset={8}
            style={{ display: 'block', width: '100%' }}
            innerClassName="w-full"
          >
            <NeoButtonMotion
              type="submit"
              disabled={isAuthenticating}
              className="neo-btn-primary mt-1 h-11 w-full"
            >
              {isAuthenticating ? (
                <>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.65, repeat: Infinity, ease: 'linear' }}
                    className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full inline-block shrink-0"
                  />
                  <span>Memverifikasi Akun...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Akun</span>
                  <IconArrowRight size={16} />
                </>
              )}
            </NeoButtonMotion>
          </Magnet>
        </form>

        <div className="mt-5 bg-surface-muted border-2 border-neo rounded-lg p-3 flex items-start gap-2.5">
          <IconInfo size={16} className="text-zinc-700 shrink-0 mt-0.5" />
          <p className="text-xs text-zinc-700 leading-relaxed">
            Sistem otomatis mengarahkan Anda ke Portal Pelapor, Panel Satpam, atau Panel Admin
            sesuai peran akun.
          </p>
        </div>

      </motion.main>
      </div>
    </div>
  );
};
