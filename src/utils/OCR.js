import { GoogleGenAI } from '@google/genai'


const PROMPT = `You are an expert identity document parser.
Analyze this identity document image and extract the following fields with high accuracy.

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
- For name, include all parts (first, middle, last)`

export async function extractDocumentData(file, apiKey) {
  const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API })

  const base64 = await fileToBase64(file)
  const mimeType = file.type.startsWith('image/') ? file.type : 'image/jpeg'

  const result = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64,
            },
          },
          { text: PROMPT },
        ],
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
