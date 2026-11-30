  'use client'

  import Image from 'next/image'
  import { HiOutlineX } from 'react-icons/hi'
  import { useLanguage } from '@/components/LanguageProvider'
  import type { NotePerson } from '@/lib/types'

  interface CollaboratorSectionProps {
    currentUserId: string
    isOwner: boolean
    noteMembers: NotePerson[]
    onlineMembers: NotePerson[]
    inviteEmail: string
    sharingMessage: string
    onChangeInviteEmail: (value: string) => void
    onInviteCollaborator: () => void
    onRemoveCollaborator: (userId: string) => void
  }

  export default function CollaboratorSection({
    currentUserId,
    isOwner,
    noteMembers,
    onlineMembers,
    inviteEmail,
    sharingMessage,
    onChangeInviteEmail,
    onInviteCollaborator,
    onRemoveCollaborator,
  }: CollaboratorSectionProps) {
    const { t } = useLanguage()

    const uniquePeople = [...noteMembers, ...onlineMembers].filter(
      (person, index, people) => people.findIndex((item) => item.user_id === person.user_id) === index
    )

    return (
      <section className="mb-6 border-t border-[#f0f0f0] pt-5" aria-label={t('Kolaborator catatan')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[14px] font-semibold text-[#1d1d1f]">
              {isOwner
                ? t('Akses bersama')
                : t('Notes ini adalah shared dari pembuat kolaborasi')}
            </h3>
            <p className="mt-1 text-[12px] text-[#7a7a7a]">
              {onlineMembers.length
                ? t('{count} lainnya sedang membuka catatan', { count: onlineMembers.length })
                : t('Tidak ada kolaborator lain yang sedang aktif')}
            </p>
          </div>
          <div className="flex -space-x-2" aria-label={t('Pengguna yang mengakses catatan')}>
            {uniquePeople.map((person) => (
              <span
                key={person.user_id}
                title={person.full_name || person.user_id}
                className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#f5f5f7] text-[11px] text-[#1d1d1f]"
              >
                {person.avatar_url ? (
                  <Image src={person.avatar_url} alt="" width={32} height={32} unoptimized className="h-full w-full object-cover" />
                ) : (
                  (person.full_name || '?').slice(0, 1).toUpperCase()
                )}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {noteMembers.filter((person) => person.user_id !== currentUserId).map((person) => (
            <span
              key={person.user_id}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] py-1.5 pl-3 pr-2 text-[12px] text-[#333333] border border-[#e5e5ea]"
            >
              <span>{person.full_name || t('Kolaborator')}</span>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => onRemoveCollaborator(person.user_id)}
                  title={t('Hapus kolaborator')}
                  aria-label={t('Hapus kolaborator {name}', { name: person.full_name || t('Kolaborator') })}
                  className="flex h-4 w-4 items-center justify-center rounded-full text-[#86868b] hover:bg-black/10 hover:text-[#ff3b30] active:scale-90 transition-all"
                >
                  <HiOutlineX className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </span>
          ))}
        </div>

        {isOwner && (
          <div className="mt-4 flex flex-wrap gap-2">
            <input
              type="email"
              aria-label={t('Email kolaborator')}
              placeholder={t('Email akun Notes')}
              value={inviteEmail}
              onChange={(event) => onChangeInviteEmail(event.target.value)}
              className="h-11 min-w-0 flex-1 rounded-full border border-[#e0e0e0] bg-white px-4 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
            />
            <button
              type="button"
              onClick={onInviteCollaborator}
              className="min-h-11 rounded-full bg-[#0066cc] px-4 text-[14px] text-white active:scale-95"
            >
              {t('Undang')}
            </button>
          </div>
        )}

        {sharingMessage && <p aria-live="polite" className="mt-2 text-[12px] text-[#7a7a7a]">{sharingMessage}</p>}
      </section>
    )
  }
