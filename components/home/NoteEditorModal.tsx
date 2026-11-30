'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HiOutlineCheck, HiOutlineChevronDown, HiOutlineFolder, HiOutlinePlus, HiOutlineX } from 'react-icons/hi'
import CollaboratorSection from '@/components/home/CollaboratorSection'
import { useLanguage } from '@/components/LanguageProvider'
import { formatDate, getAccentSurface, getHomeColorOptions } from '@/lib/accent-colors'
import { supabase } from '@/lib/supabaseClient'
import { useAnimatedPresence } from '@/lib/useAnimatedPresence'
import type { Note, NoteFolder, NotePerson } from '@/lib/types'

interface NoteEditorModalProps {
  isMounted: boolean
  isFormOpen: boolean
  isFormClosing: boolean
  isDarkMode: boolean
  isPremium: boolean
  activeTab: 'notes' | 'trash'
  currentUserId: string
  editingNoteId: number | null
  isNoteDeleted: boolean
  currentNote: Note | undefined
  title: string
  content: string
  accentColor: string
  selectedFolderId: string
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  folders: NoteFolder[]
  isFolderMenuOpen: boolean
  noteMembers: NotePerson[]
  onlineMembers: NotePerson[]
  inviteEmail: string
  sharingMessage: string
  onChangeTitle: (value: string) => void
  onChangeContent: (value: string) => void
  onChangeAccentColor: (value: string) => void
  onSelectFolder: (folderId: string) => void
  onRefreshFolders: (userId: string) => Promise<void>
  onSetIsFolderMenuOpen: (value: boolean | ((prev: boolean) => boolean)) => void
  onCloseFilterFolderMenu: () => void
  onChangeInviteEmail: (value: string) => void
  onInviteCollaborator: () => void
  onRemoveCollaborator: (userId: string) => void
  onSubmit: (event: React.FormEvent) => void
  onClose: () => void
}

