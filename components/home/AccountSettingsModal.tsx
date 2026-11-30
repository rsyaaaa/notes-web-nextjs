'use client'

import { useEffect, useRef, useState } from 'react'
import type { MutableRefObject } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import type { User } from '@supabase/supabase-js'
import { HiOutlineEye, HiOutlineEyeOff, HiOutlineLogout, HiOutlineTrash, HiOutlineX } from 'react-icons/hi'
import ApplicationSettings from '@/components/ApplicationSettings'
import DeleteAccountDialog from '@/components/DeleteAccountDialog'
import KitsuneMaskIcon from '@/components/KitsuneMaskIcon'
import { useLanguage } from '@/components/LanguageProvider'
import { finishAccountDeletion } from '@/lib/delete-account-client'
import { supabase } from '@/lib/supabaseClient'
import type { UserProfile } from '@/lib/types'

interface PresenceState<T = boolean> {
  isPresent: boolean
  isExiting: boolean
  value: T
}

interface AccountSettingsFormProps {
  user: User
  profile: UserProfile | null
  isDarkMode: boolean
  isRoleGodUser: boolean
  isDeleteAccountPresent: boolean
  deleteAccountButtonRef: MutableRefObject<HTMLButtonElement | null>
  accountScopeRef: MutableRefObject<{ userId: string | null }>
  onClose: () => void
  onOpenRoleGodAuth: () => void
  onOpenDeleteAccount: () => void
  onLogout: () => void
  onFetchProfile: (user: User) => Promise<void>
}

