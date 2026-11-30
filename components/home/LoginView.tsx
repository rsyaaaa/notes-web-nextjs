'use client'

import { useState } from 'react'
import { FcGoogle } from 'react-icons/fc'
import { supabase } from '@/lib/supabaseClient'
import { useLanguage } from '@/components/LanguageProvider'

export function SupabaseConfigMissingView() {
  const { t } = useLanguage()

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f5f7] px-5 py-10 font-sans text-[#1d1d1f]">
      <section className="w-full max-w-[520px] rounded-[18px] border border-[#e0e0e0] bg-white p-6 sm:p-8">
        <h1 className="text-[28px] font-semibold leading-[1.14] tracking-[-0.3px]">{t('Konfigurasi Supabase belum tersedia')}</h1>
        <p className="mt-3 text-[17px] leading-[1.47] text-[#7a7a7a]">
          {t('Tambahkan environment variables berikut pada Vercel untuk Production, Preview, dan Development, lalu redeploy.')}
        </p>
        <ul className="mt-5 space-y-2 text-[14px] text-[#1d1d1f]">
          <li><code className="rounded-[5px] bg-[#f5f5f7] px-2 py-1">NEXT_PUBLIC_SUPABASE_URL</code></li>
          <li><code className="rounded-[5px] bg-[#f5f5f7] px-2 py-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code></li>
        </ul>
      </section>
    </main>
  )
}

interface LoginViewProps {
  isDarkMode: boolean
}

export default function LoginView({ isDarkMode }: LoginViewProps) {
  const { t } = useLanguage()
  const [authMessage, setAuthMessage] = useState('')

  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    })
    if (error) setAuthMessage(error.message)
  }

  return (
    <main className={`min-h-screen bg-[#f5f5f7] text-[#1d1d1f] font-sans ${isDarkMode ? 'theme-dark' : ''}`}>
      <header className="flex h-[44px] items-center justify-between gap-3 bg-black px-4 text-[12px] tracking-[-0.12px] text-white sm:px-6 md:px-12">
        <span className="font-semibold text-sm">Notes</span>
        <span>{t('Catatan pribadimu')}</span>
      </header>
      <div data-auth-layout data-motion-content className="mx-auto flex min-h-[calc(100vh-44px)] w-full max-w-[1120px] items-center justify-center gap-16 px-4 py-8 sm:px-6 sm:py-12 lg:justify-between">
        <section className="hidden max-w-[470px] lg:block">
          <h1 className="text-[56px] font-semibold leading-[1.07] tracking-[-0.374px]">
            {t('Ruang tenang untuk semua idemu.')}
          </h1>
          <p className="mt-5 text-[21px] leading-[1.47] text-[#7a7a7a]">
            {t('Simpan catatan, rencana, dan pemikiran penting dalam satu tempat.')}
          </p>
        </section>

        <section data-auth-card className="w-full max-w-[380px] sm:max-w-[420px] rounded-[24px] border border-[#e0e0e0] dark:border-white/10 bg-white dark:bg-[#252527] p-7 sm:p-9 shadow-xl backdrop-blur-xl">
          <h1 className="text-[26px] sm:text-[28px] font-semibold leading-[1.15] tracking-[-0.3px] text-[#1d1d1f] dark:text-[#f5f5f7] text-center sm:text-left">
            {t('Selamat datang kembali')}
          </h1>
          <p className="mt-2 text-[15px] sm:text-[16px] leading-[1.47] text-[#7a7a7a] dark:text-[#86868b] text-center sm:text-left">
            {t('Masuk untuk membuka catatanmu.')}
          </p>

          {/* Google Sign In Button */}
          <div className="mt-8">
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-[#d2d2d7] dark:border-white/15 bg-white dark:bg-white/10 px-5 text-[15px] font-medium text-[#1d1d1f] dark:text-white transition-all hover:bg-[#fafafc] dark:hover:bg-white/15 hover:border-[#86868b] shadow-sm active:scale-[0.98]"
            >
              <FcGoogle aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span>{t('Masuk dengan Google')}</span>
            </button>
          </div>

          {authMessage && (
            <p role="status" className="mt-4 text-center text-[13px] leading-[1.4] text-[#ff3b30] dark:text-[#ff453a]">
              {authMessage}
            </p>
          )}

          <div className="mt-8 border-t border-black/5 dark:border-white/10 pt-4 text-center">
            <p className="text-[12px] text-[#86868b] dark:text-[#6e6e73]">
              {t('Aplikasi catatan modern dengan sinkronisasi instan.')}
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
