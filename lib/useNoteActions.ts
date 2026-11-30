'use client'

import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabaseClient'
import type { DeletedNoteNotice, Note, NoteFolder, NotePerson } from '@/lib/types'
import type { TranslateFn } from '@/lib/accent-colors'

export interface ConfirmationState {
  action: 'trash' | 'delete' | 'deleteAll' | 'leave'
  note?: Note
  count?: number
}

interface UseNoteActionsParams {
  user: User | null
  isPremium: boolean
  notes: Note[]
  editingNoteId: number | null
  folderFilter: string
  selectedFolderId: string
  folderName: string
  inviteEmail: string
  confirmation: ConfirmationState | null
  isConfirmationExiting: boolean
  accountScopeRef: MutableRefObject<{ userId: string | null }>
  editorVersionRef: MutableRefObject<number>
  deletedNoteIdsRef: MutableRefObject<Set<number>>
  fetchNotes: (userId: string) => Promise<void>
  fetchFolders: (userId: string) => Promise<void>
  setNotes: Dispatch<SetStateAction<Note[]>>
  setDeletionNotices: Dispatch<SetStateAction<DeletedNoteNotice[]>>
  setPinAnimation: Dispatch<SetStateAction<{ id: number; pinning: boolean } | null>>
  setPremiumMessage: Dispatch<SetStateAction<string>>
  setConfirmation: Dispatch<SetStateAction<ConfirmationState | null>>
  setFolderName: Dispatch<SetStateAction<string>>
  setIsCreatingFolder: Dispatch<SetStateAction<boolean>>
  setFolderToDelete: Dispatch<SetStateAction<NoteFolder | null>>
  setFolderFilter: Dispatch<SetStateAction<string>>
  setSelectedFolderId: Dispatch<SetStateAction<string>>
  setInviteEmail: Dispatch<SetStateAction<string>>
  setSharingMessage: Dispatch<SetStateAction<string>>
  setNoteMembers: Dispatch<SetStateAction<NotePerson[]>>
  t: TranslateFn
}

