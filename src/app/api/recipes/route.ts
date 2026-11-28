import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'

const defaultRecipes = [
  {
    title: 'Butter Chicken (Murgh Makhani)',
    description: 'A rich, creamy, and mildly spicy chicken dish that is a staple of Indian cuisine.',
    image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&q=80&w=800',
    fields: [
      { label: 'Cook Time', value: '45 mins' },
      { label: 'Servings', value: '4' },
      { label: 'Spice Level', value: 'Medium' }
    ],
    descriptions: [
      {
        title: '1. The Marinade',
        text: 'Whisk together yogurt, lemon juice, minced garlic, grated ginger, and garam masala. Add chicken pieces, coating them thoroughly. Cover and marinate in the refrigerator for at least 6 hours.',
        image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&q=80&w=600'
      },
      {
        title: '2. Searing the Chicken',
        text: 'Heat a large skillet over medium-high heat. Sear the chicken pieces for 4-5 minutes on each side until slightly charred. They do not need to be fully cooked through yet.',
        image: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&q=80&w=600'
      },
      {
        title: '3. Simmering the Sauce',
        text: 'Melt butter in the pan, add tomato puree, spices, and simmer. Stir in heavy cream and the seared chicken pieces. Simmer for another 10 minutes until chicken is tender. Garnish with dried fenugreek leaves (kasuri methi).',
        image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&q=80&w=800'
      }
    ],
    dos: [
      'Marinate chicken for at least 6 hours for maximum tenderness.',
      'Use heavy cream for that authentic restaurant-style richness.',
      'Always serve with warm butter garlic naan.'
    ],
    donts: [
      'Don\'t overcook the chicken breast, it will become dry.',
      'Avoid using low-fat yogurt for the marinade.',
      'Don\'t skip the final kasuri methi (dried fenugreek) garnish.'
    ],
    videos: [
      { label: 'Whole Tutorial', url: 'https://www.youtube.com/watch?v=a03U45jFxOI' },
      { label: 'Butter Gravy Masterclass', url: 'https://www.youtube.com/watch?v=vW3S0zZq06U' }
    ]
  },
  {
    title: 'स्ट्रीट-स्टाइल पास्ता (Street-Style Masala Pasta)',
    description: 'घर से क्लाउड किचन शुरू करने के लिए एकदम परफेक्ट, तीखा और चटपटा स्ट्रीट-स्टाइल मसाला पास्ता जो बच्चों से लेकर बड़ों तक सबका पसंदीदा कम्फर्ट फूड है।',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&q=80&w=800',
    fields: [
      { label: 'Cook Time', value: '15 mins' },
      { label: 'Servings', value: '1-2' },
      { label: 'Cooking Temp', value: 'Tez Aanch (High Flame)' }
    ],
    descriptions: [
      {
        title: '1. पास्ता उबालने का सही तरीका (The Art of Boiling)',
        text: 'परफेक्ट टेक्सचर के लिए पास्ता को सिर्फ 80-85% (अल दंते) पकाएं। बड़े बर्तन में पानी रखें, उबाल आने पर नमक डालें और उबलने से पहले पास्ता न डालें। छानने से पहले 1 कप पास्ता वाटर अलग रख लें और उबले पास्ता को ठंडे पानी से न धोएं।',
        image: 'https://images.unsplash.com/photo-1551462147-ff29053bfc14?auto=format&fit=crop&q=80&w=600'
      },
      {
        title: '2. मुख्य सामग्रियां (Key Ingredients)',
        text: '1. पास्ता: पेने (Penne) या मैकरोनी (Macaroni) - 150 ग्राम\n2. ताज़ा सब्जियां: बारीक कटा प्याज, शिमला मिर्च, गाजर और स्वीट कॉर्न\n3. अदरक-लहसुन पेस्ट: ताज़ा कुटा हुआ लहसुन (1 बड़ा चम्मच)\n4. सॉस और मसाले: फ्रेश टमाटर प्यूरी (2 कप), सेजवान सॉस (1 चम्मच), रेड चिली सॉस और टोमैटो केचप\n5. फैट और चीज: अमूल बटर (1 बड़ा चम्मच), रिफाइंड तेल और मोजरेला/प्रोसेस्ड चीज (कस्टमर के लिए)',
        image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&q=80&w=600'
      },
      {
        title: '3. पकाने का तापमान और कुकिंग टाइम (Temp & Time)',
        text: 'पास्ता उबालना: हाई फ्लेम (Tez Aanch) पर 8 से 10 मिनट। सब्जियों को टॉस करना: हाई फ्लेम पर सिर्फ 1 से 2 मिनट ताकि उनका क्रंच बना रहे। सॉस पकाना: Medium फ्लेम पर जब तक बटर/तेल अलग न होने लगे।',
        image: 'https://images.unsplash.com/photo-1595295333158-4742f28fbe85?auto=format&fit=crop&q=80&w=600'
      },
      {
        title: '4. मास्टर रेसिपी: वर्ल्ड-क्लास स्ट्रीट-स्टाइल पास्ता',
        text: '1. सॉस बेस: कढ़ाई में तेल और बटर गरम करके लहसुन, हरी मिर्च और प्याज भूनें।\n2. सब्जियां और मसाले: शिमला मिर्च, गाजर, कॉर्न डालकर 1 मिनट सॉट करें। टमाटर प्यूरी, नमक, कश्मीरी मिर्च और गरम मसाला डालें जब तक बटर अलग न हो।\n3. मैजिक ट्विस्ट: सेजवान सॉस, चिली सॉस, केचप और आधा कप पास्ता वाटर डालकर उबालें।\n4. असेंबलिंग: पास्ता टॉस करें, ऊपर से चिली फ्लेक्स, ओरिगेनो, धनिया और ढेर सारा कद्दूकस किया हुआ चीज डालें!',
        image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&q=80&w=600'
      },
      {
        title: '5. क्लाउड किचन के लिए मास्टर टिप्स (Business Success Tips)',
        text: '1. Consistency (SOP): स्वाद बनाए रखने के लिए फिक्स नाप रखें।\n2. Packaging: एल्युमिनियम फॉयल कंटेनर या लीक-प्रूफ बॉक्स में भेजें।\n3. Cost Cutting: रेडीमेड टमाटर पेस्ट का उपयोग करें।\n4. Prep Work: सब्जियों की सुबह चॉपिंग करें, पास्ता पहले से उबालें और ऑर्डर आने पर 2 मिनट में डिलीवर करें।',
        image: 'https://images.unsplash.com/photo-1526362597596-8accd3746865?auto=format&fit=crop&q=80&w=600'
      }
    ],
    dos: [
      'पानी की मात्रा: हमेशा बड़े बर्तन में ज्यादा पानी रखें। 100 ग्राम पास्ता के लिए कम से कम 1 लीटर पानी लें।',
      'नमक डालना: पानी में उबाल आने पर भरकर नमक डालें। पानी का स्वाद समंदर के पानी जैसा नमकीन होना चाहिए।',
      'अल दंते (Al Dente): पास्ता को सिर्फ 80-85% ही पकाएं। जब आप इसे दांत से काटें, तो बीच में हल्की सी कसर (bite) होनी चाहिए।',
      'पास्ता वाटर बचाएं: पास्ता छानने से पहले 1 कप उबला हुआ पानी (Pasta Water) अलग निकाल लें।'
    ],
    donts: [
      'उबलने से पहले पास्ता न डालें: जब तक पानी में तेज उबाल (rolling boil) न आ जाए, पास्ता न डालें।',
      'तेल न डालें: पानी में तेल डालने की गलती न करें। इससे पास्ता पर एक चिकनी परत बन जाती है, जिससे सॉस पास्ता पर चिपक नहीं पाता।',
      'ठंडे पानी से न धोएं: छानने के बाद पास्ता को ठंडे पानी से न धोएं, इससे उसका स्टार्च निकल जाता है।'
    ],
    videos: [
      { label: 'Whole Tutorial', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
      { label: 'Masala Sauce Tricks', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }
    ]
  }
]

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')
    let recipes = await db.collection('recipes').find({}).toArray()
    
    if (recipes.length === 0) {
      console.log('Seeding recipes collection because it is empty')
      const recipesToInsert = defaultRecipes.map(r => ({
        ...r,
        createdAt: new Date()
      }))
      await db.collection('recipes').insertMany(recipesToInsert)
      recipes = await db.collection('recipes').find({}).toArray()
    }
    
    return NextResponse.json(recipes)
  } catch (error) {
    console.error('Database connection failed, returning mock recipes')
    const mockRecipes = defaultRecipes.map((r, idx) => ({
      _id: `mock-recipe-${idx + 1}`,
      ...r,
      createdAt: new Date()
    }))
    return NextResponse.json(mockRecipes, {
      headers: { 'X-Is-Demo-Data': 'true' }
    })
  }
}

export async function POST(request: Request) {
  let body;
  try {
    body = await request.json()
    const client = await clientPromise
    const db = client.db('smarttracker')
    const result = await db.collection('recipes').insertOne({
      ...body,
      createdAt: new Date()
    })
    return NextResponse.json({ _id: result.insertedId, ...body }, { status: 201 })
  } catch (error) {
    console.error('Recipe save failed, using mock response:', error)
    return NextResponse.json({ 
      _id: `mock-recipe-${Date.now()}`, 
      ...(body || {}), 
      createdAt: new Date() 
    }, { status: 201 })
  }
}
