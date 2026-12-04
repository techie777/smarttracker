import { NextRequest, NextResponse } from 'next/server'
import { Binary } from 'mongodb'
import fs from 'fs'
import path from 'path'
import clientPromise from '@/lib/db'
import { uploadImage } from '@/lib/cloudinary'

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

    // Check file size (14MB limit to stay safely inside MongoDB 16MB BSON cap)
    if (file.size > 14 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size exceeds 14MB limit' },
        { status: 400 }
      )
    }

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/heic',
      'image/heif',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]

    if (!allowedTypes.includes(file.type.toLowerCase()) && !file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'File type not supported' },
        { status: 400 }
      )
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const safeCategory = category.replace(/[^a-zA-Z0-9_-]/g, '') || 'general'

    // 1. Use Cloudinary when real credentials are configured
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME
    const apiKey = process.env.CLOUDINARY_API_KEY
    const apiSecret = process.env.CLOUDINARY_API_SECRET
    const isRealCloudinary =
      cloudName &&
      cloudName !== 'your-cloud-name' &&
      apiKey &&
      apiKey !== 'your-api-key' &&
      apiSecret &&
      apiSecret !== 'your-api-secret'

    if (isRealCloudinary) {
      try {
        const result = await uploadImage(file, `smarttracker/${safeCategory}`)
        return NextResponse.json({
          url: (result as any).secure_url,
          publicId: (result as any).public_id
        })
      } catch (uploadError) {
        console.warn('Cloudinary upload failed, falling back to MongoDB storage:', uploadError)
      }
    }

    // 2. Persistent MongoDB Binary storage (works reliably on Vercel Serverless & localhost)
    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      const inserted = await db.collection('uploads').insertOne({
        filename: file.name || `upload_${Date.now()}`,
        contentType: file.type || 'application/octet-stream',
        category: safeCategory,
        size: buffer.length,
        data: new Binary(buffer),
        createdAt: new Date(),
      })

      const fileId = inserted.insertedId.toString()
      return NextResponse.json({
        url: `/api/files/${fileId}`,
        publicId: fileId,
        filename: file.name,
        size: buffer.length
      })
    } catch (dbErr) {
      console.error('MongoDB upload storage failed:', dbErr)

      // 3. Only fall back to local disk outside Vercel ephemeral lambdas
      if (!process.env.VERCEL) {
        const targetDir = path.join(process.cwd(), 'public', 'uploads', safeCategory)
        await fs.promises.mkdir(targetDir, { recursive: true })
        const originalExt = path.extname(file.name) || (file.type.includes('png') ? '.png' : '.jpg')
        const cleanExt = originalExt.startsWith('.') ? originalExt : `.${originalExt}`
        const rawBaseName = path.basename(file.name, originalExt).replace(/[^a-zA-Z0-9_-]/g, '_')
        const safeBaseName = rawBaseName.substring(0, 40) || 'upload'
        const fileName = `${safeBaseName}_${Date.now()}${cleanExt}`
        await fs.promises.writeFile(path.join(targetDir, fileName), buffer)

        return NextResponse.json({
          url: `/uploads/${safeCategory}/${fileName}`,
          publicId: fileName,
          filename: file.name,
          size: buffer.length
        })
      }

      throw dbErr
    }
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
}
