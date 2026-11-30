'use client'

import { useLanguage } from '@/components/LanguageProvider'
import { getAccentSurface } from '@/lib/accent-colors'
import type { Note } from '@/lib/types'
import type { ConfirmationState } from '@/lib/useNoteActions'

interface TrashNotesViewProps {
  isDarkMode: boolean
  ownedTrashedCount: number
  filteredTrashedNotes: Note[]
  onRestoreNote: (note: Note) => void
  onRequestConfirmation: (confirmation: ConfirmationState) => void
}

export default function TrashNotesView({
  isDarkMode,
  ownedTrashedCount,
  filteredTrashedNotes,
  onRestoreNote,
  onRequestConfirmation,
}: TrashNotesViewProps) {
  const { t } = useLanguage()

  return (
    <div key="trash-tab" className="animate-tab-enter">
      {ownedTrashedCount > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px] text-[#7a7a7a]">{t('{count} catatan milikmu di tong sampah', { count: ownedTrashedCount })}</p>
          <button
            type="button"
            onClick={() => onRequestConfirmation({ action: 'deleteAll', count: ownedTrashedCount })}
            className="min-h-11 rounded-full border border-[#0066cc] px-4 text-[14px] text-[#0066cc] transition-colors hover:bg-[#0066cc]/5 active:scale-95"
          >
            {t('Hapus Semua')}
          </button>
        </div>
      )}
      {filteredTrashedNotes.length === 0 ? (
        <div className="text-center py-20 text-[#7a7a7a]">
          <p className="text-[21px] font-semibold mb-2">{t('Tong sampah kosong')}</p>
          <p className="text-[17px]">{t('Tidak ada catatan yang dibuang.')}</p>
        </div>
      ) : (
        <>
          {/* 1. Mobile Trashed List View */}
          <div className="block sm:hidden space-y-4">
            {filteredTrashedNotes.map((note) => (
              <article
                key={note.id}
                data-note-card
                style={{ backgroundColor: getAccentSurface(note.accent_color || '#ffffff', isDarkMode) }}
                className={`flex flex-col justify-between rounded-[18px] border p-5 opacity-80 ${
                  isDarkMode ? 'border-white/10' : 'border-[#e0e0e0]'
                }`}
              >
                <div>
                  <h3 className={`truncate text-[17px] font-semibold ${
                    isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'
                  }`}>
                    {note.title || t('Tanpa Judul')}
                  </h3>
                  <p className={`mt-2 text-[15px] leading-[1.5] line-clamp-3 whitespace-pre-wrap ${
                    isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'
                  }`}>
                    {note.content || t('Gak ada isi teks...')}
                  </p>
                </div>
                <div className={`mt-4 flex items-center justify-between border-t pt-3 text-[12px] ${
                  isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'
                }`}>
                  <span className={isDarkMode ? 'text-[#86868b]' : 'text-[#7a7a7a]'}>{t('Dibuang')}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onRestoreNote(note)}
                      className="font-normal text-[#0066cc] hover:underline active:scale-95"
                    >
                      {t('Pulihkan')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestConfirmation({ action: 'delete', note })}
                      className="font-normal text-[#ff3b30] hover:underline active:scale-95"
                    >
                      {t('Hapus Permanen')}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* 2. Desktop Trashed Grid View */}
          <div className="hidden sm:grid sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {filteredTrashedNotes.map((note, index) => (
              <div
                key={note.id}
                style={{ backgroundColor: getAccentSurface(note.accent_color || '#ffffff', isDarkMode), animationDelay: `${Math.min(index, 7) * 30}ms` }}
                data-note-card
                className="flex min-w-0 flex-col justify-between rounded-[18px] border border-[#e0e0e0] bg-[#ffffff] p-5 opacity-80 sm:p-6"
              >
                <div>
                  <h3 className="text-[17px] font-semibold text-[#1d1d1f] mb-2 line-clamp-1">
                    {note.title || t('Tanpa Judul')}
                  </h3>
                  <p className="text-[17px] text-[#7a7a7a] line-clamp-3 mb-4">
                    {note.content}
                  </p>
                </div>

                <div className="flex flex-col gap-2 border-t border-[#f0f0f0] pt-3 text-[12px] sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-[#7a7a7a]">{t('Dibuang')}</span>
                  <div className="flex flex-wrap gap-x-2 gap-y-1 self-end sm:self-auto sm:gap-3">
                    <button
                      type="button"
                      onClick={() => onRestoreNote(note)}
                      className="min-h-11 px-2 font-normal text-[#0066cc] hover:underline active:scale-95"
                    >
                      {t('Pulihkan')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestConfirmation({ action: 'delete', note })}
                      className="min-h-11 px-2 font-normal text-[#0066cc] hover:underline active:scale-95"
                    >
                      {t('Hapus Permanen')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
