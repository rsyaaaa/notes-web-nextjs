'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabaseClient'
import type { DeletedNoteNotice, Note, NoteDraft, NoteFolder, NotePerson, UserProfile } from '@/lib/types'
import type { TranslateFn } from '@/lib/accent-colors'

interface UseDashboardSyncParams {
  user: User | null
  pathname: string | null
  profile: UserProfile | null
  lastOfferUserId: string | null
  editingNoteId: number | null
  isFormOpen: boolean
  isEditorDirty: boolean
  title: string
  content: string
  accentColor: string
  selectedFolderId: string
  lastSavedDraft: NoteDraft
  deletionNotices: DeletedNoteNotice[]
  accountScopeRef: MutableRefObject<{ userId: string | null }>
  notesFetchVersionRef: MutableRefObject<number>
  deletedNoteIdsRef: MutableRefObject<Set<number>>
  editorVersionRef: MutableRefObject<number>
  currentDraftRef: MutableRefObject<NoteDraft>
  savedDraftRef: MutableRefObject<NoteDraft>
  setNotes: Dispatch<SetStateAction<Note[]>>
  setDeletionNotices: Dispatch<SetStateAction<DeletedNoteNotice[]>>
  setNotePeopleById: Dispatch<SetStateAction<Record<number, NotePerson[]>>>
  setProfile: Dispatch<SetStateAction<UserProfile | null>>
  setFolders: Dispatch<SetStateAction<NoteFolder[]>>
  setLastOfferUserId: Dispatch<SetStateAction<string | null>>
  setIsPremiumOfferOpen: Dispatch<SetStateAction<boolean>>
  setIsFormOpen: Dispatch<SetStateAction<boolean>>
  setIsFormClosing: Dispatch<SetStateAction<boolean>>
  setEditingNoteId: Dispatch<SetStateAction<number | null>>
  setIsFolderMenuOpen: Dispatch<SetStateAction<boolean>>
  setTitle: Dispatch<SetStateAction<string>>
  setContent: Dispatch<SetStateAction<string>>
  setSelectedFolderId: Dispatch<SetStateAction<string>>
  setAccentColor: Dispatch<SetStateAction<string>>
  setLastSavedDraft: Dispatch<SetStateAction<NoteDraft>>
  setSaveStatus: Dispatch<SetStateAction<'idle' | 'saving' | 'saved' | 'error'>>
  setNoteMembers: Dispatch<SetStateAction<NotePerson[]>>
  setOnlineMembers: Dispatch<SetStateAction<NotePerson[]>>
  setSharingMessage: Dispatch<SetStateAction<string>>
  setInviteEmail: Dispatch<SetStateAction<string>>
  saveEditorDraft: (draft: NoteDraft) => Promise<boolean>
  t: TranslateFn
}

