import { NextRequest, NextResponse } from 'next/server'
import { uploadImage } from '@/lib/cloudinary'
import fs from 'fs'
import path from 'path'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const category = (formData.get('category') as string) || 'general'

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Check file size (15MB limit)
    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size exceeds 15MB limit' },
        { status: 400 }
      )
    }

    // Check file type
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]

    if (!allowedTypes.includes(file.type.toLowerCase()) && !file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'File type not supported' },
        { status: 400 }
      )
    }

    // Read real file buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Check if real Cloudinary credentials are set up
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME
    const apiKey = process.env.CLOUDINARY_API_KEY
    const isRealCloudinary = 
      cloudName && 
      cloudName !== 'your-cloud-name' && 
      apiKey && 
      apiKey !== 'your-api-key'

    if (isRealCloudinary) {
      try {
        const result = await uploadImage(file, `smarttracker/${category}`)
        return NextResponse.json({
          url: (result as any).secure_url,
          publicId: (result as any).public_id
        })
      } catch (uploadError) {
        console.warn('Cloudinary upload failed, using local disk storage:', uploadError)
      }
    }

    // LOCAL STORAGE: Save the EXACT user uploaded file to public/uploads/{category}
    const safeCategory = category.replace(/[^a-zA-Z0-9_-]/g, '') || 'general'
    const targetDir = path.join(process.cwd(), 'public', 'uploads', safeCategory)
    await fs.promises.mkdir(targetDir, { recursive: true })

    // Build unique, safe filename
    const originalExt = path.extname(file.name) || (file.type.includes('png') ? '.png' : '.jpg')
    const cleanExt = originalExt.startsWith('.') ? originalExt : `.${originalExt}`
    const rawBaseName = path.basename(file.name, originalExt).replace(/[^a-zA-Z0-9_-]/g, '_')
    const safeBaseName = rawBaseName.substring(0, 40) || 'upload'
    const fileName = `${safeBaseName}_${Date.now()}${cleanExt}`
    const targetFilePath = path.join(targetDir, fileName)

    // Write the exact file to disk
    await fs.promises.writeFile(targetFilePath, buffer)

    // Return the public URL that serves the actual uploaded file
    const publicUrl = `/uploads/${safeCategory}/${fileName}`

    return NextResponse.json({
      url: publicUrl,
      publicId: fileName,
      filename: file.name,
      size: file.size
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
}