function AccountSettingsForm({
  user,
  profile,
  isDarkMode,
  isRoleGodUser,
  isDeleteAccountPresent,
  deleteAccountButtonRef,
  accountScopeRef,
  onClose,
  onOpenRoleGodAuth,
  onOpenDeleteAccount,
  onLogout,
  onFetchProfile,
}: AccountSettingsFormProps) {
  const { t } = useLanguage()
  const [settingsName, setSettingsName] = useState(profile?.full_name || '')
  const [settingsPassword, setSettingsPassword] = useState('')
  const [showSettingsPassword, setShowSettingsPassword] = useState(false)
  const [settingsMessage, setSettingsMessage] = useState('')
  const [isSettingsSaving, setIsSettingsSaving] = useState(false)

  const handleSaveSettings = async (event: React.FormEvent) => {
    event.preventDefault()
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return
    setIsSettingsSaving(true)
    setSettingsMessage('')

    const { error: profileError } = await supabase
      .from('profiles')
      .update({ full_name: settingsName.trim() })
      .eq('id', user.id)
    if (scope !== accountScopeRef.current) return
    if (profileError) {
      setSettingsMessage(profileError.message)
      setIsSettingsSaving(false)
      return
    }

    const providers = (user.app_metadata?.providers as string[] | undefined) ?? []
    if (settingsPassword && providers.includes('email')) {
      const { error: passwordError } = await supabase.auth.updateUser({ password: settingsPassword })
      if (scope !== accountScopeRef.current) return
      if (passwordError) {
        setSettingsMessage(passwordError.message)
        setIsSettingsSaving(false)
        return
      }
      setSettingsPassword('')
    }

    await onFetchProfile(user)
    if (scope !== accountScopeRef.current) return
    setSettingsMessage(t('Pengaturan akun tersimpan.'))
    setIsSettingsSaving(false)
  }

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      setSettingsMessage(t('Pilih gambar dengan ukuran maksimal 5 MB.'))
      return
    }

    setIsSettingsSaving(true)
    const extension = file.name.split('.').pop()?.toLowerCase() || 'png'
    const path = `${user.id}/avatar-${Date.now()}.${extension}`
    const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (scope !== accountScopeRef.current) return
    if (uploadError) {
      setSettingsMessage(uploadError.message)
      setIsSettingsSaving(false)
      return
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ avatar_url: data.publicUrl })
      .eq('id', user.id)
    if (scope !== accountScopeRef.current) return
    if (profileError) setSettingsMessage(profileError.message)
    else {
      await onFetchProfile(user)
      if (scope !== accountScopeRef.current) return
      setSettingsMessage(t('Foto profil berhasil diperbarui.'))
    }
    setIsSettingsSaving(false)
    event.target.value = ''
  }

  return (
    <form
      onSubmit={handleSaveSettings}
      role={isDeleteAccountPresent ? undefined : 'dialog'}
      aria-modal={isDeleteAccountPresent ? undefined : true}
      aria-labelledby="account-settings-title"
      className={`max-h-[90dvh] w-full max-w-[520px] overflow-y-auto overscroll-contain rounded-[18px] border p-5 animate-modal-enter sm:max-h-[min(82vh,720px)] sm:p-8 shadow-2xl backdrop-blur-2xl ${
        isDarkMode
          ? 'border-white/10 bg-[#252527]/95 text-[#f5f5f7]'
          : 'border-[#e0e0e0] bg-white/95 text-[#1d1d1f]'
      }`}
    >
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 id="account-settings-title" className={`text-[28px] font-semibold leading-[1.14] tracking-[-0.3px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>{t('Pengaturan Akun')}</h2>
          <p className={`mt-2 text-[14px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>{t('Kelola informasi profil dan keamanan akun.')}</p>
        </div>
        <button type="button" aria-label={t('Tutup pengaturan')} onClick={onClose} className={`flex h-11 w-11 items-center justify-center rounded-full text-[24px] active:scale-95 ${isDarkMode ? 'text-[#86868b] hover:bg-white/10' : 'text-[#7a7a7a] hover:bg-[#f5f5f7]'}`}><HiOutlineX aria-hidden="true" /></button>
      </div>

      <div className="mb-6 flex items-center gap-4">
        {(profile?.avatar_url || user.user_metadata?.avatar_url) ? (
          <Image src={profile?.avatar_url || user.user_metadata.avatar_url} alt={t('Foto profil')} width={64} height={64} unoptimized className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className={`flex h-16 w-16 items-center justify-center rounded-full text-[24px] ${isDarkMode ? 'bg-white/10 text-[#f5f5f7]' : 'bg-[#f5f5f7] text-[#1d1d1f]'}`}>{(profile?.full_name || user.email || 'U').slice(0, 1).toUpperCase()}</span>
        )}
        <label className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[14px] active:scale-95 ${isDarkMode ? 'border-[#2997ff] text-[#2997ff]' : 'border-[#0066cc] text-[#0066cc]'}`}>
          {t('Ubah Foto')}
          <input type="file" accept="image/*" className="sr-only" onChange={handleAvatarUpload} />
        </label>
      </div>

      <label className={`mb-5 block text-[14px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#333333]'}`}>
        {t('Nama pengguna')}
        <input
          required
          maxLength={80}
          autoComplete="name"
          value={settingsName}
          onChange={(event) => setSettingsName(event.target.value)}
          className={`mt-2 h-11 w-full rounded-[8px] border px-3 text-[17px] outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] ${
            isDarkMode
              ? 'border-white/15 bg-white/5 text-[#f5f5f7]'
              : 'border-[#e0e0e0] bg-white text-[#1d1d1f]'
          }`}
        />
      </label>

      <p className={`mb-5 text-[14px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>{t('Email: {email}', { email: user.email ?? '' })}</p>
      {((user.app_metadata?.providers as string[] | undefined) ?? []).includes('email') ? (
        <label className={`block text-[14px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#333333]'}`}>
          {t('Kata sandi baru')} <span className={isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}>{t('(opsional)')}</span>
          <span className={`mt-2 flex h-11 items-center rounded-[8px] border focus-within:ring-2 focus-within:ring-[#0071e3] ${
            isDarkMode ? 'border-white/15 bg-white/5' : 'border-[#e0e0e0] bg-white'
          }`}>
            <input
              type={showSettingsPassword ? 'text' : 'password'}
              minLength={8}
              autoComplete="new-password"
              value={settingsPassword}
              onChange={(event) => setSettingsPassword(event.target.value)}
              className={`h-full min-w-0 flex-1 bg-transparent px-3 text-[17px] outline-none ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}
            />
            <button type="button" aria-label={showSettingsPassword ? t('Sembunyikan password') : t('Tampilkan password')} onClick={() => setShowSettingsPassword((visible) => !visible)} className={`h-11 rounded-full px-3 text-[12px] active:scale-95 ${isDarkMode ? 'text-[#2997ff]' : 'text-[#0066cc]'}`}>{showSettingsPassword ? t('Sembunyikan') : t('Tampilkan')}</button>
          </span>
        </label>
      ) : (
        <p className={`rounded-[8px] p-3 text-[14px] leading-[1.47] ${isDarkMode ? 'bg-white/5 text-[#86868b]' : 'bg-[#f5f5f7] text-[#7a7a7a]'}`}>{t('Akun ini masuk dengan Google. Penggantian password dikelola melalui akun Google.')}</p>
      )}

      {settingsMessage && <p aria-live="polite" className={`mt-4 text-[14px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>{settingsMessage}</p>}

      {isRoleGodUser && (
        <section
          className={`mt-7 rounded-[14px] border p-4 transition-all ${
            isDarkMode
              ? 'border-[#2997ff]/30 bg-[#2997ff]/5 text-[#f5f5f7]'
              : 'border-[#0066cc]/25 bg-[#0066cc]/5 text-[#1d1d1f]'
          }`}
        >
          <div className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  isDarkMode
                    ? 'bg-[#ff375f]/20 text-[#ff375f]'
                    : 'bg-[#d70015]/15 text-[#d70015]'
                }`}
              >
                <KitsuneMaskIcon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className={`text-[15px] font-semibold tracking-[-0.2px] ${isDarkMode ? 'text-[#ff375f]' : 'text-[#d70015]'}`}>
                  God Mode
                </p>
                <p className={`text-[12px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
                  Kelola dan pantau seluruh isi database aplikasi.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenRoleGodAuth}
              className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-white transition-all active:scale-95 ${
                isDarkMode
                  ? 'bg-[#ff375f] hover:bg-[#ff2442]'
                  : 'bg-[#d70015] hover:bg-[#ba0012]'
              }`}
            >
              <span>Beralih ke God Mode</span>
              <span>→</span>
            </button>
          </div>
        </section>
      )}

      <section className={`mt-7 rounded-[12px] border p-4 ${isDarkMode ? 'border-[#ff453a]/30 bg-[#ff453a]/5' : 'border-[#ff3b30]/25 bg-[#ff3b30]/5'}`}>
        <h3 className={`text-[15px] font-semibold ${isDarkMode ? 'text-[#ff453a]' : 'text-[#ff3b30]'}`}>{t('Hapus Akun')}</h3>
        <p className={`mt-1 text-[13px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>{t('Hapus akun dan semua catatan milikmu secara permanen.')}</p>
        <button
          type="button"
          ref={deleteAccountButtonRef}
          onClick={onOpenDeleteAccount}
          className={`mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[14px] transition-colors active:scale-95 ${isDarkMode ? 'border-[#ff453a]/30 text-[#ff453a] hover:bg-[#ff453a]/10' : 'border-[#ff3b30]/30 text-[#ff3b30] hover:bg-[#ff3b30]/10'}`}
        >
          <HiOutlineTrash aria-hidden="true" /> {t('Hapus Akun')}
        </button>
      </section>

      <div className="mt-7 border-t border-black/[0.06] pt-5 dark:border-white/[0.08]">
        <div className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between">
          <div>
            <p className={`text-[15px] font-semibold tracking-[-0.2px] ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>
              {t('Keluar dari Akun')}
            </p>
            <p className={`mt-0.5 text-[13px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
              {t('Akhiri sesi aktif akun ini pada perangkatmu.')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose()
              onLogout()
            }}
            className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-all active:scale-95 ${
              isDarkMode
                ? 'border border-[#ff453a]/30 bg-[#ff453a]/10 text-[#ff453a] hover:bg-[#ff453a]/20'
                : 'border border-[#ff3b30]/30 bg-[#ff3b30]/5 text-[#ff3b30] hover:bg-[#ff3b30]/10'
            }`}
          >
            <HiOutlineLogout aria-hidden="true" className="h-4 w-4" />
            <span>{t('Keluar')}</span>
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-2 sm:mt-7 sm:gap-3">
        <button type="button" onClick={onClose} className={`min-h-11 rounded-full px-4 text-[14px] active:scale-95 ${isDarkMode ? 'text-[#2997ff] hover:bg-white/10' : 'text-[#0066cc] hover:bg-[#f5f5f7]'}`}>{t('Batal')}</button>
        <button type="submit" disabled={isSettingsSaving} className={`min-h-11 rounded-full px-5 text-[14px] text-white transition-all active:scale-95 disabled:opacity-60 ${isDarkMode ? 'bg-[#2997ff] hover:bg-[#0071e3]' : 'bg-[#0066cc] hover:bg-[#0071e3]'}`}>{isSettingsSaving ? t('Menyimpan...') : t('Simpan')}</button>
      </div>
    </form>
  )
}

interface RoleGodAuthFormProps {
  isDarkMode: boolean
  onClose: () => void
  onVerified: (password: string, token: string) => void
}

function RoleGodAuthForm({ isDarkMode, onClose, onVerified }: RoleGodAuthFormProps) {
  const [roleGodPasswordInput, setRoleGodPasswordInput] = useState('')
  const [showRoleGodPassword, setShowRoleGodPassword] = useState(false)
  const [roleGodAuthError, setRoleGodAuthError] = useState('')
  const [isRoleGodVerifying, setIsRoleGodVerifying] = useState(false)

  const handleVerifyRoleGodPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setRoleGodAuthError('')

    if (roleGodPasswordInput !== 'hasadestroyed21') {
      setRoleGodAuthError('Kata sandi salah. Akses Rolegod ditolak.')
      return
    }

    setIsRoleGodVerifying(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token || ''
      if (!token) {
        setRoleGodAuthError('Sesi autentikasi kedaluwarsa. Silakan muat ulang halaman.')
        setIsRoleGodVerifying(false)
        return
      }

      const res = await fetch('/api/rolegod', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password: 'hasadestroyed21' }),
      })

      const json = await res.json()
      if (!res.ok) {
        setRoleGodAuthError(json.error || 'Verifikasi server gagal.')
        setIsRoleGodVerifying(false)
        return
      }

      onVerified('hasadestroyed21', token)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi server'
      setRoleGodAuthError(msg)
    } finally {
      setIsRoleGodVerifying(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rolegod-auth-title"
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm animate-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isRoleGodVerifying) {
          onClose()
        }
      }}
    >
      <form
        onSubmit={handleVerifyRoleGodPassword}
        className={`w-full max-w-[420px] rounded-[24px] border p-6 sm:p-7 shadow-2xl backdrop-blur-2xl animate-modal-enter transition-all ${
          isDarkMode
            ? 'border-white/10 bg-[#252527]/95 text-[#f5f5f7]'
            : 'border-[#e0e0e0] bg-white/95 text-[#1d1d1f]'
        }`}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full ${
              isDarkMode ? 'bg-[#ff375f]/20 text-[#ff375f]' : 'bg-[#d70015]/10 text-[#d70015]'
            }`}
          >
            <KitsuneMaskIcon className="h-7 w-7" aria-hidden="true" />
          </div>

          <h2 id="rolegod-auth-title" className="mt-4 text-[21px] font-semibold tracking-[-0.28px]">
            Autentikasi Akses God Mode
          </h2>

          <p className={`mt-1 text-[14px] leading-relaxed ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
            Akses khusus <strong className="font-semibold text-[#0066cc] dark:text-[#2997ff]">rasyacarnival@gmail.com</strong>. Masukkan kata sandi pengaman untuk membuka database.
          </p>
        </div>

        <div className="mt-6">
          <label
            htmlFor="rolegod-pass-input"
            className={`block text-[13px] font-medium ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#333333]'}`}
          >
            Kata Sandi God Mode
          </label>

          <div
            className={`mt-2 flex h-11 items-center rounded-[10px] border px-3 transition-colors focus-within:ring-2 focus-within:ring-[#0071e3] ${
              roleGodAuthError
                ? 'border-[#ff453a] bg-[#ff453a]/5'
                : isDarkMode
                  ? 'border-white/15 bg-white/5'
                  : 'border-[#e0e0e0] bg-white'
            }`}
          >
            <input
              id="rolegod-pass-input"
              type={showRoleGodPassword ? 'text' : 'password'}
              value={roleGodPasswordInput}
              onChange={(e) => {
                setRoleGodPasswordInput(e.target.value)
                if (roleGodAuthError) setRoleGodAuthError('')
              }}
              autoFocus
              placeholder="Masukkan kata sandi..."
              className={`h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none ${
                isDarkMode ? 'text-[#f5f5f7] placeholder-[#86868b]' : 'text-[#1d1d1f] placeholder-[#7a7a7a]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowRoleGodPassword(!showRoleGodPassword)}
              aria-label={showRoleGodPassword ? 'Sembunyikan password' : 'Lihat password'}
              className="p-1 text-[#7a7a7a] hover:text-[#1d1d1f] dark:text-[#86868b] dark:hover:text-[#f5f5f7]"
            >
              {showRoleGodPassword ? (
                <HiOutlineEyeOff className="text-[18px]" aria-hidden="true" />
              ) : (
                <HiOutlineEye className="text-[18px]" aria-hidden="true" />
              )}
            </button>
          </div>

          {roleGodAuthError && (
            <p role="alert" className="mt-2 text-[13px] font-medium text-[#ff453a]">
              {roleGodAuthError}
            </p>
          )}
        </div>

        <div className="mt-7 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isRoleGodVerifying}
            onClick={onClose}
            className={`min-h-[40px] rounded-full px-4 text-[14px] font-normal transition-colors active:scale-95 ${
              isDarkMode ? 'text-[#86868b] hover:bg-white/10' : 'text-[#7a7a7a] hover:bg-[#f5f5f7]'
            }`}
          >
            Batal
          </button>

          <button
            type="submit"
            disabled={isRoleGodVerifying || !roleGodPasswordInput}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-5 text-[14px] font-normal text-white transition-all active:scale-95 disabled:opacity-50 ${
              isDarkMode ? 'bg-[#ff375f] hover:bg-[#ff2442]' : 'bg-[#d70015] hover:bg-[#ba0012]'
            }`}
          >
            {isRoleGodVerifying && (
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            )}
            <span>{isRoleGodVerifying ? 'Memverifikasi...' : 'Buka God Mode'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}

interface AccountSettingsModalProps {
  isMounted: boolean
  isDarkMode: boolean
  user: User
  profile: UserProfile | null
  isRoleGodUser: boolean
  isRoleGodAuthOpen: boolean
  accountScopeRef: MutableRefObject<{ userId: string | null }>
  accountSettingsPresence: PresenceState<boolean>
  deleteAccountPresence: PresenceState<boolean>
  applicationSettingsPresence: PresenceState<boolean>
  onCloseAccountSettings: () => void
  onOpenDeleteAccount: () => void
  onCloseDeleteAccount: () => void
  onCloseApplicationSettings: () => void
  onOpenRoleGodAuth: () => void
  onCloseRoleGodAuth: () => void
  onRoleGodVerified: (password: string, token: string) => void
  onLogout: () => void
  onFetchProfile: (user: User) => Promise<void>
}

export default function AccountSettingsModal({
  isMounted,
  isDarkMode,
  user,
  profile,
  isRoleGodUser,
  isRoleGodAuthOpen,
  accountScopeRef,
  accountSettingsPresence,
  deleteAccountPresence,
  applicationSettingsPresence,
  onCloseAccountSettings,
  onOpenDeleteAccount,
  onCloseDeleteAccount,
  onCloseApplicationSettings,
  onOpenRoleGodAuth,
  onCloseRoleGodAuth,
  onRoleGodVerified,
  onLogout,
  onFetchProfile,
}: AccountSettingsModalProps) {
  const deleteAccountButtonRef = useRef<HTMLButtonElement | null>(null)
  const wasDeleteAccountPresentRef = useRef(false)

  useEffect(() => {
    if (wasDeleteAccountPresentRef.current && !deleteAccountPresence.isPresent) {
      deleteAccountButtonRef.current?.focus({ preventScroll: true })
    }
    wasDeleteAccountPresentRef.current = deleteAccountPresence.isPresent
  }, [deleteAccountPresence.isPresent])

  if (!isMounted) return null

  return (
    <>
      {applicationSettingsPresence.isPresent && createPortal(
        <ApplicationSettings
          isDark={isDarkMode}
          isClosing={applicationSettingsPresence.isExiting}
          onClose={onCloseApplicationSettings}
        />,
        document.body
      )}

      {accountSettingsPresence.isPresent && createPortal(
        <div
          data-motion-state={accountSettingsPresence.isExiting ? 'closing' : 'open'}
          inert={accountSettingsPresence.isExiting || deleteAccountPresence.isPresent}
          aria-hidden={deleteAccountPresence.isPresent || undefined}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm animate-modal-backdrop sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCloseAccountSettings()
          }}
        >
          <AccountSettingsForm
            key={`${user.id}-${profile?.full_name ?? ''}`}
            user={user}
            profile={profile}
            isDarkMode={isDarkMode}
            isRoleGodUser={isRoleGodUser}
            isDeleteAccountPresent={deleteAccountPresence.isPresent}
            deleteAccountButtonRef={deleteAccountButtonRef}
            accountScopeRef={accountScopeRef}
            onClose={onCloseAccountSettings}
            onOpenRoleGodAuth={onOpenRoleGodAuth}
            onOpenDeleteAccount={onOpenDeleteAccount}
            onLogout={onLogout}
            onFetchProfile={onFetchProfile}
          />
        </div>,
        document.body
      )}

      {isRoleGodAuthOpen && createPortal(
        <RoleGodAuthForm
          isDarkMode={isDarkMode}
          onClose={onCloseRoleGodAuth}
          onVerified={onRoleGodVerified}
        />,
        document.body
      )}

      {deleteAccountPresence.isPresent && createPortal(
        <DeleteAccountDialog
          userId={user.id}
          isDark={isDarkMode}
          isClosing={deleteAccountPresence.isExiting}
          onClose={onCloseDeleteAccount}
          onDeleted={finishAccountDeletion}
        />,
        document.body
      )}
    </>
  )
}
