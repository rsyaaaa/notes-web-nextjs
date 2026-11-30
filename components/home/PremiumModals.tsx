'use client'

import { useState } from 'react'
import type { MutableRefObject } from 'react'
import { createPortal } from 'react-dom'
import type { User } from '@supabase/supabase-js'
import { HiOutlineCheck, HiOutlineX, HiStar } from 'react-icons/hi'
import { useLanguage } from '@/components/LanguageProvider'
import { supabase } from '@/lib/supabaseClient'
import type { UserProfile } from '@/lib/types'

interface PresenceState<T = boolean> {
  isPresent: boolean
  isExiting: boolean
  value: T
}

interface PremiumModalsProps {
  isMounted: boolean
  isDarkMode: boolean
  user: User
  profile: UserProfile | null
  accountScopeRef: MutableRefObject<{ userId: string | null }>
  offerPresence: PresenceState<boolean>
  detailPresence: PresenceState<boolean>
  successPresence: PresenceState<string | null>
  onCloseOffer: () => void
  onCloseDetail: () => void
  onSetSuccessExpiry: (expiry: string | null) => void
  onRefreshCurrentTime: () => void
  onFetchProfile: (user: User) => Promise<void>
}

export default function PremiumModals({
  isMounted,
  isDarkMode,
  user,
  profile,
  accountScopeRef,
  offerPresence,
  detailPresence,
  successPresence,
  onCloseOffer,
  onCloseDetail,
  onSetSuccessExpiry,
  onRefreshCurrentTime,
  onFetchProfile,
}: PremiumModalsProps) {
  const { locale, t } = useLanguage()
  const [isActivatingPremium, setIsActivatingPremium] = useState(false)
  const [offerMessage, setOfferMessage] = useState('')

  if (!isMounted) return null

  const closeOfferCleanly = () => {
    onCloseOffer()
    setOfferMessage('')
  }

  const activatePremiumPlan = async (durationMonths: 1 | 12) => {
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return
    setIsActivatingPremium(true)
    setOfferMessage('')
    const { data, error } = await supabase.rpc('activate_premium_plan', {
      duration_months: durationMonths,
    })

    if (scope !== accountScopeRef.current) return
    if (error || !data) {
      setOfferMessage(error?.message || t('Paket belum dapat diaktifkan. Coba lagi.'))
      setIsActivatingPremium(false)
      return
    }

    const expiresAt = typeof data === 'string' ? data : String(data)
    onSetSuccessExpiry(expiresAt)
    onRefreshCurrentTime()
    setOfferMessage('')
    onCloseOffer()
    onCloseDetail()
    await onFetchProfile(user)
    if (scope === accountScopeRef.current) setIsActivatingPremium(false)
  }

  return (
    <>
      {offerPresence.isPresent && createPortal(
        <div
          data-motion-state={offerPresence.isExiting ? 'closing' : 'open'}
          inert={offerPresence.isExiting}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm animate-modal-backdrop sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeOfferCleanly()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="premium-offer-title"
            className={`max-h-[90dvh] w-full max-w-[560px] overflow-y-auto overscroll-contain rounded-[18px] border p-5 animate-modal-enter sm:max-h-[min(86vh,760px)] sm:p-8 shadow-2xl backdrop-blur-2xl ${
              isDarkMode
                ? 'border-white/10 bg-[#252527]/95 text-[#f5f5f7]'
                : 'border-[#e0e0e0] bg-white/95 text-[#1d1d1f]'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className={`mb-2 text-[12px] font-semibold ${isDarkMode ? 'text-[#2997ff]' : 'text-[#0066cc]'}`}>{t('NOTES PREMIUM')}</p>
                <h2 id="premium-offer-title" className={`text-[28px] font-semibold leading-[1.14] tracking-[-0.3px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>{t('Lebih banyak ruang untuk ide.')}</h2>
                <p className={`mt-2 text-[17px] leading-[1.47] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>{t('Pilih paket untuk langsung mengaktifkan Premium. Pembayaran belum diproses di aplikasi ini.')}</p>
              </div>
              <button
                type="button"
                aria-label={t('Tutup penawaran Premium')}
                onClick={closeOfferCleanly}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[24px] active:scale-95 ${isDarkMode ? 'text-[#86868b] hover:bg-white/10' : 'text-[#7a7a7a] hover:bg-[#f5f5f7]'}`}
              >
                <HiOutlineX aria-hidden="true" />
              </button>
            </div>

            <ul className={`mt-6 space-y-3 text-[17px] leading-[1.47] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>
              <li className="flex gap-3"><span className={isDarkMode ? 'text-[#2997ff]' : 'text-[#0066cc]'}><HiOutlineCheck aria-hidden="true" /></span><span>{t('Folder untuk mengelompokkan catatan')}</span></li>
              <li className="flex gap-3"><span className={isDarkMode ? 'text-[#2997ff]' : 'text-[#0066cc]'}><HiOutlineCheck aria-hidden="true" /></span><span>{t('Berbagi dan mengedit catatan bersama kolaborator')}</span></li>
              <li className="flex gap-3"><span className={isDarkMode ? 'text-[#2997ff]' : 'text-[#0066cc]'}><HiOutlineCheck aria-hidden="true" /></span><span>{t('Pin catatan tanpa batas')}</span></li>
            </ul>

            <div className="mt-6 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:mt-7">
              <button
                type="button"
                disabled={isActivatingPremium}
                onClick={() => activatePremiumPlan(1)}
                className={`min-h-[84px] rounded-[11px] border px-4 py-3 text-left transition-colors active:scale-[0.98] disabled:opacity-60 ${
                  isDarkMode
                    ? 'border-white/15 bg-white/5 hover:bg-white/10'
                    : 'border-[#e0e0e0] bg-white hover:bg-[#fafafc]'
                }`}
              >
                <span className={`block text-[14px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>{t('1 bulan')}</span>
                <span className={`mt-1 block text-[21px] font-semibold tracking-[-0.2px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>{(10000).toLocaleString(locale, { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })}</span>
              </button>
              <button
                type="button"
                disabled={isActivatingPremium}
                onClick={() => activatePremiumPlan(12)}
                className={`min-h-[84px] rounded-[11px] border px-4 py-3 text-left transition-colors active:scale-[0.98] disabled:opacity-60 ${
                  isDarkMode
                    ? 'border-white/15 bg-white/5 hover:bg-white/10'
                    : 'border-[#e0e0e0] bg-white hover:bg-[#fafafc]'
                }`}
              >
                <span className={`block text-[14px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>{t('1 tahun')}</span>
                <span className={`mt-1 block text-[21px] font-semibold tracking-[-0.2px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>{(90000).toLocaleString(locale, { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })}</span>
              </button>
            </div>

            {isActivatingPremium && <p role="status" className={`mt-4 text-[14px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>{t('Mengaktifkan Premium...')}</p>}
            {offerMessage && <p role="status" aria-live="polite" className={`mt-4 rounded-[8px] p-3 text-[14px] leading-[1.47] ${isDarkMode ? 'bg-white/5 text-[#f5f5f7]' : 'bg-[#f5f5f7] text-[#1d1d1f]'}`}>{offerMessage}</p>}
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={closeOfferCleanly}
                className={`min-h-11 rounded-full px-[22px] text-[14px] text-white transition-all active:scale-95 ${isDarkMode ? 'bg-[#2997ff] hover:bg-[#0071e3]' : 'bg-[#0066cc] hover:bg-[#0071e3]'}`}
              >
                {t('Tutup')}
              </button>
            </div>
          </section>
        </div>,
        document.body
      )}

      {detailPresence.isPresent && createPortal(
        <div
          data-motion-state={detailPresence.isExiting ? 'closing' : 'open'}
          inert={detailPresence.isExiting}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm animate-modal-backdrop sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCloseDetail()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="premium-detail-title"
            className={`max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-[18px] border p-5 animate-modal-enter sm:p-8 shadow-2xl backdrop-blur-2xl ${
              isDarkMode
                ? 'border-white/10 bg-[#252527]/95 text-[#f5f5f7]'
                : 'border-[#e0e0e0] bg-white/95 text-[#1d1d1f]'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className={`mb-2 text-[12px] font-semibold ${isDarkMode ? 'text-[#2997ff]' : 'text-[#0066cc]'}`}><HiStar aria-hidden="true" className="mr-1 inline-block align-middle" />{t('PREMIUM AKTIF')}</p>
                <h2 id="premium-detail-title" className={`text-[28px] font-semibold leading-[1.14] tracking-[-0.3px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>{t('Paket Premium')}</h2>
              </div>
              <button
                type="button"
                aria-label={t('Tutup detail paket')}
                onClick={onCloseDetail}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[24px] active:scale-95 ${isDarkMode ? 'text-[#86868b] hover:bg-white/10' : 'text-[#7a7a7a] hover:bg-[#f5f5f7]'}`}
              >
                <HiOutlineX aria-hidden="true" />
              </button>
            </div>
            <p className={`mt-4 text-[17px] leading-[1.47] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>
              {profile?.premium_expires_at
                ? t('Masa Premium berakhir pada {date}.', { date: new Date(profile.premium_expires_at).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) })
                : t('Tanggal berakhir Premium belum tercatat.')}
            </p>
            <ul className={`mt-5 space-y-2 text-[14px] leading-[1.47] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
              <li>{t('Folder catatan')}</li>
              <li>{t('Catatan bersama dan kolaborator')}</li>
              <li>{t('Pin catatan tanpa batas')}</li>
            </ul>
            <div className="mt-7 flex justify-end">
              <button
                type="button"
                onClick={onCloseDetail}
                className={`min-h-11 rounded-full px-[22px] text-[14px] text-white transition-all active:scale-95 ${isDarkMode ? 'bg-[#2997ff] hover:bg-[#0071e3]' : 'bg-[#0066cc] hover:bg-[#0071e3]'}`}
              >
                {t('Tutup')}
              </button>
            </div>
          </section>
        </div>,
        document.body
      )}

      {successPresence.isPresent && successPresence.value && createPortal(
        <div
          data-motion-state={successPresence.isExiting ? 'closing' : 'open'}
          inert={successPresence.isExiting}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm animate-modal-backdrop sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onSetSuccessExpiry(null)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="premium-success-title"
            className={`max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-[18px] border p-5 animate-modal-enter sm:p-8 shadow-2xl backdrop-blur-2xl ${
              isDarkMode
                ? 'border-white/10 bg-[#252527]/95 text-[#f5f5f7]'
                : 'border-[#e0e0e0] bg-white/95 text-[#1d1d1f]'
            }`}
          >
            <div className={`mb-5 flex h-11 w-11 items-center justify-center rounded-full text-[21px] ${isDarkMode ? 'bg-white/10 text-[#2997ff]' : 'bg-[#f5f5f7] text-[#0066cc]'}`} aria-hidden="true"><HiStar aria-hidden="true" /></div>
            <p className={`mb-2 text-[12px] font-semibold ${isDarkMode ? 'text-[#2997ff]' : 'text-[#0066cc]'}`}>{t('PREMIUM AKTIF')}</p>
            <h2 id="premium-success-title" className={`text-[28px] font-semibold leading-[1.14] tracking-[-0.3px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>{t('Akunmu sekarang Premium.')}</h2>
            <p className={`mt-3 text-[17px] leading-[1.47] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>
              {t('Premium aktif sampai {date}. Tidak ada pembayaran yang diproses.', { date: new Date(successPresence.value).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) })}
            </p>
            <ul className={`mt-5 space-y-2 text-[14px] leading-[1.47] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
              <li>{t('Folder untuk mengelompokkan catatan')}</li>
              <li>{t('Berbagi dan mengedit catatan bersama kolaborator')}</li>
              <li>{t('Pin catatan tanpa batas')}</li>
            </ul>
            <div className="mt-7 flex justify-end">
              <button
                type="button"
                onClick={() => onSetSuccessExpiry(null)}
                className={`min-h-11 rounded-full px-[22px] text-[14px] text-white transition-all active:scale-95 ${isDarkMode ? 'bg-[#2997ff] hover:bg-[#0071e3]' : 'bg-[#0066cc] hover:bg-[#0071e3]'}`}
              >
                {t('Mulai gunakan Premium')}
              </button>
            </div>
          </section>
        </div>,
        document.body
      )}
    </>
  )
}
