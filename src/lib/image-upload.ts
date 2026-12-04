/**
 * Compresses large phone photos/screenshots in the browser before uploading so they
 * never hit Vercel Serverless's 4.5MB request payload limit and upload rapidly on mobile data.
 * Non-image files (PDF, DOC) and already-small images are returned untouched.
 */
export async function prepareUploadFile(file: File, maxDimension = 1600, maxBytesBeforeCompress = 450 * 1024): Promise<File> {
  if (typeof window === 'undefined') return file
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file
  if (file.size <= maxBytesBeforeCompress) return file

  try {
    const imgUrl = URL.createObjectURL(file)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image()
        el.onload = () => resolve(el)
        el.onerror = reject
        el.src = imgUrl
      })

      let { width, height } = img
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width)
          width = maxDimension
        } else {
          width = Math.round((width * maxDimension) / height)
          height = maxDimension
        }
      }

      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, width)
      canvas.height = Math.max(1, height)
      const ctx = canvas.getContext('2d')
      if (!ctx) return file

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.82)
      )
      if (!blob || blob.size >= file.size) return file

      const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload'
      return new File([blob], `${baseName}.jpg`, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      })
    } finally {
      URL.revokeObjectURL(imgUrl)
    }
  } catch {
    return file
  }
}
