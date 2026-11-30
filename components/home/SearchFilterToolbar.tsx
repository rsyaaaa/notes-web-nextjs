'use client'

import {
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineFolder,
  HiOutlinePlus,
  HiOutlineSearch,
  HiOutlineTrash,
  HiOutlineX,
} from 'react-icons/hi'
import { useLanguage } from '@/components/LanguageProvider'
import type { NoteFolder } from '@/lib/types'

interface SearchFilterToolbarProps {
  activeTab: 'notes' | 'trash'
  isPremium: boolean
  isDarkMode: boolean
  folders: NoteFolder[]
  folderFilter: string
  isFilterFolderOpen: boolean
  isCreatingFolder: boolean
  folderName: string
  searchQuery: string
  sortOrder: 'newest' | 'oldest'
  onSetFolderFilter: (filter: string) => void
  onSetIsFilterFolderOpen: (value: boolean | ((prev: boolean) => boolean)) => void
  onSetIsCreatingFolder: (value: boolean) => void
  onSetFolderName: (value: string) => void
  onCreateFolder: (event: React.FormEvent) => Promise<void>
  onRequestDeleteFolder: (folder: NoteFolder) => void
  onSetSearchQuery: (value: string) => void
  onToggleSortOrder: () => void
}

export default function SearchFilterToolbar({
  activeTab,
  isPremium,
  isDarkMode,
  folders,
  folderFilter,
  isFilterFolderOpen,
  isCreatingFolder,
  folderName,
  searchQuery,
  sortOrder,
  onSetFolderFilter,
  onSetIsFilterFolderOpen,
  onSetIsCreatingFolder,
  onSetFolderName,
  onCreateFolder,
  onRequestDeleteFolder,
  onSetSearchQuery,
  onToggleSortOrder,
}: SearchFilterToolbarProps) {
  const { t } = useLanguage()

  const getFolderFilterLabel = () => {
    if (folderFilter === 'all') return t('Semua')
    if (folderFilter === '') return t('Tanpa folder')
    const found = folders.find((f) => String(f.id) === folderFilter)
    return found ? found.name : t('Semua')
  }

  return (
    <div className="mb-6 flex items-center gap-2 sm:gap-3">
      {/* 1. Left: Folder Dropdown (Notes tab only, Premium only) */}
      {activeTab === 'notes' && isPremium && (
        <div className="relative shrink-0">
          <button
            type="button"
            aria-label={t('Filter folder')}
            aria-expanded={isFilterFolderOpen}
            aria-haspopup="listbox"
            onClick={() => onSetIsFilterFolderOpen((prev) => !prev)}
            className={`flex h-10 items-center gap-1.5 rounded-full border px-3 sm:px-3.5 text-[13px] font-medium transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0071e3] ${
              isDarkMode
                ? 'border-white/10 bg-[#252527] text-[#f5f5f7] hover:bg-[#2c2c2e]'
                : 'border-[#e0e0e0] bg-white text-[#1d1d1f] hover:bg-[#fafafc] shadow-sm'
            }`}
          >
            <HiOutlineFolder className="h-4 w-4 shrink-0 text-[#0066cc]" aria-hidden="true" />
            <span className="truncate max-w-[75px] min-[400px]:max-w-[120px] sm:max-w-[160px]">
              {getFolderFilterLabel()}
            </span>
            <HiOutlineChevronDown
              className={`h-3.5 w-3.5 shrink-0 opacity-60 transition-transform ${isFilterFolderOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {isFilterFolderOpen && (
            <>
              <div
                className="fixed inset-0 z-30 bg-transparent"
                onClick={() => {
                  onSetIsFilterFolderOpen(false)
                  onSetIsCreatingFolder(false)
                }}
                aria-hidden="true"
              />
              <div
                role="listbox"
                className={`absolute left-0 top-[calc(100%+6px)] z-40 w-56 rounded-[14px] border p-1.5 shadow-xl backdrop-blur-xl transition-all ${
                  isDarkMode
                    ? 'border-white/10 bg-[#252527]/95 text-[#f5f5f7] shadow-[0_12px_36px_rgba(0,0,0,0.6)]'
                    : 'border-black/5 bg-white/95 text-[#1d1d1f] shadow-[0_12px_36px_rgba(0,0,0,0.15)]'
                }`}
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={folderFilter === 'all'}
                  onClick={() => {
                    onSetFolderFilter('all')
                    onSetIsFilterFolderOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-left text-[13px] transition-colors active:scale-[0.98] ${
                    folderFilter === 'all'
                      ? isDarkMode ? 'bg-white/15 text-white font-medium' : 'bg-black/5 text-[#1d1d1f] font-medium'
                      : isDarkMode ? 'text-[#f5f5f7] hover:bg-white/10' : 'text-[#1d1d1f] hover:bg-black/5'
                  }`}
                >
                  <span className="truncate">{t('Semua catatan')}</span>
                  {folderFilter === 'all' && <HiOutlineCheck className="h-4 w-4 text-[#0066cc]" aria-hidden="true" />}
                </button>

                <button
                  type="button"
                  role="option"
                  aria-selected={folderFilter === ''}
                  onClick={() => {
                    onSetFolderFilter('')
                    onSetIsFilterFolderOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-left text-[13px] transition-colors active:scale-[0.98] ${
                    folderFilter === ''
                      ? isDarkMode ? 'bg-white/15 text-white font-medium' : 'bg-black/5 text-[#1d1d1f] font-medium'
                      : isDarkMode ? 'text-[#f5f5f7] hover:bg-white/10' : 'text-[#1d1d1f] hover:bg-black/5'
                  }`}
                >
                  <span className="truncate">{t('Tanpa folder')}</span>
                  {folderFilter === '' && <HiOutlineCheck className="h-4 w-4 text-[#0066cc]" aria-hidden="true" />}
                </button>

                {folders.length > 0 && (
                  <>
                    <div className={`my-1 h-px ${isDarkMode ? 'bg-white/10' : 'bg-black/5'}`} />
                    <div className="max-h-48 overflow-y-auto space-y-0.5">
                      {folders.map((folder) => {
                        const isSelected = folderFilter === String(folder.id)
                        return (
                          <div
                            key={folder.id}
                            className={`group/folder flex w-full items-center justify-between rounded-[8px] px-2 py-1 transition-colors ${
                              isSelected
                                ? isDarkMode ? 'bg-white/15 text-white font-medium' : 'bg-black/5 text-[#1d1d1f] font-medium'
                                : isDarkMode ? 'text-[#f5f5f7] hover:bg-white/10' : 'text-[#1d1d1f] hover:bg-black/5'
                            }`}
                          >
                            <button
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                onSetFolderFilter(String(folder.id))
                                onSetIsFilterFolderOpen(false)
                              }}
                              className="flex min-w-0 flex-1 items-center justify-between gap-1.5 py-1 text-left text-[13px] active:scale-[0.98]"
                            >
                              <span className="truncate">{folder.name}</span>
                              {isSelected && <HiOutlineCheck className="h-4 w-4 shrink-0 text-[#0066cc]" aria-hidden="true" />}
                            </button>
                            {isPremium && (
                              <button
                                type="button"
                                aria-label={t('Hapus folder {name}', { name: folder.name })}
                                title={t('Hapus folder')}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  onSetIsFilterFolderOpen(false)
                                  onRequestDeleteFolder(folder)
                                }}
                                className={`ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] transition-all active:scale-90 ${
                                  isDarkMode
                                    ? 'text-[#86868b] hover:bg-white/10 hover:text-[#ff453a]'
                                    : 'text-[#86868b] hover:bg-black/5 hover:text-[#ff3b30]'
                                }`}
                              >
                                <HiOutlineTrash className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}

                {isPremium && (
                  <>
                    <div className={`my-1 h-px ${isDarkMode ? 'bg-white/10' : 'bg-black/5'}`} />
                    {isCreatingFolder ? (
                      <form
                        onSubmit={async (e) => {
                          await onCreateFolder(e)
                          onSetIsFilterFolderOpen(false)
                        }}
                        className="p-1"
                      >
                        <input
                          autoFocus
                          required
                          maxLength={80}
                          aria-label={t('Nama folder baru')}
                          value={folderName}
                          onChange={(e) => onSetFolderName(e.target.value)}
                          placeholder={t('Nama folder')}
                          className={`h-8 w-full rounded-[8px] border px-2.5 text-[12px] outline-none focus-visible:ring-1 focus-visible:ring-[#0071e3] ${
                            isDarkMode
                              ? 'border-white/15 bg-[#252527] text-white'
                              : 'border-[#e0e0e0] bg-white text-[#1d1d1f]'
                          }`}
                        />
                        <div className="mt-1.5 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSetIsCreatingFolder(false)}
                            className="px-2 py-1 text-[11px] text-[#7a7a7a] active:scale-95"
                          >
                            {t('Batal')}
                          </button>
                          <button
                            type="submit"
                            className="rounded-full bg-[#0066cc] px-2.5 py-1 text-[11px] font-medium text-white active:scale-95"
                          >
                            {t('Buat')}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSetIsCreatingFolder(true)}
                        className="flex w-full items-center gap-1.5 rounded-[8px] px-2.5 py-2 text-left text-[12px] font-medium text-[#0066cc] hover:bg-[#0066cc]/5 active:scale-[0.98]"
                      >
                        <HiOutlinePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('Buat folder baru')}</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* 2. Center: Search Bar */}
      <div className="relative flex-1 min-w-0">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[14px] text-[#7a7a7a]">
          <HiOutlineSearch aria-hidden="true" />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSetSearchQuery(e.target.value)}
          placeholder={t('Cari catatan...')}
          className={`h-10 w-full rounded-full border pl-8 pr-8 text-[13px] outline-none transition-all placeholder:text-[#7a7a7a]/70 focus-visible:outline-2 focus-visible:outline-[#0071e3] ${
            isDarkMode
              ? 'border-white/10 bg-[#252527] text-[#f5f5f7] focus:bg-[#2c2c2e]'
              : 'border-[#e0e0e0] bg-white text-[#1d1d1f] focus:border-[#0066cc] shadow-sm'
          }`}
        />
        {searchQuery && (
          <button
            type="button"
            aria-label={t('Tutup')}
            onClick={() => onSetSearchQuery('')}
            className={`absolute right-2.5 top-1/2 -translate-y-1/2 text-[13px] ${
              isDarkMode ? 'text-[#86868b] hover:text-white' : 'text-[#7a7a7a] hover:text-[#1d1d1f]'
            }`}
          >
            <HiOutlineX aria-hidden="true" />
          </button>
        )}
      </div>

      {/* 3. Right: Sort Toggle */}
      <button
        type="button"
        onClick={onToggleSortOrder}
        aria-label={sortOrder === 'newest' ? t('Urutkan terbaru') : t('Urutkan terlama')}
        title={sortOrder === 'newest' ? t('Terbaru') : t('Terlama')}
        className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 sm:px-3.5 text-[13px] font-medium transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0071e3] ${
          isDarkMode
            ? 'border-white/10 bg-[#252527] text-[#f5f5f7] hover:bg-[#2c2c2e]'
            : 'border-[#e0e0e0] bg-white text-[#1d1d1f] hover:bg-[#fafafc] shadow-sm'
        }`}
      >
        <span className="hidden min-[360px]:inline">{sortOrder === 'newest' ? t('Terbaru') : t('Terlama')}</span>
        <HiOutlineChevronDown className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${sortOrder === 'oldest' ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
    </div>
  )
}
