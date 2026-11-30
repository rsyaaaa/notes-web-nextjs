'use client'

import Image from 'next/image'
import type { User } from '@supabase/supabase-js'
import { HiOutlineLogout, HiOutlineMenuAlt2 } from 'react-icons/hi'
import KitsuneMaskIcon from '@/components/KitsuneMaskIcon'
import { useLanguage } from '@/components/LanguageProvider'
import type { UserProfile } from '@/lib/types'

interface ProfileMenuPopoverProps {
  user: User
  profile: UserProfile | null
  isDarkMode: boolean
  isExiting: boolean
  isRoleGodUser: boolean
  onClose: () => void
  onOpenRoleGodAuth: () => void
  onLogout: () => void
}

function ProfileMenuPopover({
  user,
  profile,
  isDarkMode,
  isExiting,
  isRoleGodUser,
  onClose,
  onOpenRoleGodAuth,
  onLogout,
}: ProfileMenuPopoverProps) {
  const { t } = useLanguage()

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-transparent"
        inert={isExiting}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="menu"
        data-motion-state={isExiting ? 'closing' : 'open'}
        data-motion-kind="popover"
        inert={isExiting}
        className={`motion-popover absolute right-0 top-[calc(100%+8px)] z-[55] w-64 rounded-[14px] border p-2 shadow-2xl backdrop-blur-2xl transition-all ${
          isDarkMode
            ? 'border-white/10 bg-[#252527]/95 text-[#f5f5f7] shadow-[0_12px_36px_rgba(0,0,0,0.6)]'
            : 'border-black/5 bg-white/95 text-[#1d1d1f] shadow-[0_12px_36px_rgba(0,0,0,0.15)]'
        }`}
      >
        <div className="px-3 py-2.5">
          <p className="truncate text-[15px] font-semibold tracking-[-0.2px]">
            {profile?.full_name || user.user_metadata?.full_name || t('Akun Notes')}
          </p>
          <p className={`truncate text-[13px] tracking-[-0.12px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
            {user.email}
          </p>
        </div>
        <div className={`my-1 h-px ${isDarkMode ? 'bg-white/10' : 'bg-black/5'}`} />

        {isRoleGodUser && (
          <>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose()
                onOpenRoleGodAuth()
              }}
              className={`flex w-full min-h-[40px] items-center justify-between rounded-[10px] px-3 text-left text-[14px] font-medium transition-colors active:scale-95 ${
                isDarkMode
                  ? 'text-[#ff375f] hover:bg-white/10'
                  : 'text-[#d70015] hover:bg-black/5'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <KitsuneMaskIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Switch to God Mode</span>
              </span>
              <span className="text-[12px] opacity-60">→</span>
            </button>
            <div className={`my-1 h-px ${isDarkMode ? 'bg-white/10' : 'bg-black/5'}`} />
          </>
        )}

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose()
            onLogout()
          }}
          className={`flex w-full min-h-[40px] items-center gap-2 rounded-[10px] px-3 text-left text-[14px] font-normal transition-colors active:scale-95 ${
            isDarkMode
              ? 'text-[#ff453a] hover:bg-white/10'
              : 'text-[#ff3b30] hover:bg-black/5'
          }`}
        >
          <HiOutlineLogout aria-hidden="true" className="h-4 w-4" />
          <span>{t('Keluar')}</span>
        </button>
      </div>
    </>
  )
}

interface DashboardNavSharedProps {
  user: User
  profile: UserProfile | null
  activeTab: 'notes' | 'trash'
  isDarkMode: boolean
  isProfileMenuOpen: boolean
  isProfileMenuPresent: boolean
  isProfileMenuExiting: boolean
  isRoleGodUser: boolean
  onToggleProfileMenu: () => void
  onCloseProfileMenu: () => void
  onOpenPageList: () => void
  onOpenRoleGodAuth: () => void
  onLogout: () => void
}

interface DashboardDesktopNavProps extends DashboardNavSharedProps {
  trashedCount: number
  ownedTrashedCount: number
  onEmptyTrash: (count: number) => void
}