export function useDashboardSync({
  user,
  pathname,
  profile,
  lastOfferUserId,
  editingNoteId,
  isFormOpen,
  isEditorDirty,
  title,
  content,
  accentColor,
  selectedFolderId,
  lastSavedDraft,
  deletionNotices,
  accountScopeRef,
  notesFetchVersionRef,
  deletedNoteIdsRef,
  editorVersionRef,
  currentDraftRef,
  savedDraftRef,
  setNotes,
  setDeletionNotices,
  setNotePeopleById,
  setProfile,
  setFolders,
  setLastOfferUserId,
  setIsPremiumOfferOpen,
  setIsFormOpen,
  setIsFormClosing,
  setEditingNoteId,
  setIsFolderMenuOpen,
  setTitle,
  setContent,
  setSelectedFolderId,
  setAccentColor,
  setLastSavedDraft,
  setSaveStatus,
  setNoteMembers,
  setOnlineMembers,
  setSharingMessage,
  setInviteEmail,
  saveEditorDraft,
  t,
}: UseDashboardSyncParams) {
  const fetchNotes = useCallback(async (userId: string) => {
    const scope = accountScopeRef.current
    if (scope.userId !== userId) return
    const version = ++notesFetchVersionRef.current
    const { data: notices, error: noticesError } = await supabase
      .from('note_deletion_notices')
      .select('id, note_id, user_id, deleted_at')
      .eq('user_id', userId)
      .order('deleted_at', { ascending: false })
    if (scope !== accountScopeRef.current || version !== notesFetchVersionRef.current) return
    if (!noticesError) {
      const nextNotices = (notices ?? []) as DeletedNoteNotice[]
      deletedNoteIdsRef.current = new Set(nextNotices.map((notice) => notice.note_id))
      setDeletionNotices(nextNotices)
    }

    const { data: memberships, error: membershipError } = await supabase
      .from('note_members')
      .select('note_id')
      .eq('user_id', userId)

    if (scope !== accountScopeRef.current || version !== notesFetchVersionRef.current) return
    if (membershipError) {
      console.error('Error fetching shared notes:', membershipError.message)
      return
    }

    const sharedIds = (memberships ?? []).map((membership) => membership.note_id)
    const visibilityFilter = sharedIds.length > 0
      ? `user_id.eq.${userId},id.in.(${sharedIds.join(',')})`
      : `user_id.eq.${userId}`
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .or(visibilityFilter)
      .order('is_pinned', { ascending: false })
      .order('updated_at', { ascending: false })

    if (scope !== accountScopeRef.current || version !== notesFetchVersionRef.current) return
    if (error) {
      console.error('Error fetching notes:', error.message)
    } else {
      const visibleNotes = (data || []).filter((note) => !note.is_trashed || note.user_id === userId)
      setNotes(visibleNotes)

      if (visibleNotes.length === 0) {
        setNotePeopleById({})
        return
      }

      const { data: allMemberships, error: allMembershipsError } = await supabase
        .from('note_members')
        .select('note_id, user_id, invited_by')
        .in('note_id', visibleNotes.map((note) => note.id))

      if (scope !== accountScopeRef.current || version !== notesFetchVersionRef.current) return
      if (allMembershipsError) {
        console.error('Error fetching note collaborators:', allMembershipsError.message)
        setNotePeopleById({})
        return
      }

      const memberRows = allMemberships ?? []
      const profileIds = [...new Set(visibleNotes.flatMap((note) => [
        note.user_id,
        ...memberRows
          .filter((member) => member.note_id === note.id)
          .flatMap((member) => [member.user_id, member.invited_by]),
      ]))]
      const { data: people, error: peopleError } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', profileIds)

      if (scope !== accountScopeRef.current || version !== notesFetchVersionRef.current) return
      if (peopleError) {
        console.error('Error fetching note collaborator profiles:', peopleError.message)
      }

      const peopleById = new Map((people ?? []).map((person) => [person.id, person]))
      const peopleByNote: Record<number, NotePerson[]> = {}
      for (const note of visibleNotes) {
        const noteMemberIds = [...new Set([
          note.user_id,
          ...memberRows
            .filter((member) => member.note_id === note.id)
            .flatMap((member) => [member.user_id, member.invited_by]),
        ])]
        peopleByNote[note.id] = noteMemberIds.map((memberId) => {
          const person = peopleById.get(memberId)
          return {
            user_id: memberId,
            full_name: person?.full_name || '',
            avatar_url: person?.avatar_url || null,
          }
        })
      }
      setNotePeopleById(peopleByNote)
    }
  }, [accountScopeRef, deletedNoteIdsRef, notesFetchVersionRef, setDeletionNotices, setNotePeopleById, setNotes])

  const fetchProfile = useCallback(async (currentUser: User) => {
    const scope = accountScopeRef.current
    if (scope.userId !== currentUser.id) return
    const { data, error } = await supabase
      .from('profiles')
      .select('full_name, avatar_url, plan, premium_expires_at')
      .eq('id', currentUser.id)
      .maybeSingle()

    if (scope !== accountScopeRef.current) return
    if (error) {
      console.error('Error fetching profile:', error.message)
      return
    }

    const nextProfile: UserProfile = data ?? {
      full_name: currentUser.user_metadata?.full_name ?? currentUser.user_metadata?.name ?? '',
      avatar_url: currentUser.user_metadata?.avatar_url ?? null,
      plan: 'free',
      premium_expires_at: null,
    }
    setProfile(nextProfile)
    const hasActivePremium = nextProfile.plan === 'premium'
      && Boolean(nextProfile.premium_expires_at)
      && new Date(nextProfile.premium_expires_at as string).getTime() > Date.now()
    if (!hasActivePremium && lastOfferUserId !== currentUser.id) {
      setLastOfferUserId(currentUser.id)
      setIsPremiumOfferOpen(true)
    }
  }, [accountScopeRef, lastOfferUserId, setIsPremiumOfferOpen, setLastOfferUserId, setProfile])

  const fetchFolders = useCallback(async (userId: string) => {
    const scope = accountScopeRef.current
    if (scope.userId !== userId) return
    const { data, error } = await supabase
      .from('note_folders')
      .select('id, name')
      .eq('user_id', userId)
      .order('name')

    if (scope === accountScopeRef.current && !error) setFolders(data ?? [])
  }, [accountScopeRef, setFolders])

  const fetchProfileRef = useRef(fetchProfile)
  useEffect(() => {
    fetchProfileRef.current = fetchProfile
  }, [fetchProfile])

  // Close open editor if the note receives a deletion notice
  useEffect(() => {
    if (!editingNoteId || !deletionNotices.some((notice) => notice.note_id === editingNoteId)) return
    const scope = accountScopeRef.current
    const editorVersion = editorVersionRef.current
    const timer = window.setTimeout(() => {
      if (scope !== accountScopeRef.current || editorVersion !== editorVersionRef.current) return
      editorVersionRef.current += 1
      setIsFormOpen(false)
      setIsFormClosing(false)
      setEditingNoteId(null)
      setIsFolderMenuOpen(false)
      setTitle('')
      setContent('')
      setSelectedFolderId('')
      setAccentColor('#ffffff')
      setNoteMembers([])
      setOnlineMembers([])
      setSharingMessage('')
      setInviteEmail('')
    }, 0)
    return () => window.clearTimeout(timer)
  }, [
    accountScopeRef, deletionNotices, editingNoteId, editorVersionRef,
    setAccentColor, setContent, setEditingNoteId, setInviteEmail, setIsFolderMenuOpen,
    setIsFormClosing, setIsFormOpen, setNoteMembers, setOnlineMembers, setSelectedFolderId,
    setSharingMessage, setTitle,
  ])

  // Auto-refresh notes & folders when user navigates back to dashboard '/'
  useEffect(() => {
    if (pathname === '/' && user) {
      const timer = window.setTimeout(() => {
        fetchNotes(user.id)
        fetchFolders(user.id)
      }, 0)
      return () => window.clearTimeout(timer)
    }
  }, [fetchFolders, fetchNotes, pathname, user])

  // Realtime dashboard sync for notes, members, and deletion notices
  useEffect(() => {
    if (!user) return
    const scope = accountScopeRef.current
    const refresh = () => { if (scope === accountScopeRef.current) void fetchNotes(user.id) }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    const channel = supabase
      .channel(`dashboard-deletions:${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'note_deletion_notices', filter: `user_id=eq.${user.id}` }, (payload) => {
        if (scope !== accountScopeRef.current) return
        if (payload.eventType !== 'DELETE') {
          const notice = payload.new as DeletedNoteNotice
          deletedNoteIdsRef.current.add(notice.note_id)
          setDeletionNotices((current) => [notice, ...current.filter((item) => item.note_id !== notice.note_id)])
        }
        refresh()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notes' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'note_members' }, refresh)
      .subscribe()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      void supabase.removeChannel(channel)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [accountScopeRef, deletedNoteIdsRef, fetchNotes, setDeletionNotices, user])

  // Instant refresh when custom notes-refresh event is dispatched
  useEffect(() => {
    const handleCustomRefresh = () => {
      if (user) {
        fetchNotes(user.id)
        fetchFolders(user.id)
      }
    }
    window.addEventListener('notes-refresh', handleCustomRefresh)
    return () => window.removeEventListener('notes-refresh', handleCustomRefresh)
  }, [fetchFolders, fetchNotes, user])

  // Track draft refs for conflict check
  useEffect(() => {
    currentDraftRef.current = { title, content, accentColor, folderId: selectedFolderId }
    savedDraftRef.current = lastSavedDraft
  }, [accentColor, content, currentDraftRef, lastSavedDraft, savedDraftRef, selectedFolderId, title])

  // Autosave after 5s idle
  useEffect(() => {
    if (!isFormOpen || !user || !isEditorDirty) return

    const draft = { title, content, accentColor, folderId: selectedFolderId }
    if (JSON.stringify(draft) === JSON.stringify(lastSavedDraft)) return

    const scope = accountScopeRef.current
    const editorVersion = editorVersionRef.current
    const timeout = window.setTimeout(() => {
      if (scope !== accountScopeRef.current || editorVersion !== editorVersionRef.current) return
      void saveEditorDraft(draft)
    }, 5000)

    return () => window.clearTimeout(timeout)
  }, [
    accentColor, accountScopeRef, content, editingNoteId, editorVersionRef,
    isEditorDirty, isFormOpen, lastSavedDraft, saveEditorDraft, selectedFolderId, title, user,
  ])

  // Collaborator list & Realtime presence inside open desktop editor
  useEffect(() => {
    if (!isFormOpen || editingNoteId === null || !user) return

    let subscribed = true
    const scope = accountScopeRef.current
    const editorVersion = editorVersionRef.current
    const isCurrent = () => subscribed && scope === accountScopeRef.current && editorVersion === editorVersionRef.current
    const loadMembers = async () => {
      const { data: memberRows } = await supabase
        .from('note_members')
        .select('user_id, invited_by')
        .eq('note_id', editingNoteId)
      if (!isCurrent()) return
      const memberIds = [...new Set([
        user.id,
        ...(memberRows ?? []).flatMap((member) => [member.user_id, member.invited_by]),
      ])]
      const { data: people } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', memberIds)
      if (isCurrent()) {
        setNoteMembers((people ?? []).map((person) => ({
          user_id: person.id,
          full_name: person.full_name,
          avatar_url: person.avatar_url,
        })))
      }
    }
    void loadMembers()

    const channel = supabase.channel(`notes:${editingNoteId}`, {
      config: { private: true, presence: { key: user.id } },
    })
    channel
      .on('presence', { event: 'sync' }, () => {
        const presence = channel.presenceState<NotePerson>()
        const people = Object.values(presence).flat().filter((person) => person.user_id !== user.id)
        if (isCurrent()) setOnlineMembers(people)
      })
      .subscribe(async (status) => {
        if (isCurrent() && status === 'SUBSCRIBED') {
          await channel.track({
            user_id: user.id,
            full_name: profile?.full_name || user.email || 'Pengguna',
            avatar_url: profile?.avatar_url ?? null,
          })
        }
      })

    return () => {
      subscribed = false
      void supabase.removeChannel(channel)
    }
  }, [
    accountScopeRef, editingNoteId, editorVersionRef, isFormOpen,
    profile?.avatar_url, profile?.full_name, setNoteMembers, setOnlineMembers, user,
  ])

  // Live remote note updates inside open desktop editor
  useEffect(() => {
    if (!isFormOpen || editingNoteId === null) return

    const scope = accountScopeRef.current
    const editorVersion = editorVersionRef.current
    let subscribed = true
    const channel = supabase
      .channel(`note-updates:${editingNoteId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'notes',
        filter: `id=eq.${editingNoteId}`,
      }, (payload) => {
        if (!subscribed || scope !== accountScopeRef.current || editorVersion !== editorVersionRef.current || deletedNoteIdsRef.current.has(editingNoteId)) return
        const remoteNote = payload.new as Note
        const localDraft = currentDraftRef.current
        const savedDraft = savedDraftRef.current
        if (JSON.stringify(localDraft) !== JSON.stringify(savedDraft)) {
          setSharingMessage(t('Kolaborator menyimpan perubahan. Simpan draft ini untuk mempertahankan versimu.'))
          return
        }

        const remoteDraft = {
          title: remoteNote.title ?? '',
          content: remoteNote.content ?? '',
          accentColor: remoteNote.accent_color || '#ffffff',
          folderId: remoteNote.folder_id ? String(remoteNote.folder_id) : '',
        }
        setTitle(remoteDraft.title)
        setContent(remoteDraft.content)
        setAccentColor(remoteDraft.accentColor)
        setSelectedFolderId(remoteDraft.folderId)
        setLastSavedDraft(remoteDraft)
        setSaveStatus('saved')
        setNotes((currentNotes) => currentNotes.map((note) => note.id === remoteNote.id ? remoteNote : note))
      })
      .subscribe()

    return () => {
      subscribed = false
      void supabase.removeChannel(channel)
    }
  }, [
    accountScopeRef, currentDraftRef, deletedNoteIdsRef, editingNoteId, editorVersionRef,
    isFormOpen, savedDraftRef, setAccentColor, setContent, setLastSavedDraft, setNotes,
    setSaveStatus, setSelectedFolderId, setSharingMessage, setTitle, t,
  ])

  return { fetchNotes, fetchProfile, fetchFolders, fetchProfileRef }
}

