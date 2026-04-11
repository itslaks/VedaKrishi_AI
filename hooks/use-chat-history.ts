'use client'

import { useCallback, useEffect, useState } from 'react'
import type { UIMessage } from 'ai'
import type { LanguageCode } from '@/components/chat/language-selector'

export type ChatHistoryItem = {
  id: string
  title: string
  language: LanguageCode
  messages: UIMessage[]
  updatedAt: number
}

const DB_NAME = 'vedakrishi-chat-history'
const STORE_NAME = 'conversations'
const DB_VERSION = 1

function openHistoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function runStore<T>(mode: IDBTransactionMode, runner: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openHistoryDb().then((db) => new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode)
    const request = runner(tx.objectStore(STORE_NAME))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    tx.oncomplete = () => db.close()
    tx.onerror = () => {
      db.close()
      reject(tx.error)
    }
  }))
}

function messageText(message: UIMessage) {
  return message.parts
    ?.filter((part): part is { type: 'text'; text: string } => part.type === 'text')
    .map((part) => part.text)
    .join(' ')
    .trim()
}

function titleFromMessages(messages: UIMessage[]) {
  const firstUserText = messages.find((message) => message.role === 'user' && messageText(message))
  const title = firstUserText ? messageText(firstUserText) : 'New farming chat'
  return title ? title.slice(0, 64) : 'New farming chat'
}

export function useChatHistory() {
  const [items, setItems] = useState<ChatHistoryItem[]>([])
  const [isReady, setIsReady] = useState(false)

  const refresh = useCallback(async () => {
    if (typeof indexedDB === 'undefined') return
    const all = await runStore<ChatHistoryItem[]>('readonly', (store) => store.getAll() as IDBRequest<ChatHistoryItem[]>)
    setItems(all.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 25))
    setIsReady(true)
  }, [])

  const save = useCallback(async (id: string, language: LanguageCode, messages: UIMessage[]) => {
    if (typeof indexedDB === 'undefined' || messages.length === 0) return
    const item: ChatHistoryItem = {
      id,
      title: titleFromMessages(messages),
      language,
      messages,
      updatedAt: Date.now(),
    }
    await runStore('readwrite', (store) => store.put(item))
    await refresh()
  }, [refresh])

  const remove = useCallback(async (id: string) => {
    await runStore('readwrite', (store) => store.delete(id))
    await refresh()
  }, [refresh])

  const clear = useCallback(async () => {
    await runStore('readwrite', (store) => store.clear())
    await refresh()
  }, [refresh])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      refresh().catch(() => setIsReady(false))
    }, 0)
    return () => window.clearTimeout(timeout)
  }, [refresh])

  return { items, isReady, save, remove, clear, refresh }
}
