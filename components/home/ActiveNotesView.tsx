'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { BsPin, BsPinFill } from 'react-icons/bs'
import { HiOutlineTrash } from 'react-icons/hi'
import DeletedNoteCard from '@/components/DeletedNoteCard'
import { useLanguage } from '@/components/LanguageProvider'
import { formatDateOnly, formatNoteDate, getAccentSurface } from '@/lib/accent-colors'
import type { DeletedNoteNotice, Note, NoteFolder, NotePerson } from '@/lib/types'
import type { ConfirmationState } from '@/lib/useNoteActions'

interface ActiveNotesViewProps {
  user: User
  isDarkMode: boolean
  isPremium: boolean
  folders: NoteFolder[]
  filteredActiveNotes: Note[]
  deletionNotices: DeletedNoteNotice[]
  notePeopleById: Record<number, NotePerson[]>
  pinAnimation: { id: number; pinning: boolean } | null
  onDismissNotice: (notice: DeletedNoteNotice) => void
  onNoteCardClick: (note: Note) => void
  onTogglePin: (note: Note) => void
  onRequestConfirmation: (confirmation: ConfirmationState) => void
}

export default function ActiveNotesView({
  user,
  isDarkMode,
  isPremium,
  folders,
  filteredActiveNotes,
  deletionNotices,
  notePeopleById,
  pinAnimation,
  onDismissNotice,
  onNoteCardClick,
  onTogglePin,
  onRequestConfirmation,
}: ActiveNotesViewProps) {
  const router = useRouter()
  const { locale, t } = useLanguage()

  return (
    <div key="notes-tab" className="animate-tab-enter">
      {deletionNotices.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {deletionNotices.map((notice) => (
            <DeletedNoteCard key={notice.id} notice={notice} isDark={isDarkMode} onDismiss={onDismissNotice} />
          ))}
        </div>
      )}

      {filteredActiveNotes.length === 0 && deletionNotices.length === 0 ? (
        <div className="text-center py-20 text-[#7a7a7a]">
          <p className="text-[21px] font-semibold mb-2">{t('Belum ada catatan')}</p>
          <p className="text-[17px]">{t('Klik "{button}" di kanan bawah untuk mulai menulis.', { button: t('New Notes') })}</p>
        </div>
      ) : (
        <>
          {/* 1. Mobile List View (Spacious Apple Cards) */}
          <div className="block sm:hidden space-y-4">
            {filteredActiveNotes.map((note) => {
              const folder = isPremium ? folders.find((f) => f.id === note.folder_id) : null
              const isOwned = note.user_id === user.id
              const displayedCollaborators = (notePeopleById[note.id] ?? []).filter((person) => person.user_id !== user.id)
              const showCollaborators = isOwned ? displayedCollaborators.length > 0 : true

              return (
                <article
                  key={note.id}
                  style={{ backgroundColor: getAccentSurface(note.accent_color || '#ffffff', isDarkMode) }}
                  data-note-card
                  role="button"
                  tabIndex={0}
                  aria-label={t('Buka catatan {name}', { name: note.title || t('Tanpa Judul') })}
                  onPointerDown={() => {
                    if (typeof window !== 'undefined' && window.innerWidth < 768) {
                      router.prefetch(`/notes/${note.id}`)
                    }
                  }}
                  onClick={() => onNoteCardClick(note)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onNoteCardClick(note)
                    }
                  }}
                  className={`group flex flex-col justify-between rounded-[18px] border p-5 cursor-pointer active:scale-[0.98] transition-all duration-150 ${
                    isDarkMode ? 'border-white/10' : 'border-[#e0e0e0]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className={`min-w-0 flex-1 truncate text-[17px] font-semibold tracking-[-0.374px] ${
                        isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'
                      }`}>
                        {note.title || t('Tanpa Judul')}
                      </h3>
                      {isOwned ? (
                        <button
                          type="button"
                          aria-label={note.is_pinned ? t('Lepas pin catatan') : t('Pin catatan')}
                          title={note.is_pinned ? t('Lepas pin catatan') : t('Pin catatan')}
                          onClick={(event) => {
                            event.stopPropagation()
                            onTogglePin(note)
                          }}
                          className={`shrink-0 -mr-1 -mt-1 flex h-8 w-8 items-center justify-center rounded-full transition-transform active:scale-90 ${
                            note.is_pinned
                              ? 'text-[#0066cc]'
                              : isDarkMode
                                ? 'text-[#86868b] hover:text-[#f5f5f7]'
                                : 'text-[#7a7a7a] hover:text-[#1d1d1f]'
                          } ${pinAnimation?.id === note.id ? (pinAnimation.pinning ? 'animate-pin-on' : 'animate-pin-off') : ''}`}
                        >
                          {note.is_pinned ? (
                            <BsPinFill aria-hidden="true" className="h-4 w-4" />
                          ) : (
                            <BsPin aria-hidden="true" className="h-4 w-4" />
                          )}
                        </button>
                      ) : (
                        note.is_pinned ? (
                          <span className="shrink-0 text-[#0066cc] text-[14px] pt-0.5" title={t('Disematkan')}>
                            <BsPinFill aria-hidden="true" />
                          </span>
                        ) : null
                      )}
                    </div>

                    <p className={`text-[15px] leading-[1.5] line-clamp-3 whitespace-pre-wrap ${
                      isDarkMode ? 'text-[#f5f5f7]/75' : 'text-[#1d1d1f]/75'
                    }`}>
                      {note.content || t('Gak ada isi teks...')}
                    </p>
                  </div>

                  <div className={`mt-4 flex items-center justify-between border-t pt-3 text-[12px] ${
                    isDarkMode ? 'border-white/[0.08] text-[#86868b]' : 'border-black/[0.06] text-[#7a7a7a]'
                  }`}>
                    <div className="flex items-center gap-1.5 truncate">
                      {folder && (
                        <>
                          <span className={`font-medium ${isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'}`}>{folder.name}</span>
                          <span>·</span>
                        </>
                      )}
                      <span>{formatNoteDate(note.updated_at || note.created_at, locale, t)}</span>

                      {showCollaborators && !(displayedCollaborators.length === 0 && isOwned) && (
                        <div className="ml-2 flex -space-x-1" aria-label={isOwned ? t('Kolaborator') : t('Dibagikan')}>
                          {displayedCollaborators.slice(0, 3).map((person) => (
                            <span
                              key={person.user_id}
                              title={person.full_name || (isOwned ? t('Kolaborator') : t('Pemilik catatan'))}
                              className={`flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border text-[9px] ${
                                isDarkMode ? 'border-[#1d1d1f] bg-[#252527] text-[#f5f5f7]' : 'border-white bg-[#f5f5f7] text-[#1d1d1f]'
                              }`}
                            >
                              {person.avatar_url ? (
                                <Image src={person.avatar_url} alt="" width={20} height={20} unoptimized className="h-full w-full object-cover" />
                              ) : (
                                (person.full_name || '?').slice(0, 1).toUpperCase()
                              )}
                            </span>
                          ))}
                          {displayedCollaborators.length > 3 && (
                            <span className={`flex h-5 min-w-5 items-center justify-center rounded-full border px-1 text-[8px] ${
                              isDarkMode ? 'border-[#1d1d1f] bg-[#252527] text-[#f5f5f7]' : 'border-white bg-[#f5f5f7] text-[#1d1d1f]'
                            }`}>
                              +{displayedCollaborators.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={isOwned ? t('Buang') : t('Hapus dari beranda')}
                        title={isOwned ? t('Buang') : t('Hapus dari beranda')}
                        onClick={(event) => {
                          event.stopPropagation()
                          onRequestConfirmation({ action: isOwned ? 'trash' : 'leave', note })
                        }}
                        className={`flex h-8 w-8 items-center justify-center rounded-full active:scale-95 transition-all ${
                          isDarkMode
                            ? 'text-[#86868b] hover:text-[#ff453a] hover:bg-white/10'
                            : 'text-[#7a7a7a] hover:text-[#ff3b30] hover:bg-black/5'
                        }`}
                      >
                        <HiOutlineTrash aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          {/* 2. Desktop Grid View */}
          <div className="hidden sm:grid sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {filteredActiveNotes.map((note, index) => {
              const isOwned = note.user_id === user.id
              const displayedCollaborators = (notePeopleById[note.id] ?? []).filter((person) => person.user_id !== user.id)
              const showCollaborators = isOwned ? displayedCollaborators.length > 0 : true

              return (
                <article
                  key={note.id}
                  style={{ backgroundColor: getAccentSurface(note.accent_color || '#ffffff', isDarkMode), animationDelay: `${Math.min(index, 7) * 30}ms` }}
                  data-note-card
                  role="button"
                  tabIndex={0}
                  aria-label={t('Buka catatan {name}', { name: note.title || t('Tanpa Judul') })}
                  onClick={() => onNoteCardClick(note)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onNoteCardClick(note)
                    }
                  }}
                  className="relative group flex min-w-0 cursor-pointer flex-col justify-between rounded-[18px] border border-[#e0e0e0] p-5 transition-all duration-200 hover:border-[#0066cc]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3] sm:p-6"
                >
                  <div>
                    <div className="flex items-start justify-between mb-2 gap-2">
                      <h3 className="min-w-0 flex-1 truncate text-[17px] font-semibold text-[#1d1d1f] tracking-[-0.374px]">
                        {note.title || t('Tanpa Judul')}
                      </h3>
                      {isOwned && (
                        <button
                          aria-label={note.is_pinned ? t('Lepas pin catatan') : t('Pin catatan')}
                          onClick={(event) => {
                            event.stopPropagation()
                            onTogglePin(note)
                          }}
                          className={`min-h-11 px-3 py-1 rounded-full text-xs transition-all ${
                            note.is_pinned
                              ? 'bg-[#0066cc] text-white'
                              : 'bg-black/5 text-[#7a7a7a] sm:opacity-0 sm:group-hover:opacity-100'
                          } ${pinAnimation?.id === note.id ? (pinAnimation.pinning ? 'animate-pin-on' : 'animate-pin-off') : ''}`}
                        >
                          <span aria-hidden="true" className="mr-1 inline-block">{note.is_pinned ? <BsPinFill aria-hidden="true" /> : <BsPin aria-hidden="true" />}</span>
                          {note.is_pinned ? t('Disematkan') : t('Sematkan')}
                        </button>
                      )}
                    </div>

                    <p className="text-[17px] text-[#1d1d1f]/80 leading-[1.47] line-clamp-4 mb-6 whitespace-pre-wrap">
                      {note.content || t('Gak ada isi teks...')}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 border-t border-black/5 dark:border-white/10 pt-3 text-[12px] text-[#7a7a7a] dark:text-[#86868b] sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <span>{t('Edit: {date}', { date: formatDateOnly(note.updated_at || note.created_at, locale) })}</span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      {showCollaborators && !(displayedCollaborators.length === 0 && isOwned) && (
                        <div className="flex items-center gap-1.5 mr-1">
                          <span className={`text-[12px] ${isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}`}>
                            {isOwned ? t('Kolaborator') : t('Dibagikan')}
                          </span>
                          <div
                            className="flex items-center pl-1"
                            aria-label={
                              !isOwned
                                ? t('Dibagikan oleh {name}', { name: displayedCollaborators.map((person) => person.full_name || t('pengguna')).join(', ') || t('pemilik catatan') })
                                : t('Kolaborator catatan')
                            }
                          >
                            {displayedCollaborators.slice(0, 4).map((person) => (
                              <span
                                key={person.user_id}
                                title={person.full_name || (isOwned ? t('Kolaborator') : t('Pengguna note'))}
                                className={`-ml-1 flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border-2 text-[10px] first:ml-0 shadow-sm ${
                                  isDarkMode
                                    ? 'border-[#252527] bg-[#3a3a3c] text-[#f5f5f7]'
                                    : 'border-white bg-[#f5f5f7] text-[#1d1d1f]'
                                }`}
                              >
                                {person.avatar_url
                                  ? <Image src={person.avatar_url} alt={person.full_name || t('Foto profil')} width={28} height={28} unoptimized className="h-full w-full object-cover" />
                                  : (person.full_name || '?').slice(0, 1).toUpperCase()}
                              </span>
                            ))}
                            {displayedCollaborators.length > 4 && (
                              <span className={`-ml-1 flex h-7 min-w-7 items-center justify-center rounded-full border-2 px-1 text-[9px] shadow-sm ${
                                isDarkMode
                                  ? 'border-[#252527] bg-[#3a3a3c] text-[#f5f5f7]'
                                  : 'border-white bg-[#f5f5f7] text-[#1d1d1f]'
                              }`}>
                                +{displayedCollaborators.length - 4}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        aria-label={isOwned ? t('Buang') : t('Hapus dari beranda')}
                        title={isOwned ? t('Buang') : t('Hapus dari beranda')}
                        onClick={(event) => {
                          event.stopPropagation()
                          onRequestConfirmation({ action: isOwned ? 'trash' : 'leave', note })
                        }}
                        className={`flex h-8 w-8 items-center justify-center rounded-full transition-all active:scale-95 ${
                          isDarkMode
                            ? 'text-[#86868b] hover:text-[#ff453a] hover:bg-white/10'
                            : 'text-[#7a7a7a] hover:text-[#ff3b30] hover:bg-black/5'
                        }`}
                      >
                        <HiOutlineTrash aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