export function DashboardDesktopNav({
  user,
  profile,
  activeTab,
  isDarkMode,
  trashedCount,
  ownedTrashedCount,
  isProfileMenuOpen,
  isProfileMenuPresent,
  isProfileMenuExiting,
  isRoleGodUser,
  onToggleProfileMenu,
  onCloseProfileMenu,
  onOpenPageList,
  onOpenRoleGodAuth,
  onEmptyTrash,
  onLogout,
}: DashboardDesktopNavProps) {
  const { t } = useLanguage()
  const avatarUrl = profile?.avatar_url || user.user_metadata?.avatar_url

  return (
    <nav
      data-dashboard-nav
      className={`sticky top-0 z-40 hidden sm:flex h-[52px] min-h-[52px] items-center justify-between border-b px-4 sm:px-6 md:px-12 backdrop-blur-md transition-colors ${
        isDarkMode
          ? 'border-white/10 bg-[#1d1d1f]/80'
          : 'border-black/5 bg-[#f5f5f7]/80'
      }`}
    >
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <button
          type="button"
          aria-label={t('Buka Daftar Halaman & Menu')}
          title={t('Daftar Halaman & Menu')}
          onClick={onOpenPageList}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all active:scale-95 ${
            isDarkMode
              ? 'text-[#f5f5f7] hover:bg-white/10 active:bg-white/15'
              : 'text-[#1d1d1f] hover:bg-black/5 active:bg-black/10'
          }`}
        >
          <HiOutlineMenuAlt2 aria-hidden="true" className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate text-[18px] font-semibold tracking-[-0.374px] sm:text-[20px] sm:tracking-[-0.2px]">
            {activeTab === 'notes' ? t('Catatan Saya') : t('Sampah')}
          </span>

          {activeTab === 'trash' && (
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              isDarkMode ? 'bg-[#ff453a]/20 text-[#ff453a]' : 'bg-[#ff3b30]/10 text-[#ff3b30]'
            }`}>
              {trashedCount}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {activeTab === 'trash' && trashedCount > 0 && (
          <button
            type="button"
            onClick={() => onEmptyTrash(ownedTrashedCount)}
            className={`min-h-[32px] shrink-0 rounded-full px-3 text-[12px] sm:text-[13px] font-normal transition-all active:scale-95 ${
              isDarkMode
                ? 'text-[#ff453a] hover:bg-white/10'
                : 'text-[#ff3b30] hover:bg-black/5'
            }`}
          >
            {t('Kosongkan Sampah')}
          </button>
        )}

        <div className="relative">
          <button
            type="button"
            aria-label={t('Menu profil')}
            aria-expanded={isProfileMenuOpen}
            aria-haspopup="menu"
            onClick={onToggleProfileMenu}
            className="flex items-center rounded-full p-0.5 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0071e3]"
          >
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt=""
                width={34}
                height={34}
                unoptimized
                className={`h-[34px] w-[34px] rounded-full object-cover border shadow-sm ${
                  isDarkMode ? 'border-white/20' : 'border-black/10'
                }`}
              />
            ) : (
              <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#0066cc] text-white text-[13px] font-medium shadow-sm">
                {(profile?.full_name || user.email || 'U').slice(0, 1).toUpperCase()}
              </span>
            )}
          </button>

          {isProfileMenuPresent && (
            <ProfileMenuPopover
              user={user}
              profile={profile}
              isDarkMode={isDarkMode}
              isExiting={isProfileMenuExiting}
              isRoleGodUser={isRoleGodUser}
              onClose={onCloseProfileMenu}
              onOpenRoleGodAuth={onOpenRoleGodAuth}
              onLogout={onLogout}
            />
          )}
        </div>
      </div>
    </nav>
  )
}

export function DashboardMobileHeader({
  user,
  profile,
  activeTab,
  isDarkMode,
  isProfileMenuOpen,
  isProfileMenuPresent,
  isProfileMenuExiting,
  isRoleGodUser,
  onToggleProfileMenu,
  onCloseProfileMenu,
  onOpenPageList,
  onOpenRoleGodAuth,
  onLogout,
}: DashboardNavSharedProps) {
  const { t } = useLanguage()
  const avatarUrl = profile?.avatar_url || user.user_metadata?.avatar_url

  return (
    <div className="mb-5 flex items-center justify-between sm:hidden">
      <button
        type="button"
        onClick={onOpenPageList}
        aria-label={t('Buka Daftar Halaman & Menu')}
        title={t('Daftar Halaman & Menu')}
        className="flex min-h-[44px] items-center text-left transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0071e3]"
      >
        <h1 className={`text-[32px] sm:text-[38px] font-bold tracking-tight leading-none ${
          isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'
        }`}>
          {activeTab === 'notes' ? t('Catatan') : t('Sampah')}
        </h1>
      </button>

      <div className="relative shrink-0">
        <button
          type="button"
          aria-label={t('Menu profil')}
          aria-expanded={isProfileMenuOpen}
          aria-haspopup="menu"
          onClick={onToggleProfileMenu}
          className="flex items-center rounded-full p-0.5 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0071e3]"
        >
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt=""
              width={44}
              height={44}
              unoptimized
              className={`h-11 w-11 rounded-full object-cover border-2 shadow-sm ${
                isDarkMode ? 'border-white/20' : 'border-black/10'
              }`}
            />
          ) : (
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0066cc] text-white text-[16px] font-semibold shadow-sm">
              {(profile?.full_name || user.email || 'U').slice(0, 1).toUpperCase()}
            </span>
          )}
        </button>

        {isProfileMenuPresent && (
          <ProfileMenuPopover
            user={user}
            profile={profile}
            isDarkMode={isDarkMode}
            isExiting={isProfileMenuExiting}
            isRoleGodUser={isRoleGodUser}
            onClose={onCloseProfileMenu}
            onOpenRoleGodAuth={onOpenRoleGodAuth}
            onLogout={onLogout}
          />
        )}
      </div>
    </div>
  )
}