export default function NoteEditorModal({
  isMounted,
  isFormOpen,
  isFormClosing,
  isDarkMode,
  isPremium,
  activeTab,
  currentUserId,
  editingNoteId,
  isNoteDeleted,
  currentNote,
  title,
  content,
  accentColor,
  selectedFolderId,
  saveStatus,
  folders,
  isFolderMenuOpen,
  noteMembers,
  onlineMembers,
  inviteEmail,
  sharingMessage,
  onChangeTitle,
  onChangeContent,
  onChangeAccentColor,
  onSelectFolder,
  onRefreshFolders,
  onSetIsFolderMenuOpen,
  onCloseFilterFolderMenu,
  onChangeInviteEmail,
  onInviteCollaborator,
  onRemoveCollaborator,
  onSubmit,
  onClose,
}: NoteEditorModalProps) {
  const { locale, t } = useLanguage()
  const noteTitleInputRef = useRef<HTMLInputElement>(null)
  const folderPickerButtonRef = useRef<HTMLButtonElement>(null)
  const folderMenuRef = useRef<HTMLDivElement>(null)
  const [folderMenuPosition, setFolderMenuPosition] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)
  const [isCreatingInlineFolder, setIsCreatingInlineFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [isSavingFolder, setIsSavingFolder] = useState(false)
  const folderMenuPresence = useAnimatedPresence(isFolderMenuOpen)
  const colorOptions = getHomeColorOptions(t)

  const updateFolderMenuPosition = () => {
    const button = folderPickerButtonRef.current
    if (!button) return
    const bounds = button.getBoundingClientRect()
    const width = Math.min(Math.max(bounds.width, 230), window.innerWidth - 24)
    const left = Math.max(12, Math.min(bounds.left, window.innerWidth - width - 12))
    const availableAbove = bounds.top - 20
    const availableBelow = window.innerHeight - bounds.bottom - 20
    const opensAbove = availableAbove >= Math.min(240, availableBelow)
    const maxHeight = Math.max(120, Math.min(260, opensAbove ? availableAbove - 8 : availableBelow - 8))
    const top = opensAbove
      ? Math.max(12, bounds.top - maxHeight - 8)
      : Math.min(bounds.bottom + 8, window.innerHeight - maxHeight - 12)
    setFolderMenuPosition({ top, left, width, maxHeight })
  }

  useEffect(() => {
    if (!isFolderMenuOpen) return
    updateFolderMenuPosition()
    const handleOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node
      if (!folderMenuRef.current?.contains(target) && !folderPickerButtonRef.current?.contains(target)) {
        onSetIsFolderMenuOpen(false)
        setIsCreatingInlineFolder(false)
        onCloseFilterFolderMenu()
      }
    }
    const handlePositionChange = () => updateFolderMenuPosition()
    document.addEventListener('pointerdown', handleOutsideClick)
    window.addEventListener('resize', handlePositionChange)
    window.addEventListener('scroll', handlePositionChange, true)
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
      window.removeEventListener('resize', handlePositionChange)
      window.removeEventListener('scroll', handlePositionChange, true)
    }
  }, [isFolderMenuOpen, onCloseFilterFolderMenu, onSetIsFolderMenuOpen])

  useEffect(() => {
    if (isFormOpen && editingNoteId !== null) {
      noteTitleInputRef.current?.setSelectionRange(0, 0)
      noteTitleInputRef.current?.scrollTo({ left: 0 })
    }
  }, [editingNoteId, isFormOpen, t])

  const handleCreateInlineFolder = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const trimmed = newFolderName.trim()
    if (!trimmed || isSavingFolder) return
    setIsSavingFolder(true)
    try {
      const { data, error } = await supabase
        .from('note_folders')
        .insert({ user_id: currentUserId, name: trimmed })
        .select('id')
        .maybeSingle()
      if (!error) {
        await onRefreshFolders(currentUserId)
        if (data?.id) {
          onSelectFolder(String(data.id))
        }
        setNewFolderName('')
        setIsCreatingInlineFolder(false)
        onSetIsFolderMenuOpen(false)
      }
    } finally {
      setIsSavingFolder(false)
    }
  }

  const isOwner = editingNoteId === null || currentNote?.user_id === currentUserId
  const showCollaboratorSection = (isPremium || currentNote?.user_id !== currentUserId) && editingNoteId !== null
  const canManageFolder = isPremium && isOwner

  return (
    <>
      {isMounted && isFormOpen && !isNoteDeleted && activeTab === 'notes' && createPortal(
        <div
          inert={isFormClosing}
          className={`fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-2 backdrop-blur-sm sm:p-4 ${isFormClosing ? 'animate-modal-backdrop-exit' : 'animate-modal-backdrop'}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose()
          }}
        >
          {/* Portals need their own theme scope outside the dashboard DOM tree. */}
          <div className={`contents ${isDarkMode ? 'theme-dark' : ''}`}>
            <form
              onSubmit={onSubmit}
              style={{ backgroundColor: getAccentSurface(accentColor, isDarkMode) }}
              data-note-editor
              role="dialog"
              aria-modal="true"
              aria-labelledby="note-editor-title"
              className={`max-h-[90dvh] w-full max-w-[680px] overscroll-contain overflow-y-auto rounded-[18px] border border-[#e0e0e0] p-4 sm:max-h-[min(82vh,760px)] sm:p-8 ${isFormClosing ? 'animate-modal-exit' : 'animate-modal-enter'}`}
            >
              <div className="mb-4 flex items-start justify-between gap-3 sm:mb-6 sm:gap-4">
                <div className="min-w-0 flex-1">
                  <input
                    ref={noteTitleInputRef}
                    id="note-editor-title"
                    aria-label={t('Judul catatan')}
                    autoFocus={editingNoteId === null}
                    type="text"
                    placeholder={editingNoteId ? t('Tanpa Judul') : t('Buat Catatan Baru')}
                    value={title}
                    onChange={(event) => onChangeTitle(event.target.value)}
                    className="w-full min-w-0 bg-transparent text-[21px] font-semibold leading-[1.2] text-[#1d1d1f] outline-none placeholder:text-[#7a7a7a] focus-visible:ring-2 focus-visible:ring-[#0071e3]"
                  />
                  {editingNoteId !== null && currentNote && (
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#7a7a7a]">
                      <span>{t('Dibuat: {date}', { date: formatDate(currentNote.created_at, locale) })}</span>
                      <span>·</span>
                      <span>{t('Edit: {date}', { date: formatDate(currentNote.updated_at || currentNote.created_at, locale) })}</span>
                    </div>
                  )}
                  <p aria-live="polite" className="mt-2 min-h-5 text-[12px] text-[#7a7a7a]">
                    {saveStatus === 'saving' && t('Menyimpan...')}
                    {saveStatus === 'saved' && <><HiOutlineCheck aria-hidden="true" className="mr-1 inline-block align-middle" />{t('Autosave complete')}</>}
                    {saveStatus === 'error' && t('Gagal menyimpan. Periksa koneksi lalu coba lagi.')}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={t('Tutup editor')}
                  onClick={onClose}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[24px] text-[#7a7a7a] transition-colors hover:bg-black/5 active:scale-95"
                >
                  <HiOutlineX aria-hidden="true" />
                </button>
              </div>

              <textarea
                aria-label={t('Isi catatan')}
                placeholder={t('Tulis isi catatan di sini...')}
                value={content}
                onChange={(e) => onChangeContent(e.target.value)}
                rows={10}
                className="mb-5 min-h-[180px] w-full resize-y bg-transparent text-[17px] leading-[1.47] text-[#1d1d1f] focus:outline-none sm:mb-6 sm:min-h-[240px]"
              />

              {showCollaboratorSection && (
                <CollaboratorSection
                  currentUserId={currentUserId}
                  isOwner={isOwner}
                  isDarkMode={isDarkMode}
                  noteMembers={noteMembers}
                  onlineMembers={onlineMembers}
                  inviteEmail={inviteEmail}
                  sharingMessage={sharingMessage}
                  onChangeInviteEmail={onChangeInviteEmail}
                  onInviteCollaborator={onInviteCollaborator}
                  onRemoveCollaborator={onRemoveCollaborator}
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f0f0] pt-4 sm:gap-4 sm:pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[12px] text-[#7a7a7a]">{t('Aksen warna')}</span>
                  {colorOptions.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      aria-label={color.label}
                      aria-pressed={accentColor === color.value}
                      onClick={() => onChangeAccentColor(color.value)}
                      style={{ backgroundColor: getAccentSurface(color.value, isDarkMode) }}
                      className={`h-7 w-7 rounded-full border border-black/10 transition-transform active:scale-95 ${
                        accentColor === color.value
                          ? `ring-2 ring-[#0066cc] ring-offset-2 ${isDarkMode ? 'ring-offset-[#252527]' : 'ring-offset-white'}`
                          : ''
                      }`}
                    />
                  ))}
                </div>

                {canManageFolder && (
                  <div className="flex items-center gap-2 text-[12px] text-[#7a7a7a]">
                    <span>{t('Folder')}</span>
                    <div className="relative">
                      <button
                        ref={folderPickerButtonRef}
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={isFolderMenuOpen}
                        onClick={() => {
                          if (!isFolderMenuOpen) updateFolderMenuPosition()
                          setIsCreatingInlineFolder(false)
                          onSetIsFolderMenuOpen((open) => !open)
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            updateFolderMenuPosition()
                            setIsCreatingInlineFolder(false)
                            onSetIsFolderMenuOpen(true)
                          }
                        }}
                        className={`flex h-11 max-w-[min(56vw,240px)] min-w-[140px] items-center justify-between gap-3 rounded-full border px-4 text-left text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3] ${
                          isDarkMode
                            ? 'border-[#454549] bg-[#252527] text-[#f5f5f7] hover:bg-[#303033]'
                            : 'border-[#e0e0e0] bg-white text-[#1d1d1f] hover:bg-[#fafafc]'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <HiOutlineFolder className="h-4 w-4 shrink-0 text-[#0066cc]" aria-hidden="true" />
                          <span className="truncate">{folders.find((folder) => String(folder.id) === selectedFolderId)?.name ?? t('Tanpa folder')}</span>
                        </span>
                        <span aria-hidden="true" className={`text-[11px] shrink-0 transition-transform ${isFolderMenuOpen ? 'rotate-180' : ''}`}>
                          <HiOutlineChevronDown aria-hidden="true" />
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-11 rounded-full px-4 text-[14px] text-[#7a7a7a] transition-colors hover:bg-black/5 active:scale-95"
                  >
                    {t('Tutup')}
                  </button>
                  <button
                    type="submit"
                    className="min-h-11 rounded-full bg-[#0066cc] px-[22px] text-[14px] text-white transition-all hover:bg-[#0071e3] active:scale-95"
                  >
                    {t('Simpan')}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Folder Picker Listbox Portal (z-[160] so it renders ABOVE the z-[120] Note Editor Modal!) */}
      {isMounted && folderMenuPresence.isPresent && folderMenuPosition && createPortal(
        <div
          role="listbox"
          aria-label={t('Pilih folder catatan')}
          data-folder-listbox
          data-motion-state={folderMenuPresence.isExiting ? 'closing' : 'open'}
          data-motion-kind="popover"
          inert={folderMenuPresence.isExiting}
          ref={folderMenuRef}
          style={{
            top: folderMenuPosition.top,
            left: folderMenuPosition.left,
            width: folderMenuPosition.width,
            maxHeight: folderMenuPosition.maxHeight,
          }}
          className={`motion-popover fixed z-[160] overflow-y-auto rounded-[14px] border p-1.5 shadow-2xl backdrop-blur-xl ${
            isDarkMode
              ? 'border-[#454549] bg-[#252527]/95 text-[#f5f5f7] shadow-[0_12px_36px_rgba(0,0,0,0.6)]'
              : 'border-[#e0e0e0] bg-white/95 text-[#1d1d1f] shadow-[0_12px_36px_rgba(0,0,0,0.18)]'
          }`}
        >
          {[{ id: '', name: t('Tanpa folder') }, ...folders.map((folder) => ({ id: String(folder.id), name: folder.name }))].map((folder) => {
            const isSelected = selectedFolderId === folder.id
            return (
              <button
                key={folder.id || 'no-folder'}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelectFolder(folder.id)
                  onSetIsFolderMenuOpen(false)
                  setIsCreatingInlineFolder(false)
                  onCloseFilterFolderMenu()
                }}
                className={`flex min-h-9 w-full items-center justify-between gap-2 rounded-[9px] px-3 py-1.5 text-left text-[13px] transition-colors ${
                  isSelected
                    ? isDarkMode ? 'bg-[#303033] font-medium text-[#2997ff]' : 'bg-[#f5f5f7] font-medium text-[#0066cc]'
                    : isDarkMode ? 'text-[#f5f5f7] hover:bg-[#303033]' : 'text-[#1d1d1f] hover:bg-[#f5f5f7]'
                }`}
              >
                <span className="truncate">{folder.name}</span>
                {isSelected && <HiOutlineCheck className="h-4 w-4 shrink-0 text-[#0066cc]" aria-hidden="true" />}
              </button>
            )
          })}

          <div className={`my-1 h-px ${isDarkMode ? 'bg-white/10' : 'bg-black/5'}`} />

          {isCreatingInlineFolder ? (
            <form onSubmit={handleCreateInlineFolder} className="p-1">
              <input
                autoFocus
                required
                maxLength={80}
                aria-label={t('Nama folder baru')}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder={t('Nama folder')}
                style={{ color: isDarkMode ? '#f5f5f7' : '#1d1d1f' }}
                className={`h-8 w-full rounded-[8px] border px-2.5 text-[12px] outline-none focus-visible:ring-1 focus-visible:ring-[#0071e3] ${
                  isDarkMode
                    ? 'border-white/15 bg-[#1d1d1f] text-[#f5f5f7] placeholder:text-[#9b9ba1]'
                    : 'border-[#e0e0e0] bg-white text-[#1d1d1f] placeholder:text-[#7a7a7a]'
                }`}
              />
              <div className="mt-1.5 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingInlineFolder(false)
                    setNewFolderName('')
                  }}
                  className={`px-2 py-1 text-[11px] active:scale-95 ${isDarkMode ? 'text-[#b3b3b8]' : 'text-[#7a7a7a]'}`}
                >
                  {t('Batal')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingFolder}
                  className="rounded-full bg-[#0066cc] px-2.5 py-1 text-[11px] font-medium text-white active:scale-95 disabled:opacity-50"
                >
                  {t('Buat')}
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsCreatingInlineFolder(true)}
              className="flex w-full items-center gap-1.5 rounded-[9px] px-3 py-2 text-left text-[12px] font-medium text-[#0066cc] hover:bg-[#0066cc]/10 active:scale-[0.98]"
            >
              <HiOutlinePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('Buat folder baru')}</span>
            </button>
          )}
        </div>,
        document.body
      )}
    </>
  )
}
