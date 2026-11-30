'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import AppleNoteLoader from '@/components/AppleNoteLoader'
import AccountSettingsModal from '@/components/home/AccountSettingsModal'
import ActiveNotesView from '@/components/home/ActiveNotesView'
import ConfirmationModals from '@/components/home/ConfirmationModals'
import { DashboardDesktopNav, DashboardMobileHeader } from '@/components/home/DashboardNavbar'
import LoginView, { SupabaseConfigMissingView } from '@/components/home/LoginView'
import NoteEditorModal from '@/components/home/NoteEditorModal'
import PageListDrawer from '@/components/home/PageListDrawer'
import PremiumModals from '@/components/home/PremiumModals'
import SearchFilterToolbar from '@/components/home/SearchFilterToolbar'
import TrashNotesView from '@/components/home/TrashNotesView'
import { useLanguage } from '@/components/LanguageProvider'
import NewNoteButton from '@/components/NewNoteButton'
import PageTransition from '@/components/PageTransition'
import RoleGodDashboard from '@/components/RoleGodDashboard'
import { getNewNoteFolderId, getNewNoteHref } from '@/lib/new-note-folder'
import { supabase, supabaseConfigReady } from '@/lib/supabaseClient'
import type { DeletedNoteNotice, Note, NoteDraft, NoteFolder, NotePerson, UserProfile } from '@/lib/types'
import { getMotionDuration, useAnimatedPresence } from '@/lib/useAnimatedPresence'
import { useDashboardShell, useDashboardSync } from '@/lib/useDashboardSync'
import { useNoteActions } from '@/lib/useNoteActions'
import type { ConfirmationState } from '@/lib/useNoteActions'

export default function Home() {
  return (
    <PageTransition>
      <HomeContent />
    </PageTransition>
  )
}

