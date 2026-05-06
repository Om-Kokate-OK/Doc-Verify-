import { GoogleGenAI } from '@google/genai'


const PROMPT = `You are an expert identity document parser.
You will receive 1-2 images for the SAME document (front and optional back).
Analyze all provided images together and extract the following fields with high accuracy.

Return ONLY valid JSON, no markdown, no explanation:
{
  "documentType": "type of document (e.g. Aadhaar Card, Voter ID, PAN Card, Passport, Driving License, etc.)",
  "name": "Full name exactly as printed",
  "dob": "Date of birth in DD/MM/YYYY format if available, else null",
  "address": "Full address as printed, else null",
  "city": "City name only, else null",
  "idNumber": "Document ID/number if visible, else null"
}

Important:
- Extract text EXACTLY as it appears, do not correct spelling
- If a field is not present, use null
- For name, include all parts (first, middle, last)
- If front and back both contain fields, prefer the front for name/dob and use back for address/id if missing`

const BATCH_PROMPT = `You are an expert identity document parser.
You will receive images for MULTIPLE documents in a single request.
Each image is preceded by a text label:
"DOC:<docId> SIDE:<side> NAME:<fileName>"

Group images by DOC id and extract fields for each document.
Return ONLY valid JSON array, no markdown, no explanation:
[
  {
    "docId": "document id from label",
    "documentType": "type of document",
    "name": "Full name exactly as printed",
    "dob": "Date of birth in DD/MM/YYYY format if available, else null",
    "address": "Full address as printed, else null",
    "city": "City name only, else null",
    "idNumber": "Document ID/number if visible, else null"
  }
]

Important:
- Extract text EXACTLY as it appears, do not correct spelling
- If a field is not present, use null
- For name, include all parts (first, middle, last)
- If front and back both contain fields, prefer the front for name/dob and use back for address/id if missing`

export async function extractDocumentData(files, apiKey) {
  const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API })

  const fileList = Array.isArray(files) ? files.filter(Boolean) : [files].filter(Boolean)
  if (fileList.length === 0) {
    throw new Error('No files provided for extraction')
  }

  const encoded = await Promise.all(fileList.map(async (file) => {
    const base64 = await fileToBase64(file)
    const mimeType = file.type.startsWith('image/') ? file.type : 'image/jpeg'
    return { base64, mimeType }
  }))

  const parts = encoded.map((item) => ({
    inlineData: {
      mimeType: item.mimeType,
      data: item.base64,
    },
  }))
  parts.push({ text: PROMPT })

  const result = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts,
      },
    ],
  })

  const text = result.text || ''
  const clean = text.replace(/```json|```/g, '').trim()

  try {
    return JSON.parse(clean)
  } catch {
    const match = clean.match(/\{[\s\S]*\}/)
    if (match) return JSON.parse(match[0])
    throw new Error('Failed to parse extraction response')
  }
}

export async function extractBatchDocumentData(items, apiKey) {
  const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API })
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('No files provided for batch extraction')
  }

  const parts = []
  for (const item of items) {
    const { docId, side, file } = item
    const base64 = await fileToBase64(file)
    const mimeType = file.type.startsWith('image/') ? file.type : 'image/jpeg'
    parts.push({ text: `DOC:${docId} SIDE:${side} NAME:${file.name}` })
    parts.push({ inlineData: { mimeType, data: base64 } })
  }
  parts.push({ text: BATCH_PROMPT })

  const result = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts,
      },
    ],
  })

  const text = result.text || ''
  const clean = text.replace(/```json|```/g, '').trim()

  try {
    const parsed = JSON.parse(clean)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch {
    const match = clean.match(/\[[\s\S]*\]/)
    if (match) return JSON.parse(match[0])
    throw new Error('Failed to parse batch extraction response')
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// Merge front and back side extraction data
export function mergeSides(frontData, backData) {
  if (!frontData && !backData) return null
  if (!frontData) return backData
  if (!backData) return frontData

  // Prefer front data for personal info, combine IDs from both
  return {
    documentType: frontData.documentType || backData.documentType,
    name: frontData.name || backData.name,
    dob: frontData.dob || backData.dob,
    address: frontData.address || backData.address,
    city: frontData.city || backData.city,
    idNumber: frontData.idNumber || backData.idNumber,
    _frontData: frontData,
    _backData: backData,
  }
}
