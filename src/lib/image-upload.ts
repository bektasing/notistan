import imageCompression from 'browser-image-compression'

import { supabase, isSupabaseConfigured, ASSETS_BUCKET } from '@/lib/supabase'
import { translate } from '@/lib/i18n'
import { useUIStore } from '@/store/useUIStore'

export async function compressImage(file: File): Promise<File> {
  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    initialQuality: 0.8,
  }
  try {
    return await imageCompression(file, { ...options, useWebWorker: true })
  } catch {
    try {
      return await imageCompression(file, { ...options, useWebWorker: false })
    } catch {
      return file
    }
  }
}

function extensionForImage(file: File) {
  const mimeExtension: Record<string, string> = {
    'image/avif': 'avif',
    'image/gif': 'gif',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  }
  const nameExtension = file.name
    .split('.')
    .pop()
    ?.toLowerCase()
    .replace(/[^a-z0-9]/g, '')
  return (mimeExtension[file.type] ?? nameExtension) || 'jpg'
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Image could not be read'))
    reader.onerror = () => reject(reader.error ?? new Error('Image could not be read'))
    reader.readAsDataURL(file)
  })
}

export async function uploadImage(file: File, userId?: string): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error(
      translate(useUIStore.getState().language, 'editor.errorInvalidImage'),
    )
  }

  const compressed = await compressImage(file)
  if (!userId || !isSupabaseConfigured || !supabase) {
    return fileToDataUrl(compressed)
  }

  const extension = extensionForImage(compressed)
  const path = `${userId}/${crypto.randomUUID()}.${extension}`

  const { error } = await supabase.storage.from(ASSETS_BUCKET).upload(path, compressed, {
    cacheControl: '3600',
    upsert: false,
    contentType: compressed.type || file.type || 'image/jpeg',
  })

  if (error) throw error

  const { data } = supabase.storage.from(ASSETS_BUCKET).getPublicUrl(path)
  return data.publicUrl
}
