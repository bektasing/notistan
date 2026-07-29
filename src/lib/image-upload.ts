import imageCompression from 'browser-image-compression'

import { supabase, isSupabaseConfigured, ASSETS_BUCKET } from '@/lib/supabase'
import { translate } from '@/lib/i18n'
import { useUIStore } from '@/store/useUIStore'

export async function compressImage(file: File): Promise<File> {
  return imageCompression(file, {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    initialQuality: 0.8,
    useWebWorker: true,
  })
}

export async function uploadImage(file: File, userId: string): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(translate(useUIStore.getState().language, 'editor.errorSignInForImage'))
  }

  const compressed = await compressImage(file)
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${userId}/${crypto.randomUUID()}.${extension}`

  const { error } = await supabase.storage.from(ASSETS_BUCKET).upload(path, compressed, {
    cacheControl: '3600',
    upsert: false,
    contentType: compressed.type,
  })

  if (error) throw error

  const { data } = supabase.storage.from(ASSETS_BUCKET).getPublicUrl(path)
  return data.publicUrl
}