export function useNoteActions({
  user,
  isPremium,
  notes,
  editingNoteId,
  folderFilter,
  selectedFolderId,
  folderName,
  inviteEmail,
  confirmation,
  isConfirmationExiting,
  accountScopeRef,
  editorVersionRef,
  deletedNoteIdsRef,
  fetchNotes,
  fetchFolders,
  setNotes,
  setDeletionNotices,
  setPinAnimation,
  setPremiumMessage,
  setConfirmation,
  setFolderName,
  setIsCreatingFolder,
  setFolderToDelete,
  setFolderFilter,
  setSelectedFolderId,
  setInviteEmail,
  setSharingMessage,
  setNoteMembers,
  t,
}: UseNoteActionsParams) {
  const togglePin = async (note: Note) => {
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return
    const nextPinned = !Boolean(note.is_pinned)
    if (nextPinned && note.user_id === user.id && !isPremium) {
      const currentPinnedCount = notes.filter((item) => item.user_id === user.id && item.is_pinned && !item.is_trashed).length
      if (currentPinnedCount >= 3) {
        setPremiumMessage(t('Paket Free memiliki batas 3 catatan pin. Premium membuka pin tanpa batas.'))
        return
      }
    }

    setNotes((prevNotes) =>
      prevNotes.map((item) => (item.id === note.id ? { ...item, is_pinned: nextPinned } : item))
    )
    setPinAnimation({ id: note.id, pinning: nextPinned })
    window.setTimeout(() => { if (scope === accountScopeRef.current) setPinAnimation(null) }, 500)

    const { error } = await supabase
      .from('notes')
      .update({ is_pinned: nextPinned, updated_at: new Date().toISOString() })
      .eq('id', note.id)
      .eq('user_id', user.id)

    if (scope !== accountScopeRef.current) return
    if (!error) {
      void fetchNotes(user.id)
    } else {
      setNotes((prevNotes) =>
        prevNotes.map((item) => (item.id === note.id ? { ...item, is_pinned: note.is_pinned } : item))
      )
      setPremiumMessage(error.message)
    }
  }

  const toggleTrash = async (note: Note) => {
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return
    const { error } = await supabase
      .from('notes')
      .update({ is_trashed: !note.is_trashed, updated_at: new Date().toISOString() })
      .eq('id', note.id)
      .eq('user_id', user.id)

    if (scope !== accountScopeRef.current) return
    if (!error) void fetchNotes(user.id)
  }

  const deletePermanently = async (note: Note) => {
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', note.id)
      .eq('user_id', user.id)
    if (scope !== accountScopeRef.current) return
    if (!error) void fetchNotes(user.id)
  }

  const leaveSharedNote = async (note: Note) => {
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return

    setNotes((current) => current.filter((item) => item.id !== note.id))

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        await fetch(`/api/notices?note_id=${note.id}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        })
      }
      await supabase
        .from('note_members')
        .delete()
        .eq('note_id', note.id)
        .eq('user_id', user.id)

      if (scope !== accountScopeRef.current) return
      await fetchNotes(user.id)
    } catch (err: unknown) {
      console.error('Failed to leave shared note:', err)
      if (scope === accountScopeRef.current) {
        await fetchNotes(user.id)
      }
    }
  }

  const confirmDestructiveAction = async () => {
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return
    if (!confirmation || isConfirmationExiting) return
    const { action, note } = confirmation
    setConfirmation(null)
    if (action === 'deleteAll') {
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('user_id', user.id)
        .eq('is_trashed', true)
      if (scope !== accountScopeRef.current) return
      if (error) setPremiumMessage(t('Gagal menghapus catatan: {error}', { error: error.message }))
      else await fetchNotes(user.id)
      return
    }
    if (!note) return
    if (action === 'leave') await leaveSharedNote(note)
    else if (action === 'trash') await toggleTrash(note)
    else await deletePermanently(note)
  }

  const dismissDeletionNotice = async (notice: DeletedNoteNotice) => {
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return

    deletedNoteIdsRef.current.delete(notice.note_id)
    setDeletionNotices((current) => current.filter((item) => item.id !== notice.id))

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        await fetch(`/api/notices?id=${encodeURIComponent(notice.id)}&note_id=${notice.note_id}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        })
      }
    } catch (err) {
      console.error('Failed to dismiss deletion notice:', err)
    }
  }

  const createFolder = async (event: React.FormEvent) => {
    event.preventDefault()
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id || !isPremium || !folderName.trim()) return
    const { error } = await supabase.from('note_folders').insert({ user_id: user.id, name: folderName.trim() })
    if (scope !== accountScopeRef.current) return
    if (error) setPremiumMessage(error.message)
    else {
      setFolderName('')
      setIsCreatingFolder(false)
      await fetchFolders(user.id)
    }
  }

  const handleDeleteFolder = async (folderId: number, deleteContents: boolean) => {
    const scope = accountScopeRef.current
    if (!user || scope.userId !== user.id) return
    setFolderToDelete(null)

    try {
      if (deleteContents) {
        const { error: notesError } = await supabase
          .from('notes')
          .update({ is_trashed: true, folder_id: null, updated_at: new Date().toISOString() })
          .eq('folder_id', folderId)
          .eq('user_id', user.id)
        if (notesError) {
          setPremiumMessage(t('Gagal menghapus isi folder: {error}', { error: notesError.message }))
          return
        }
      } else {
        await supabase
          .from('notes')
          .update({ folder_id: null, updated_at: new Date().toISOString() })
          .eq('folder_id', folderId)
          .eq('user_id', user.id)
      }

      const { error: folderError } = await supabase
        .from('note_folders')
        .delete()
        .eq('id', folderId)
        .eq('user_id', user.id)

      if (scope !== accountScopeRef.current) return
      if (folderError) {
        setPremiumMessage(t('Gagal menghapus folder: {error}', { error: folderError.message }))
        return
      }

      if (folderFilter === String(folderId)) setFolderFilter('all')
      if (selectedFolderId === String(folderId)) setSelectedFolderId('')

      await Promise.all([fetchFolders(user.id), fetchNotes(user.id)])
    } catch (err: unknown) {
      console.error('Error deleting folder:', err)
      setPremiumMessage(t('Terjadi kesalahan saat menghapus folder.'))
    }
  }

  const inviteCollaborator = async () => {
    const scope = accountScopeRef.current
    const editorVersion = editorVersionRef.current
    if (!user || scope.userId !== user.id || !editingNoteId || !isPremium) return
    const email = inviteEmail.trim()
    if (!email) return
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSharingMessage(t('Masukkan alamat email yang valid.'))
      return
    }
    setSharingMessage(t('Mengirim undangan...'))
    const { data, error } = await supabase.rpc('invite_note_collaborator', {
      target_note_id: editingNoteId,
      collaborator_email: email,
    })
    if (scope !== accountScopeRef.current || editorVersion !== editorVersionRef.current) return
    if (error) {
      setSharingMessage(error.message)
      return
    }
    setInviteEmail('')
    setSharingMessage(t('Kolaborator berhasil ditambahkan.'))
    setNoteMembers((members) => {
      const invited = data?.[0]
      if (!invited || members.some((member) => member.user_id === invited.user_id)) return members
      return [...members, invited]
    })
    void fetchNotes(user.id)
  }

  const handleRemoveCollaborator = async (targetUserId: string) => {
    const scope = accountScopeRef.current
    const editorVersion = editorVersionRef.current
    if (!user || scope.userId !== user.id || !editingNoteId) return
    const currentNote = notes.find((item) => item.id === editingNoteId)
    if (!currentNote || currentNote.user_id !== user.id) return
    const confirmed = window.confirm(t('Hapus kolaborator ini dari catatan?'))
    if (!confirmed) return

    try {
      const { error } = await supabase
        .from('note_members')
        .delete()
        .eq('note_id', editingNoteId)
        .eq('user_id', targetUserId)

      if (scope !== accountScopeRef.current || editorVersion !== editorVersionRef.current) return
      if (error) {
        setSharingMessage(t('Gagal menghapus kolaborator: {error}', { error: error.message }))
      } else {
        setSharingMessage(t('Kolaborator berhasil dihapus.'))
        setNoteMembers((current) => current.filter((m) => m.user_id !== targetUserId))
        void fetchNotes(user.id)
      }
    } catch (err: unknown) {
      if (scope === accountScopeRef.current && editorVersion === editorVersionRef.current) {
        setSharingMessage(err instanceof Error ? err.message : t('Terjadi kesalahan'))
      }
    }
  }

  return {
    togglePin,
    toggleTrash,
    deletePermanently,
    leaveSharedNote,
    confirmDestructiveAction,
    dismissDeletionNotice,
    createFolder,
    handleDeleteFolder,
    inviteCollaborator,
    handleRemoveCollaborator,
  }
}
