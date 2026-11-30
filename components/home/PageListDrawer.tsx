'use client'

import { createPortal } from 'react-dom'
import Image from 'next/image'
import type { User } from '@supabase/supabase-js'
import {
  HiOutlineCog,
  HiOutlineDocumentText,
  HiOutlineMoon,
  HiOutlineSun,
  HiOutlineTrash,
  HiOutlineX,
  HiStar,
} from 'react-icons/hi'
import { useLanguage } from '@/components/LanguageProvider'
import type { UserProfile } from '@/lib/types'

interface PageListDrawerProps {
  isMounted: boolean
  isOpen: boolean
  isClosing: boolean
  isDarkMode: boolean
  isPremium: boolean
  activeTab: 'notes' | 'trash'
  activeNotesCount: number
  trashedNotesCount: number
  user: User
  profile: UserProfile | null
  onClose: (callback?: () => void) => void
  onSelectTab: (tab: 'notes' | 'trash') => void
  onOpenAccountSettings: () => void
  onOpenApplicationSettings: () => void
  onOpenPlanDetails: () => void
  onToggleDarkMode: () => void
}

export default function PageListDrawer({
  isMounted,
  isOpen,
  isClosing,
  isDarkMode,
  isPremium,
  activeTab,
  activeNotesCount,
  trashedNotesCount,
  user,
  profile,
  onClose,
  onSelectTab,
  onOpenAccountSettings,
  onOpenApplicationSettings,
  onOpenPlanDetails,
  onToggleDarkMode,
}: PageListDrawerProps) {
  const { t } = useLanguage()

  if (!isMounted || !isOpen) return null

  const avatarUrl = profile?.avatar_url || user.user_metadata?.avatar_url

  return createPortal(
    <div className="fixed inset-0 z-[100] flex" inert={isClosing}>
      {/* Backdrop Blur */}
      <div
        className={`fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-200 ${
          isClosing ? 'animate-modal-backdrop-exit' : 'animate-modal-backdrop'
        }`}
        onClick={() => onClose()}
        aria-hidden="true"
      />

      {/* Drawer Sheet */}
      <aside
        data-drawer
        aria-label={t('Daftar Halaman dan Pengaturan')}
        className={`relative z-10 flex h-full w-[280px] max-w-[82vw] flex-col justify-between border-r shadow-2xl backdrop-blur-2xl transition-all duration-300 overscroll-none ${
          isClosing ? 'animate-drawer-slide-out' : 'animate-drawer-slide-in'
        } ${
          isDarkMode
            ? 'border-white/10 bg-[#1d1d1f]/95 text-[#f5f5f7] shadow-[8px_0_32px_rgba(0,0,0,0.6)]'
            : 'border-black/5 bg-[#f5f5f7]/95 text-[#1d1d1f] shadow-[8px_0_32px_rgba(0,0,0,0.15)]'
        }`}
      >
        {/* Header Drawer */}
        <div className={`flex items-center justify-between px-4 py-2.5 border-b ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.04]'}`}>
          <span className="text-[15px] font-semibold tracking-[-0.374px]">Notes</span>
          <button
            type="button"
            aria-label={t('Tutup menu')}
            onClick={() => onClose()}
            className={`flex h-7 w-7 items-center justify-center rounded-full transition-all active:scale-95 ${
              isDarkMode ? 'bg-white/10 text-[#f5f5f7] hover:bg-white/15' : 'bg-black/5 text-[#1d1d1f] hover:bg-black/10'
            }`}
          >
            <HiOutlineX aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Konten Scrollable Drawer */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-2 space-y-2.5">
          {/* Section 1: Halaman (Catatan Utama & Sampah) */}
          <div>
            <p className={`px-2 text-[10px] font-semibold uppercase tracking-wider mb-1 ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
              {t('Halaman')}
            </p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  onSelectTab('notes')
                  onClose()
                }}
                className={`flex w-full items-center justify-between rounded-[10px] px-3 py-1.5 text-left text-[14px] font-normal transition-all active:scale-[0.98] ${
                  activeTab === 'notes'
                    ? isDarkMode
                      ? 'bg-[#2997ff] text-white font-medium shadow-sm'
                      : 'bg-[#0066cc] text-white font-medium shadow-sm'
                    : isDarkMode
                      ? 'text-[#f5f5f7] hover:bg-white/10'
                      : 'text-[#1d1d1f] hover:bg-black/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <HiOutlineDocumentText aria-hidden="true" className="text-base" />
                  <span>{t('Catatan Utama')}</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    activeTab === 'notes'
                      ? 'bg-white/20 text-white'
                      : isDarkMode
                        ? 'bg-white/10 text-[#86868b]'
                        : 'bg-black/5 text-[#7a7a7a]'
                  }`}
                >
                  {activeNotesCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTab('trash')
                  onClose()
                }}
                className={`flex w-full items-center justify-between rounded-[10px] px-3 py-1.5 text-left text-[14px] font-normal transition-all active:scale-[0.98] ${
                  activeTab === 'trash'
                    ? isDarkMode
                      ? 'bg-[#2997ff] text-white font-medium shadow-sm'
                      : 'bg-[#0066cc] text-white font-medium shadow-sm'
                    : isDarkMode
                      ? 'text-[#f5f5f7] hover:bg-white/10'
                      : 'text-[#1d1d1f] hover:bg-black/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <HiOutlineTrash aria-hidden="true" className="text-base" />
                  <span>{t('Sampah')}</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    activeTab === 'trash'
                      ? 'bg-white/20 text-white'
                      : isDarkMode
                        ? 'bg-white/10 text-[#86868b]'
                        : 'bg-black/5 text-[#7a7a7a]'
                  }`}
                >
                  {trashedNotesCount}
                </span>
              </button>
            </div>
          </div>

          {/* Section 2: Pengaturan Akun & Aplikasi */}
          <div>
            <p className={`px-2 text-[10px] font-semibold uppercase tracking-wider mb-1 ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
              {t('Akun & Preferensi')}
            </p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => onClose(onOpenAccountSettings)}
                className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-1.5 text-left text-[14px] transition-all active:scale-[0.98] ${
                  isDarkMode
                    ? 'text-[#f5f5f7] hover:bg-white/10'
                    : 'text-[#1d1d1f] hover:bg-black/5'
                }`}
              >
                <HiOutlineCog aria-hidden="true" className="text-base" />
                <span>{t('Pengaturan Akun')}</span>
              </button>
              <button
                type="button"
                onClick={() => onClose(onOpenApplicationSettings)}
                className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-1.5 text-left text-[14px] transition-all active:scale-[0.98] ${
                  isDarkMode
                    ? 'text-[#f5f5f7] hover:bg-white/10'
                    : 'text-[#1d1d1f] hover:bg-black/5'
                }`}
              >
                <HiOutlineCog aria-hidden="true" className="text-base" />
                <span>{t('Pengaturan Aplikasi')}</span>
              </button>
            </div>
          </div>

          {/* Section 3: Paket Premium / Free */}
          <div>
            <p className={`px-2 text-[10px] font-semibold uppercase tracking-wider mb-1 ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
              {t('Paket Langganan')}
            </p>
            <div
              className={`rounded-[12px] border p-2 transition-colors ${
                isDarkMode
                  ? 'border-white/10 bg-[#252527]/70'
                  : 'border-black/5 bg-white/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold">
                  {isPremium ? <><HiStar aria-hidden="true" className="mr-1 inline-block align-middle" />{t('Paket Premium')}</> : t('Free Plan')}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isPremium
                      ? isDarkMode
                        ? 'bg-[#2997ff]/20 text-[#2997ff]'
                        : 'bg-[#0066cc]/10 text-[#0066cc]'
                      : isDarkMode
                        ? 'bg-white/10 text-[#86868b]'
                        : 'bg-black/5 text-[#7a7a7a]'
                  }`}
                >
                  {isPremium ? t('Aktif') : t('Standar')}
                </span>
              </div>
              <p className={`mt-0.5 text-[11px] leading-tight ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
                {isPremium
                  ? t('Folder tak terbatas & kolaborasi aktif.')
                  : t('Maksimal 1 folder.')}
              </p>
              <button
                type="button"
                onClick={() => onClose(onOpenPlanDetails)}
                className={`mt-1.5 flex w-full min-h-[28px] items-center justify-center rounded-full text-[11px] font-medium transition-all active:scale-95 ${
                  isPremium
                    ? isDarkMode
                      ? 'border border-white/15 bg-white/5 text-[#f5f5f7] hover:bg-white/10'
                      : 'border border-black/10 bg-black/5 text-[#1d1d1f] hover:bg-black/10'
                    : isDarkMode
                      ? 'bg-[#2997ff] text-white hover:bg-[#0071e3]'
                      : 'bg-[#0066cc] text-white hover:bg-[#0055b3]'
                }`}
              >
                {isPremium ? t('Detail Langganan') : t('Tingkatkan ke Premium')}
              </button>
            </div>
          </div>

          {/* Section 4: Pengaturan Tema Terang atau Gelap */}
          <div>
            <p className={`px-2 text-[10px] font-semibold uppercase tracking-wider mb-1 ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
              {t('Tampilan')}
            </p>
            <div
              className={`flex items-center justify-between rounded-[12px] border px-3 py-1.5 transition-colors ${
                isDarkMode
                  ? 'border-white/10 bg-[#252527]/70'
                  : 'border-black/5 bg-white/70'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-base">{isDarkMode ? <HiOutlineMoon aria-hidden="true" /> : <HiOutlineSun aria-hidden="true" />}</span>
                <span className="text-[12px] font-medium">
                  {isDarkMode ? t('Mode Gelap') : t('Mode Terang')}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isDarkMode}
                aria-label={t('Alihkan tema terang atau gelap')}
                onClick={onToggleDarkMode}
                className={`relative h-5 w-10 shrink-0 rounded-full transition-colors duration-200 active:scale-95 ${
                  isDarkMode ? 'bg-[#0066cc]' : 'bg-[#d2d2d7]'
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform duration-200 shadow-sm ${
                    isDarkMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Profil Pengguna */}
        <div className={`p-3 border-t ${isDarkMode ? 'border-white/[0.08] bg-white/[0.02]' : 'border-black/[0.06] bg-black/[0.02]'}`}>
          <button
            type="button"
            onClick={() => onClose(onOpenAccountSettings)}
            className={`flex w-full items-center gap-3 rounded-[12px] p-2 text-left transition-all active:scale-[0.98] ${
              isDarkMode ? 'hover:bg-white/10' : 'hover:bg-black/5'
            }`}
          >
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt=""
                width={38}
                height={38}
                unoptimized
                className={`h-9.5 w-9.5 shrink-0 rounded-full object-cover border shadow-sm ${
                  isDarkMode ? 'border-white/15' : 'border-black/10'
                }`}
              />
            ) : (
              <span className={`flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold shadow-sm ${
                isDarkMode ? 'bg-[#2997ff] text-white' : 'bg-[#0066cc] text-white'
              }`}>
                {(profile?.full_name || user.email || 'U').slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className={`truncate text-[14px] font-semibold leading-snug tracking-[-0.2px] ${
                isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'
              }`}>
                {profile?.full_name || user.user_metadata?.full_name || t('Akun Notes')}
              </p>
              <p className={`truncate text-[12px] leading-tight ${
                isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'
              }`}>
                {user.email}
              </p>
            </div>
          </button>
        </div>
      </aside>
    </div>,
    document.body
  )
}