interface UseDashboardShellParams {
  hasOverlayOpen: boolean
  hasEscapeTarget: boolean
  isDeleteAccountPresent: boolean
  premiumExpiresAt: string | null | undefined
  setIsDarkMode: Dispatch<SetStateAction<boolean>>
  setCurrentTime: Dispatch<SetStateAction<number>>
  onEscapeCloseAll: () => void
}

export function useDashboardShell({
  hasOverlayOpen,
  hasEscapeTarget,
  isDeleteAccountPresent,
  premiumExpiresAt,
  setIsDarkMode,
  setCurrentTime,
  onEscapeCloseAll,
}: UseDashboardShellParams) {
  useEffect(() => {
    const storedTheme = window.localStorage.getItem('notes-theme')
    const shouldUseDarkMode = storedTheme === 'dark'
    document.documentElement.dataset.theme = shouldUseDarkMode ? 'dark' : 'light'
    const frame = window.requestAnimationFrame(() => setIsDarkMode(shouldUseDarkMode))
    return () => window.cancelAnimationFrame(frame)
  }, [setIsDarkMode])

  useEffect(() => {
    const timeout = window.setTimeout(() => setCurrentTime(Date.now()), 0)
    return () => window.clearTimeout(timeout)
  }, [setCurrentTime])

  useEffect(() => {
    if (!premiumExpiresAt) return
    const delay = new Date(premiumExpiresAt).getTime() - Date.now()
    if (delay <= 0) {
      const timeout = window.setTimeout(() => setCurrentTime(Date.now()), 0)
      return () => window.clearTimeout(timeout)
    }
    const timeout = window.setTimeout(() => setCurrentTime(Date.now()), delay + 50)
    return () => window.clearTimeout(timeout)
  }, [premiumExpiresAt, setCurrentTime])

  useEffect(() => {
    if (!hasOverlayOpen) return
    const originalOverflow = document.body.style.overflow
    const originalTouchAction = document.body.style.touchAction
    document.body.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'
    return () => {
      document.body.style.overflow = originalOverflow
      document.body.style.touchAction = originalTouchAction
    }
  }, [hasOverlayOpen])

  useEffect(() => {
    if (!hasEscapeTarget) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isDeleteAccountPresent || event.defaultPrevented) return
        onEscapeCloseAll()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [hasEscapeTarget, isDeleteAccountPresent, onEscapeCloseAll])
}
