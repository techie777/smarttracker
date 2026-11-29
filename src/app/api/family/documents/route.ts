import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'

export const dynamic = 'force-dynamic'

// डिफ़ॉल्ट परिवार श्रेणियां
export const FAMILY_MEMBERS = [
  { id: 'father', name: 'Father', labelHindi: 'पिताजी', icon: 'User' },
  { id: 'mother', name: 'Mother', labelHindi: 'माताजी', icon: 'Heart' },
  { id: 'myself', name: 'Myself', labelHindi: 'स्वयं', icon: 'UserCheck' },
  { id: 'sister', name: 'Sister', labelHindi: 'बहन', icon: 'Sparkles' },
  { id: 'brother', name: 'Brother', labelHindi: 'भाई', icon: 'Users' },
  { id: 'home_docs', name: 'Home documents', labelHindi: 'घर के कागजात', icon: 'Home' },
  { id: 'property_docs', name: 'Property documents', labelHindi: 'प्रॉपर्टी व रजिस्ट्री', icon: 'Building' },
  { id: 'other_docs', name: 'Other important documents', labelHindi: 'अन्य दस्तावेज', icon: 'FolderArchive' },
]

// डिफ़ॉल्ट मानक दस्तावेज़ (Standard Presets)
const DEFAULT_PRESET_DOCS = [
  { docType: 'aadhar', title: 'Aadhar Card', titleHindi: 'आधार कार्ड', required: true },
  { docType: 'pan', title: 'Pan Card', titleHindi: 'पैन कार्ड', required: true },
  { docType: 'driving_license', title: 'Driving License', titleHindi: 'ड्राइविंग लाइसेंस', required: false },
  { docType: 'voter_id', title: 'Voter ID', titleHindi: 'वोटर आईडी कार्ड', required: false },
  { docType: 'ayushman_card', title: 'Ayushman Card', titleHindi: 'आयुष्मान भारत कार्ड', required: false },
  { docType: 'ration_card', title: 'Ration Card', titleHindi: 'राशन कार्ड', required: false },
  { docType: 'birth_certificate', title: 'Birth Certificate', titleHindi: 'जन्म प्रमाण पत्र', required: false },
  { docType: 'viklang_certificate', title: 'Viklang Certificate', titleHindi: 'दिव्यांग प्रमाण पत्र', required: false },
]

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category')

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('family_documents')

    const count = await collection.countDocuments()
    if (count === 0) {
      // शुरुआती डिफ़ॉल्ट Father और अन्य सदस्यों के दस्तावेज़ स्ट्रक्चर ऑटो-सीड करें
      const seedDocs: any[] = []
      
      // 1. Father दस्तावेज़ स्लॉट
      DEFAULT_PRESET_DOCS.forEach((preset, index) => {
        seedDocs.push({
          id: `doc-father-${preset.docType}`,
          category: 'father',
          categoryName: 'Father',
          docType: preset.docType,
          title: preset.title,
          titleHindi: preset.titleHindi,
          docNumber: preset.docType === 'aadhar' ? 'XXXX-XXXX-4589' : preset.docType === 'pan' ? 'ABCDE1234F' : '',
          photoUrl: '',
          photoBase64: '',
          notes: preset.docType === 'aadhar' ? 'ओरिजिनल लेमिनेटेड कार्ड उपलब्ध है' : '',
          isCustom: false,
          status: preset.docType === 'aadhar' || preset.docType === 'pan' ? 'verified' : 'pending',
          createdAt: new Date(),
          updatedAt: new Date()
        })
      })

      // 2. Myself दस्तावेज़ स्लॉट
      DEFAULT_PRESET_DOCS.slice(0, 4).forEach((preset) => {
        seedDocs.push({
          id: `doc-myself-${preset.docType}`,
          category: 'myself',
          categoryName: 'Myself',
          docType: preset.docType,
          title: preset.title,
          titleHindi: preset.titleHindi,
          docNumber: '',
          photoUrl: '',
          photoBase64: '',
          notes: '',
          isCustom: false,
          status: 'pending',
          createdAt: new Date(),
          updatedAt: new Date()
        })
      })

      // 3. Home / Property दस्तावेज़ स्लॉट
      seedDocs.push({
        id: `doc-home-registry`,
        category: 'property_docs',
        categoryName: 'Property documents',
        docType: 'registry',
        title: 'Registry & Sale Deed',
        titleHindi: 'रजिस्ट्री व विक्रय पत्र',
        docNumber: 'REG-2021-9982',
        photoUrl: '',
        photoBase64: '',
        notes: 'मुख्य मकान की बैनामा रजिस्ट्री फाइल',
        isCustom: true,
        status: 'verified',
        createdAt: new Date(),
        updatedAt: new Date()
      })

      await collection.insertMany(seedDocs)
    }

    const query: any = {}
    if (category && category !== 'all') {
      query.category = category
    }

    const docs = await collection.find(query).sort({ category: 1, createdAt: 1 }).toArray()
    const sanitized = docs.map(d => ({
      ...d,
      id: d.id || d._id.toString(),
      _id: d._id.toString()
    }))

    return NextResponse.json({
      success: true,
      documents: sanitized,
      categories: FAMILY_MEMBERS,
      presets: DEFAULT_PRESET_DOCS
    })
  } catch (error: any) {
    console.error('Error fetching family documents:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    if (!body.category || !body.title) {
      return NextResponse.json({ success: false, error: 'Category and document title are required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('family_documents')

    const docId = body.id || `doc-${Date.now()}`
    const documentData = {
      ...body,
      id: docId,
      updatedAt: new Date()
    }
    delete (documentData as any)._id

    await collection.updateOne(
      { id: docId },
      { $set: documentData },
      { upsert: true }
    )

    return NextResponse.json({ success: true, document: documentData })
  } catch (error: any) {
    console.error('Error saving family document:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ success: false, error: 'Document ID is required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('smarttracker')
    const collection = db.collection('family_documents')

    await collection.deleteOne({ id })
    return NextResponse.json({ success: true, message: 'Document deleted' })
  } catch (error: any) {
    console.error('Error deleting family document:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
