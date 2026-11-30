'use client'

import { createPortal } from 'react-dom'
import { HiOutlineTrash, HiOutlineX } from 'react-icons/hi'
import { useLanguage } from '@/components/LanguageProvider'
import type { Note, NoteFolder } from '@/lib/types'
import type { ConfirmationState } from '@/lib/useNoteActions'

interface PresenceState<T> {
  isPresent: boolean
  isExiting: boolean
  value: T
}

interface ConfirmationModalsProps {
  isMounted: boolean
  isDarkMode: boolean
  notes: Note[]
  ownedTrashedCount: number
  confirmation: ConfirmationState | null
  confirmationPresence: PresenceState<ConfirmationState | null>
  folderDeletePresence: PresenceState<NoteFolder | null>
  onCancelConfirmation: () => void
  onConfirmDestructiveAction: () => void
  onCancelFolderDelete: () => void
  onDeleteFolder: (folderId: number, deleteContents: boolean) => void
}

export default function ConfirmationModals({
  isMounted,
  isDarkMode,
  notes,
  ownedTrashedCount,
  confirmation,
  confirmationPresence,
  folderDeletePresence,
  onCancelConfirmation,
  onConfirmDestructiveAction,
  onCancelFolderDelete,
  onDeleteFolder,
}: ConfirmationModalsProps) {
  const { t } = useLanguage()

  if (!isMounted) return null

  return (
    <>
      {confirmationPresence.isPresent && confirmationPresence.value && createPortal(
        <div
          data-motion-state={confirmationPresence.isExiting ? 'closing' : 'open'}
          inert={confirmationPresence.isExiting}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 p-2 backdrop-blur-sm animate-modal-backdrop sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCancelConfirmation()
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            aria-describedby="confirmation-description"
            className={`max-h-[90dvh] w-full max-w-[420px] overflow-y-auto rounded-[18px] border p-5 animate-confirm-enter sm:p-7 shadow-2xl backdrop-blur-2xl ${
              isDarkMode
                ? 'border-white/10 bg-[#252527]/95 text-[#f5f5f7]'
                : 'border-[#e0e0e0] bg-white/95 text-[#1d1d1f]'
            }`}
          >
            <div
              className={`mb-5 flex h-11 w-11 items-center justify-center rounded-full text-[21px] font-semibold ${
                confirmationPresence.value.action === 'leave' || confirmationPresence.value.action === 'delete' || confirmationPresence.value.action === 'deleteAll'
                  ? isDarkMode ? 'bg-[#ff453a]/15 text-[#ff453a]' : 'bg-[#ff3b30]/10 text-[#ff3b30]'
                  : isDarkMode ? 'bg-white/10 text-[#2997ff]' : 'bg-[#f5f5f7] text-[#0066cc]'
              }`}
              aria-hidden="true"
            >
              {confirmationPresence.value.action === 'trash' || confirmationPresence.value.action === 'leave' ? (
                <HiOutlineTrash aria-hidden="true" />
              ) : (
                <HiOutlineX aria-hidden="true" />
              )}
            </div>
            <h2
              id="confirmation-title"
              className={`text-[21px] font-semibold leading-[1.2] tracking-[-0.2px] ${
                isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'
              }`}
            >
              {confirmationPresence.value.action === 'trash'
                ? t('Pindahkan ke Tong Sampah?')
                : confirmationPresence.value.action === 'leave'
                  ? t('Hapus dari Beranda?')
                  : confirmationPresence.value.action === 'deleteAll'
                    ? t('Hapus Semua Catatan Permanen?')
                    : t('Hapus Catatan Permanen?')}
            </h2>
            <p
              id="confirmation-description"
              className={`mt-3 text-[17px] leading-[1.47] ${
                isDarkMode ? 'text-[#86868b]' : 'text-[#1d1d1f]'
              }`}
            >
              {confirmationPresence.value.action === 'trash'
                ? t('“{name}” akan dipindahkan ke tong sampah. Kamu masih bisa memulihkannya nanti.', { name: confirmationPresence.value.note?.title || t('Tanpa Judul') })
                : confirmationPresence.value.action === 'leave'
                  ? t('“{name}” adalah catatan bersama. Menghapus catatan ini akan mengeluarkanmu dari kolaborasi dan catatan tidak akan muncul lagi di berandamu.', { name: confirmationPresence.value.note?.title || t('Tanpa Judul') })
                  : confirmationPresence.value.action === 'deleteAll'
                    ? t('{count} catatan milikmu di tong sampah akan dihapus permanen dan tidak dapat dipulihkan.', { count: confirmationPresence.value.count ?? ownedTrashedCount })
                    : t('“{name}” akan dihapus selamanya dan tidak dapat dipulihkan.', { name: confirmationPresence.value.note?.title || t('Tanpa Judul') })}
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2 sm:mt-7 sm:gap-3">
              <button
                type="button"
                autoFocus
                onClick={onCancelConfirmation}
                className={`min-h-11 rounded-full px-[18px] text-[14px] transition-colors active:scale-95 ${
                  isDarkMode ? 'text-[#2997ff] hover:bg-white/10' : 'text-[#0066cc] hover:bg-[#f5f5f7]'
                }`}
              >
                {t('Batal')}
              </button>
              <button
                type="button"
                onClick={onConfirmDestructiveAction}
                disabled={confirmationPresence.isExiting || !confirmation}
                className={`min-h-11 rounded-full px-[20px] text-[14px] text-white transition-all active:scale-95 ${
                  confirmationPresence.value.action === 'leave' || confirmationPresence.value.action === 'delete' || confirmationPresence.value.action === 'deleteAll'
                    ? isDarkMode ? 'bg-[#ff453a] hover:bg-[#d70015]' : 'bg-[#ff3b30] hover:bg-[#d70015]'
                    : isDarkMode ? 'bg-[#2997ff] hover:bg-[#0071e3]' : 'bg-[#0066cc] hover:bg-[#0071e3]'
                }`}
              >
                {confirmationPresence.value.action === 'trash'
                  ? t('Pindahkan')
                  : confirmationPresence.value.action === 'leave'
                    ? t('Hapus Catatan')
                    : confirmationPresence.value.action === 'deleteAll'
                      ? t('Hapus Semua')
                      : t('Hapus Permanen')}
              </button>
            </div>
          </section>
        </div>,
        document.body
      )}

      {folderDeletePresence.isPresent && folderDeletePresence.value && createPortal(
        <div
          data-motion-state={folderDeletePresence.isExiting ? 'closing' : 'open'}
          className="fixed inset-0 z-[140] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm animate-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCancelFolderDelete()
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="folder-delete-title"
            aria-describedby="folder-delete-description"
            className={`w-full max-w-[420px] rounded-[18px] border p-6 animate-modal-enter sm:p-7 shadow-2xl backdrop-blur-2xl ${
              isDarkMode ? 'border-white/10 bg-[#252527]/95 text-[#f5f5f7]' : 'border-[#e0e0e0] bg-white/95 text-[#1d1d1f]'
            }`}
          >
            <div
              className={`mb-5 flex h-11 w-11 items-center justify-center rounded-full text-[21px] font-semibold ${
                isDarkMode ? 'bg-[#ff453a]/15 text-[#ff453a]' : 'bg-[#ff3b30]/10 text-[#ff3b30]'
              }`}
              aria-hidden="true"
            >
              <HiOutlineTrash aria-hidden="true" />
            </div>
            <h2
              id="folder-delete-title"
              className={`text-[20px] font-semibold leading-[1.25] tracking-[-0.2px] ${
                isDarkMode ? 'text-[#f5f5f7]' : 'text-[#1d1d1f]'
              }`}
            >
              {t('Hapus Folder “{name}”?', { name: folderDeletePresence.value.name })}
            </h2>
            {(() => {
              const folderId = folderDeletePresence.value.id
              const notesInFolder = notes.filter((n) => !n.is_trashed && n.folder_id === folderId).length
              return (
                <>
                  <p
                    id="folder-delete-description"
                    className={`mt-3 text-[15px] leading-[1.47] ${
                      isDarkMode ? 'text-[#86868b]' : 'text-[#515154]'
                    }`}
                  >
                    {notesInFolder > 0
                      ? t(
                          'Folder ini berisi {count} catatan. Pilih apakah Anda ingin menghapus folder beserta seluruh catatan di dalamnya, atau hanya menghapus foldernya saja.',
                          { count: notesInFolder }
                        )
                      : t('Folder ini kosong. Apakah Anda yakin ingin menghapus folder ini?')}
                  </p>
                  <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-2.5">
                    <button
                      type="button"
                      autoFocus
                      onClick={onCancelFolderDelete}
                      className={`min-h-10 rounded-full px-4 text-[13px] font-medium transition-colors active:scale-95 ${
                        isDarkMode ? 'text-[#86868b] hover:bg-white/10' : 'text-[#6e6e73] hover:bg-black/5'
                      }`}
                    >
                      {t('Batal')}
                    </button>
                    {notesInFolder > 0 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onDeleteFolder(folderId, false)}
                          disabled={folderDeletePresence.isExiting}
                          className={`min-h-10 rounded-full border px-4 text-[13px] font-medium transition-all active:scale-95 ${
                            isDarkMode
                              ? 'border-white/15 bg-white/5 text-[#f5f5f7] hover:bg-white/10'
                              : 'border-black/10 bg-black/5 text-[#1d1d1f] hover:bg-black/10'
                          }`}
                        >
                          {t('Hapus Foldernya Saja')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteFolder(folderId, true)}
                          disabled={folderDeletePresence.isExiting}
                          className="min-h-10 rounded-full bg-[#ff3b30] hover:bg-[#d70015] px-4 text-[13px] font-medium text-white shadow-sm transition-all active:scale-95"
                        >
                          {t('Hapus Folder & Isinya')}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDeleteFolder(folderId, false)}
                        disabled={folderDeletePresence.isExiting}
                        className="min-h-10 rounded-full bg-[#ff3b30] hover:bg-[#d70015] px-4 text-[13px] font-medium text-white shadow-sm transition-all active:scale-95"
                      >
                        {t('Hapus Folder')}
                      </button>
                    )}
                  </div>
                </>
              )
            })()}
          </section>
        </div>,
        document.body
      )}
    </>
  )
}