function HomeContent() {
  const router = useRouter()
  const pathname = usePathname()
  const { t } = useLanguage()
  const isMounted = useSyncExternalStore(() => () => {}, () => true, () => false)

  // Core Data & Auth State
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(supabaseConfigReady)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [folders, setFolders] = useState<NoteFolder[]>([])
  const [deletionNotices, setDeletionNotices] = useState<DeletedNoteNotice[]>([])
  const [notePeopleById, setNotePeopleById] = useState<Record<number, NotePerson[]>>({})

  // Concurrency & Account Isolation Refs
  const deletedNoteIdsRef = useRef(new Set<number>())
  const notesFetchVersionRef = useRef(0)
  const accountScopeRef = useRef<{ userId: string | null }>({ userId: null })
  const editorVersionRef = useRef(0)
  const currentDraftRef = useRef<NoteDraft>({ title: '', content: '', accentColor: '#ffffff', folderId: '' })
  const savedDraftRef = useRef<NoteDraft>({ title: '', content: '', accentColor: '#ffffff', folderId: '' })

  // Navigation, Filter, & Theme State
  const [activeTab, setActiveTab] = useState<'notes' | 'trash'>('notes')
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [folderFilter, setFolderFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')
  const [isFilterFolderOpen, setIsFilterFolderOpen] = useState(false)
  const [isCreatingFolder, setIsCreatingFolder] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [folderToDelete, setFolderToDelete] = useState<NoteFolder | null>(null)
  const [pinAnimation, setPinAnimation] = useState<{ id: number; pinning: boolean } | null>(null)
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null)

  // Modal, Drawer, & RoleGod State
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const [isPageListOpen, setIsPageListOpen] = useState(false)
  const [isPageListClosing, setIsPageListClosing] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false)
  const [isApplicationSettingsOpen, setIsApplicationSettingsOpen] = useState(false)
  const [isPremiumOfferOpen, setIsPremiumOfferOpen] = useState(false)
  const [premiumDetailOpen, setPremiumDetailOpen] = useState(false)
  const [premiumSuccessExpiry, setPremiumSuccessExpiry] = useState<string | null>(null)
  const [lastOfferUserId, setLastOfferUserId] = useState<string | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [premiumMessage, setPremiumMessage] = useState('')
  const [isRoleGodActive, setIsRoleGodActive] = useState(false)
  const [isRoleGodAuthOpen, setIsRoleGodAuthOpen] = useState(false)
  const [roleGodVerifiedPassword, setRoleGodVerifiedPassword] = useState('')
  const [roleGodAuthToken, setRoleGodAuthToken] = useState('')

  // Desktop Note Editor & Collaborator State
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [accentColor, setAccentColor] = useState('#ffffff')
  const [selectedFolderId, setSelectedFolderId] = useState('')
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isFormClosing, setIsFormClosing] = useState(false)
  const [isFolderMenuOpen, setIsFolderMenuOpen] = useState(false)
  const [isEditorDirty, setIsEditorDirty] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [lastSavedDraft, setLastSavedDraft] = useState<NoteDraft>({ title: '', content: '', accentColor: '#ffffff', folderId: '' })
  const [noteMembers, setNoteMembers] = useState<NotePerson[]>([])
  const [onlineMembers, setOnlineMembers] = useState<NotePerson[]>([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [sharingMessage, setSharingMessage] = useState('')

  const isPremium = profile?.plan === 'premium'
    && Boolean(profile.premium_expires_at)
    && new Date(profile.premium_expires_at as string).getTime() > currentTime

  const accountSettingsPresence = useAnimatedPresence(isSettingsOpen)
  const deleteAccountPresence = useAnimatedPresence(isDeleteAccountOpen)
  const applicationSettingsPresence = useAnimatedPresence(isApplicationSettingsOpen)
  const premiumOfferPresence = useAnimatedPresence(isPremiumOfferOpen)
  const premiumDetailPresence = useAnimatedPresence(premiumDetailOpen && isPremium)
  const premiumSuccessPresence = useAnimatedPresence(premiumSuccessExpiry)
  const confirmationPresence = useAnimatedPresence(confirmation)
  const folderDeletePresence = useAnimatedPresence(folderToDelete)
  const profileMenuPresence = useAnimatedPresence(isProfileMenuOpen)

  const saveEditorDraftRef = useRef<(draft: NoteDraft) => Promise<boolean>>(async () => false)
  const { fetchNotes, fetchProfile, fetchFolders, fetchProfileRef } = useDashboardSync({
    user, pathname, profile, lastOfferUserId, editingNoteId, isFormOpen, isEditorDirty,
    title, content, accentColor, selectedFolderId, lastSavedDraft, deletionNotices,
    accountScopeRef, notesFetchVersionRef, deletedNoteIdsRef, editorVersionRef, currentDraftRef, savedDraftRef,
    setNotes, setDeletionNotices, setNotePeopleById, setProfile, setFolders, setLastOfferUserId, setIsPremiumOfferOpen,
    setIsFormOpen, setIsFormClosing, setEditingNoteId, setIsFolderMenuOpen, setTitle, setContent, setSelectedFolderId,
    setAccentColor, setLastSavedDraft, setSaveStatus, setNoteMembers, setOnlineMembers, setSharingMessage, setInviteEmail,
    saveEditorDraft: useCallback((draft: NoteDraft) => saveEditorDraftRef.current(draft), []),
    t,
  })

  const saveEditorDraft = useCallback(async (draft: NoteDraft) => {
    const scope = accountScopeRef.current
    const editorVersion = editorVersionRef.current
    const isCurrent = () => scope === accountScopeRef.current && editorVersion === editorVersionRef.current
    if (!user || scope.userId !== user.id || (editingNoteId && deletedNoteIdsRef.current.has(editingNoteId))) return false
    if (!draft.title.trim() && !draft.content.trim()) return false
    setSaveStatus('saving')
    const allowFolder = typeof isPremium === 'undefined' || isPremium
    const parsedFolderId = (allowFolder && draft.folderId && !isNaN(Number(draft.folderId))) ? Number(draft.folderId) : null
    const payload = { title: draft.title, content: draft.content, accent_color: draft.accentColor, folder_id: parsedFolderId, updated_at: new Date().toISOString() }
    try {
      if (editingNoteId !== null) {
        const { data, error } = await supabase.from('notes').update(payload).eq('id', editingNoteId).select('id').maybeSingle()
        if (!isCurrent()) return false
        if (error) { setSaveStatus('error'); return false }
        if (!data) {
          deletedNoteIdsRef.current.add(editingNoteId)
          setNotes((current) => current.filter((note) => note.id !== editingNoteId))
          const missingVersion = ++editorVersionRef.current
          setIsFormOpen(false); setIsFormClosing(false); setEditingNoteId(null)
          setTitle(''); setContent(''); setSelectedFolderId(''); setAccentColor('#ffffff')
          setIsFolderMenuOpen(false); setIsFilterFolderOpen(false)
          setNoteMembers([]); setOnlineMembers([]); setInviteEmail(''); setSharingMessage(''); setSaveStatus('idle')
          const { data: notice } = await supabase.from('note_deletion_notices')
            .select('id, note_id, user_id, deleted_at').eq('user_id', user.id).eq('note_id', editingNoteId).maybeSingle()
          if (scope !== accountScopeRef.current || missingVersion !== editorVersionRef.current) return false
          if (notice) setDeletionNotices((current) => [notice, ...current.filter((item) => item.note_id !== editingNoteId)])
          setSaveStatus('error')
          return false
        }
        if (deletedNoteIdsRef.current.has(editingNoteId)) return false
      } else {
        const insertPayload = { ...payload, user_id: user.id, is_pinned: false, is_trashed: false }
        const { data, error } = await supabase.from('notes').insert(insertPayload).select('id').maybeSingle()
        if (!isCurrent()) return false
        let createdId: number | null = data?.id ?? null
        if (error) {
          const { error: directError } = await supabase.from('notes').insert(insertPayload)
          if (!isCurrent()) return false
          if (directError) { setSaveStatus('error'); return false }
        }
        if (!createdId) {
          const { data: latest } = await supabase.from('notes').select('id').eq('user_id', user.id).order('id', { ascending: false }).limit(1).maybeSingle()
          if (!isCurrent()) return false
          if (latest?.id) createdId = latest.id
        }
        if (createdId) setEditingNoteId(createdId)
      }
      setLastSavedDraft(draft); setIsEditorDirty(false); setSaveStatus('saved')
      await fetchNotes(user.id)
      return isCurrent()
    } catch {
      if (isCurrent()) setSaveStatus('error')
      return false
    }
  }, [editingNoteId, fetchNotes, isPremium, user])

  useEffect(() => { saveEditorDraftRef.current = saveEditorDraft }, [saveEditorDraft])

  const {
    togglePin, toggleTrash, confirmDestructiveAction, dismissDeletionNotice,
    createFolder, handleDeleteFolder, inviteCollaborator, handleRemoveCollaborator,
  } = useNoteActions({
    user, isPremium, notes, editingNoteId, folderFilter, selectedFolderId, folderName, inviteEmail,
    confirmation, isConfirmationExiting: confirmationPresence.isExiting,
    accountScopeRef, editorVersionRef, deletedNoteIdsRef, fetchNotes, fetchFolders,
    setNotes, setDeletionNotices, setPinAnimation, setPremiumMessage, setConfirmation,
    setFolderName, setIsCreatingFolder, setFolderToDelete, setFolderFilter, setSelectedFolderId,
    setInviteEmail, setSharingMessage, setNoteMembers, t,
  })

  useEffect(() => {
    if (!supabaseConfigReady) return
    let active = true
    let authEventReceived = false

    const acceptUser = (currentUser: User | null) => {
      const userId = currentUser?.id ?? null
      if (accountScopeRef.current.userId !== userId) {
        accountScopeRef.current = { userId }
        editorVersionRef.current += 1
        notesFetchVersionRef.current += 1
        deletedNoteIdsRef.current.clear()
        setNotes([]); setDeletionNotices([]); setNotePeopleById({}); setProfile(null); setFolders([]); setLastOfferUserId(null)
        setIsFormOpen(false); setIsFormClosing(false); setEditingNoteId(null)
        setTitle(''); setContent(''); setAccentColor('#ffffff'); setSelectedFolderId('')
        const emptyDraft = { title: '', content: '', accentColor: '#ffffff', folderId: '' }
        currentDraftRef.current = emptyDraft; savedDraftRef.current = emptyDraft
        setLastSavedDraft(emptyDraft); setSaveStatus('idle')
        setNoteMembers([]); setOnlineMembers([]); setInviteEmail(''); setSharingMessage('')
        setIsFolderMenuOpen(false); setIsFilterFolderOpen(false); setIsSettingsOpen(false); setIsDeleteAccountOpen(false)
        setIsProfileMenuOpen(false); setIsPageListOpen(false); setIsPageListClosing(false); setIsEditorDirty(false)
        setIsPremiumOfferOpen(false); setPremiumDetailOpen(false); setPremiumSuccessExpiry(null)
        setIsCreatingFolder(false); setFolderName(''); setPremiumMessage(''); setPinAnimation(null)
        setConfirmation(null); setFolderToDelete(null); setIsRoleGodActive(false); setIsRoleGodAuthOpen(false)
        setFolderFilter('all'); setSearchQuery(''); setSortOrder('newest')
      }
      setUser(currentUser)
    }

    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!active || authEventReceived) return
        acceptUser(session?.user ?? null)
        if (session?.user) {
          await Promise.allSettled([fetchNotes(session.user.id), fetchProfileRef.current(session.user), fetchFolders(session.user.id)])
        }
      } catch (err) {
        console.error('Auth initialization error:', err)
      } finally {
        if (active) setLoading(false)
      }
    }
    void initAuth()

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      authEventReceived = true
      const currentUser = session?.user ?? null
      acceptUser(currentUser)
      if (currentUser) {
        void fetchNotes(currentUser.id); void fetchProfileRef.current(currentUser); void fetchFolders(currentUser.id)
      }
      setLoading(false)
    })

    return () => {
      active = false
      accountScopeRef.current = { userId: null }
      editorVersionRef.current += 1
      authListener.subscription.unsubscribe()
    }
  }, [fetchFolders, fetchNotes, fetchProfileRef])

  const handleOpenPageList = useCallback(() => {
    setIsPageListClosing(false); setIsPageListOpen(true)
  }, [])

  const handleClosePageList = useCallback((callback?: () => void) => {
    if (isPageListClosing) return
    setIsPageListClosing(true)
    const scope = accountScopeRef.current
    setTimeout(() => {
      if (scope !== accountScopeRef.current) return
      setIsPageListOpen(false); setIsPageListClosing(false)
      if (callback) callback()
    }, getMotionDuration(220))
  }, [isPageListClosing])

  const closeNoteForm = useCallback(() => {
    if (!isFormOpen || isFormClosing) return
    setNoteMembers([]); setOnlineMembers([])
    if (typeof setInviteEmail === 'function') setInviteEmail('')
    if (typeof setSharingMessage === 'function') setSharingMessage('')
    setIsEditorDirty(false); setIsFormClosing(true)
    const scope = accountScopeRef.current
    const editorVersion = ++editorVersionRef.current
    window.setTimeout(() => {
      if (scope !== accountScopeRef.current || editorVersion !== editorVersionRef.current) return
      setIsFormOpen(false); setIsFormClosing(false); setEditingNoteId(null)
    }, getMotionDuration(180))
  }, [isFormClosing, isFormOpen])

  const openNewNote = () => {
    editorVersionRef.current += 1
    setNoteMembers([]); setOnlineMembers([])
    if (typeof setInviteEmail === 'function') setInviteEmail('')
    if (typeof setSharingMessage === 'function') setSharingMessage('')
    const canUseFolder = typeof isPremium === 'undefined' || isPremium
    const emptyDraft = { title: '', content: '', accentColor: '#ffffff', folderId: canUseFolder ? getNewNoteFolderId(folderFilter, folders) : '' }
    setEditingNoteId(null); setTitle(emptyDraft.title); setContent(emptyDraft.content)
    setAccentColor(emptyDraft.accentColor); setSelectedFolderId(emptyDraft.folderId)
    setLastSavedDraft(emptyDraft); setSaveStatus('idle')
    if (typeof setIsEditorDirty === 'function') setIsEditorDirty(false)
    setIsFormOpen(true)
  }

  const handleEditClick = (note: Note) => {
    editorVersionRef.current += 1
    setNoteMembers([]); setOnlineMembers([]); setInviteEmail(''); setSharingMessage('')
    const draft = { title: note.title || '', content: note.content || '', accentColor: note.accent_color || '#ffffff', folderId: note.folder_id ? String(note.folder_id) : '' }
    setEditingNoteId(note.id); setTitle(draft.title); setContent(draft.content)
    setAccentColor(draft.accentColor); setSelectedFolderId(draft.folderId)
    setLastSavedDraft(draft); setSaveStatus('idle'); setIsEditorDirty(false); setIsFormOpen(true)
  }

  const handleNoteCardClick = (note: Note) => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) router.push(`/notes/${note.id}`)
    else handleEditClick(note)
  }

  const handleNewNoteClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      const canUseFolder = typeof isPremium === 'undefined' || isPremium
      router.push(canUseFolder ? getNewNoteHref(folderFilter, folders) : '/notes/new')
    } else {
      if (isFormOpen) closeNoteForm()
      else openNewNote()
    }
  }

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault()
    const scope = accountScopeRef.current
    const editorVersion = editorVersionRef.current
    if (!await saveEditorDraft({ title, content, accentColor, folderId: selectedFolderId })) return
    if (scope !== accountScopeRef.current || editorVersion !== editorVersionRef.current) return
    closeNoteForm(); setEditingNoteId(null)
  }

  useEffect(() => { router.prefetch('/notes/new') }, [router])

  const hasOverlayOpen = isPageListOpen || accountSettingsPresence.isPresent || deleteAccountPresence.isPresent
    || applicationSettingsPresence.isPresent || premiumDetailPresence.isPresent || premiumOfferPresence.isPresent
    || isFormOpen || confirmationPresence.isPresent || premiumSuccessPresence.isPresent
  const hasEscapeTarget = Boolean(isFormOpen || confirmation || folderToDelete || isPremiumOfferOpen || premiumDetailOpen || isSettingsOpen || isApplicationSettingsOpen || isRoleGodAuthOpen)

  const handleEscapeCloseAll = useCallback(() => {
    closeNoteForm(); setIsFolderMenuOpen(false); setIsFilterFolderOpen(false)
    setConfirmation(null); setFolderToDelete(null); setIsPremiumOfferOpen(false)
    setPremiumDetailOpen(false); setIsSettingsOpen(false); setIsApplicationSettingsOpen(false); setIsRoleGodAuthOpen(false)
  }, [closeNoteForm])

  useDashboardShell({
    hasOverlayOpen,
    hasEscapeTarget,
    isDeleteAccountPresent: deleteAccountPresence.isPresent,
    premiumExpiresAt: profile?.premium_expires_at,
    setIsDarkMode,
    setCurrentTime,
    onEscapeCloseAll: handleEscapeCloseAll,
  })

  const deletedNoteIds = new Set(deletionNotices.map((notice) => notice.note_id))
  const activeNotes = notes.filter((n) => !n.is_trashed && !deletedNoteIds.has(n.id) && (folderFilter === 'all' || String(n.folder_id ?? '') === folderFilter))
  const trashedNotes = notes.filter((n) => n.is_trashed && n.user_id === user?.id)
  const ownedTrashedCount = trashedNotes.length
  const matchesSearch = (note: Note) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (note.title || '').toLowerCase().includes(q) || (note.content || '').toLowerCase().includes(q)
  }
  const filteredActiveNotes = activeNotes.filter(matchesSearch).sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
    const timeA = new Date(a.updated_at || a.created_at).getTime()
    const timeB = new Date(b.updated_at || b.created_at).getTime()
    return sortOrder === 'newest' ? timeB - timeA : timeA - timeB
  })
  const filteredTrashedNotes = trashedNotes.filter(matchesSearch).sort((a, b) => {
    const timeA = new Date(a.updated_at || a.created_at).getTime()
    const timeB = new Date(b.updated_at || b.created_at).getTime()
    return sortOrder === 'newest' ? timeB - timeA : timeA - timeB
  })

  if (loading) return <AppleNoteLoader isDark={isDarkMode} title={t('Memuat Notes...')} subtitle={t('Menyiapkan catatanmu')} />
  if (!supabaseConfigReady) return <SupabaseConfigMissingView />
  if (!user) return <LoginView isDarkMode={isDarkMode} />

  const isRoleGodUser = user.email?.toLowerCase().trim() === 'rasyacarnival@gmail.com'
  if (isRoleGodActive && isRoleGodUser) {
    return <RoleGodDashboard isDarkMode={isDarkMode} onExit={() => setIsRoleGodActive(false)} passwordVerified={roleGodVerifiedPassword} authToken={roleGodAuthToken} />
  }

  const handleLogout = async () => { await supabase.auth.signOut() }
  const handleOpenRoleGodAuth = () => { setIsSettingsOpen(false); setIsRoleGodAuthOpen(true) }
  const toggleDarkMode = () => {
    const nextMode = !isDarkMode
    setIsDarkMode(nextMode)
    window.localStorage.setItem('notes-theme', nextMode ? 'dark' : 'light')
    document.documentElement.dataset.theme = nextMode ? 'dark' : 'light'
  }

  return (
    <div className={`min-h-screen bg-[#f5f5f7] text-[#1d1d1f] font-sans flex flex-col selection:bg-[#0066cc] selection:text-white animate-dashboard-enter ${isDarkMode ? 'theme-dark' : ''}`}>
      <DashboardDesktopNav
        user={user} profile={profile} activeTab={activeTab} isDarkMode={isDarkMode}
        trashedCount={trashedNotes.length} ownedTrashedCount={ownedTrashedCount}
        isProfileMenuOpen={isProfileMenuOpen} isProfileMenuPresent={profileMenuPresence.isPresent} isProfileMenuExiting={profileMenuPresence.isExiting}
        isRoleGodUser={isRoleGodUser}
        onToggleProfileMenu={() => setIsProfileMenuOpen((open) => !open)} onCloseProfileMenu={() => setIsProfileMenuOpen(false)}
        onOpenPageList={handleOpenPageList} onOpenRoleGodAuth={handleOpenRoleGodAuth}
        onEmptyTrash={(count) => setConfirmation({ action: 'deleteAll', count })} onLogout={handleLogout}
      />

      {activeTab === 'notes' && !isFormOpen && <NewNoteButton isDark={isDarkMode} onClick={handleNewNoteClick} />}

      <PageListDrawer
        isMounted={isMounted} isOpen={isPageListOpen} isClosing={isPageListClosing} isDarkMode={isDarkMode} isPremium={isPremium}
        activeTab={activeTab} activeNotesCount={activeNotes.length} trashedNotesCount={trashedNotes.length} user={user} profile={profile}
        onClose={handleClosePageList} onSelectTab={setActiveTab}
        onOpenAccountSettings={() => setIsSettingsOpen(true)} onOpenApplicationSettings={() => setIsApplicationSettingsOpen(true)}
        onOpenPlanDetails={() => (isPremium ? setPremiumDetailOpen(true) : setIsPremiumOfferOpen(true))} onToggleDarkMode={toggleDarkMode}
      />

      <main data-dashboard-main data-motion-content className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-9 pb-28 sm:px-6 sm:pt-6 sm:pb-28 md:px-12">
        {premiumMessage && (
          <div role="status" className="mb-5 flex items-center justify-between gap-4 rounded-[11px] border border-[#e0e0e0] bg-white px-4 py-3 text-[14px] text-[#1d1d1f]">
            <span>{premiumMessage}</span>
            <button aria-label={t('Tutup pesan')} onClick={() => setPremiumMessage('')} className="min-h-11 rounded-full px-3 text-[#0066cc] active:scale-95">{t('Tutup')}</button>
          </div>
        )}

        <div className="mb-1 sm:mb-6">
          <DashboardMobileHeader
            user={user} profile={profile} activeTab={activeTab} isDarkMode={isDarkMode}
            isProfileMenuOpen={isProfileMenuOpen} isProfileMenuPresent={profileMenuPresence.isPresent} isProfileMenuExiting={profileMenuPresence.isExiting}
            isRoleGodUser={isRoleGodUser}
            onToggleProfileMenu={() => setIsProfileMenuOpen((open) => !open)} onCloseProfileMenu={() => setIsProfileMenuOpen(false)}
            onOpenPageList={handleOpenPageList} onOpenRoleGodAuth={handleOpenRoleGodAuth} onLogout={handleLogout}
          />

          <SearchFilterToolbar
            activeTab={activeTab} isPremium={isPremium} isDarkMode={isDarkMode} folders={folders} folderFilter={folderFilter}
            isFilterFolderOpen={isFilterFolderOpen} isCreatingFolder={isCreatingFolder} folderName={folderName}
            searchQuery={searchQuery} sortOrder={sortOrder}
            onSetFolderFilter={setFolderFilter} onSetIsFilterFolderOpen={setIsFilterFolderOpen}
            onSetIsCreatingFolder={setIsCreatingFolder} onSetFolderName={setFolderName}
            onCreateFolder={createFolder} onRequestDeleteFolder={setFolderToDelete}
            onSetSearchQuery={setSearchQuery} onToggleSortOrder={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
          />
        </div>

        <NoteEditorModal
          isMounted={isMounted} isFormOpen={isFormOpen} isFormClosing={isFormClosing} isDarkMode={isDarkMode} isPremium={isPremium}
          activeTab={activeTab} currentUserId={user.id} editingNoteId={editingNoteId} isNoteDeleted={deletedNoteIds.has(editingNoteId ?? -1)}
          currentNote={notes.find((n) => n.id === editingNoteId)}
          title={title} content={content} accentColor={accentColor} selectedFolderId={selectedFolderId} saveStatus={saveStatus}
          folders={folders} isFolderMenuOpen={isFolderMenuOpen} noteMembers={noteMembers} onlineMembers={onlineMembers}
          inviteEmail={inviteEmail} sharingMessage={sharingMessage}
          onChangeTitle={(val) => { setTitle(val); setIsEditorDirty(true); setSaveStatus('idle') }}
          onChangeContent={(val) => { setContent(val); setIsEditorDirty(true); setSaveStatus('idle') }}
          onChangeAccentColor={(val) => { setAccentColor(val); setIsEditorDirty(true); setSaveStatus('idle') }}
          onSelectFolder={(val) => {
            setSelectedFolderId(val)
            setIsEditorDirty(true)
            setSaveStatus('idle')
            if (editingNoteId !== null || title.trim() || content.trim()) {
              void saveEditorDraft({ title, content, accentColor, folderId: val })
            }
          }}
          onRefreshFolders={fetchFolders}
          onSetIsFolderMenuOpen={setIsFolderMenuOpen} onCloseFilterFolderMenu={() => setIsFilterFolderOpen(false)}
          onChangeInviteEmail={setInviteEmail} onInviteCollaborator={inviteCollaborator} onRemoveCollaborator={handleRemoveCollaborator}
          onSubmit={handleSaveNote} onClose={closeNoteForm}
        />

        {activeTab === 'notes' && (
          <ActiveNotesView
            user={user} isDarkMode={isDarkMode} isPremium={isPremium} folders={folders}
            filteredActiveNotes={filteredActiveNotes} deletionNotices={deletionNotices} notePeopleById={notePeopleById} pinAnimation={pinAnimation}
            onDismissNotice={dismissDeletionNotice} onNoteCardClick={handleNoteCardClick} onTogglePin={togglePin} onRequestConfirmation={setConfirmation}
          />
        )}

        {activeTab === 'trash' && (
          <TrashNotesView
            isDarkMode={isDarkMode} ownedTrashedCount={ownedTrashedCount} filteredTrashedNotes={filteredTrashedNotes}
            onRestoreNote={toggleTrash} onRequestConfirmation={setConfirmation}
          />
        )}

        <ConfirmationModals
          isMounted={isMounted} isDarkMode={isDarkMode} notes={notes} ownedTrashedCount={ownedTrashedCount}
          confirmation={confirmation} confirmationPresence={confirmationPresence} folderDeletePresence={folderDeletePresence}
          onCancelConfirmation={() => setConfirmation(null)} onConfirmDestructiveAction={confirmDestructiveAction}
          onCancelFolderDelete={() => setFolderToDelete(null)} onDeleteFolder={handleDeleteFolder}
        />

        <AccountSettingsModal
          isMounted={isMounted} isDarkMode={isDarkMode} user={user} profile={profile} isRoleGodUser={isRoleGodUser} isRoleGodAuthOpen={isRoleGodAuthOpen}
          accountScopeRef={accountScopeRef} accountSettingsPresence={accountSettingsPresence} deleteAccountPresence={deleteAccountPresence} applicationSettingsPresence={applicationSettingsPresence}
          onCloseAccountSettings={() => setIsSettingsOpen(false)} onOpenDeleteAccount={() => setIsDeleteAccountOpen(true)}
          onCloseDeleteAccount={() => setIsDeleteAccountOpen(false)} onCloseApplicationSettings={() => setIsApplicationSettingsOpen(false)}
          onOpenRoleGodAuth={handleOpenRoleGodAuth} onCloseRoleGodAuth={() => setIsRoleGodAuthOpen(false)}
          onRoleGodVerified={(password, token) => { setRoleGodVerifiedPassword(password); setRoleGodAuthToken(token); setIsRoleGodAuthOpen(false); setIsRoleGodActive(true) }}
          onLogout={handleLogout} onFetchProfile={fetchProfile}
        />

        <PremiumModals
          isMounted={isMounted} isDarkMode={isDarkMode} user={user} profile={profile} accountScopeRef={accountScopeRef}
          offerPresence={premiumOfferPresence} detailPresence={premiumDetailPresence} successPresence={premiumSuccessPresence}
          onCloseOffer={() => setIsPremiumOfferOpen(false)} onCloseDetail={() => setPremiumDetailOpen(false)}
          onSetSuccessExpiry={setPremiumSuccessExpiry} onRefreshCurrentTime={() => setCurrentTime(Date.now())} onFetchProfile={fetchProfile}
        />
      </main>
    </div>
  )
}
