import { useState, useCallback, useRef } from 'react'
import {
  ShieldCheck, Upload, FileText, AlertTriangle, CheckCircle2,
  XCircle, Eye, Trash2, ChevronDown, ChevronUp,
  AlertCircle, Fingerprint, Key, Info, RotateCcw, FileSearch, Link2, Link2Off
} from 'lucide-react'
import { extractDocumentData, mergeSides } from './utils/OCR'
import { compareAllDocuments, MATCH_STATUS } from './utils/compare'
import './index.css'

const FIELD_LABELS = {
  name: 'Full Name',
  dob: 'Date of Birth',
  address: 'Address',
  city: 'City',
}

function StatusBadge({ status }) {
  const map = {
    [MATCH_STATUS.MATCH]: { cls: 'status-match', icon: CheckCircle2, label: 'Match' },
    [MATCH_STATUS.FUZZY]: { cls: 'status-fuzzy', icon: AlertTriangle, label: 'Spelling Variation' },
    [MATCH_STATUS.MISMATCH]: { cls: 'status-mismatch', icon: XCircle, label: 'Mismatch' },
    [MATCH_STATUS.MISSING]: { cls: 'status-missing', icon: Info, label: 'Missing' },
  }
  const { cls, icon: Icon, label } = map[status] || map[MATCH_STATUS.MISSING]
  return (
    <span className={`${cls} inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold`}>
      <Icon size={12} />
      {label}
    </span>
  )
}

function DropZone({ onFiles, disabled }) {
  const [dragging, setDragging] = useState(false)
  const [side, setSide] = useState('front')
  const inputRef = useRef()

  const handle = (files) => {
    const valid = Array.from(files).filter(f =>
      ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(f.type)
    )
    if (valid.length) onFiles(valid, side)
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Document Side:</p>
        {['front', 'back', 'full'].map(s => (
          <button key={s} onClick={() => setSide(s)} style={{
            background: side === s ? 'var(--accent)' : 'var(--surface2)',
            border: `1px solid ${side === s ? 'var(--accent)' : 'var(--border)'}`,
            color: side === s ? 'white' : 'var(--text)',
            borderRadius: 8,
            padding: '6px 14px',
            cursor: 'pointer',
            fontSize: '0.78rem',
            fontWeight: 600,
            transition: 'all 0.2s',
            textTransform: 'capitalize'
          }}>
            {s}
          </button>
        ))}
      </div>
      <div
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files) }}
        style={{
          border: `2px dashed ${dragging ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 16,
          padding: '48px 24px',
          textAlign: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          background: dragging ? 'rgba(59,130,246,0.05)' : 'var(--surface)',
          transition: 'all 0.2s',
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf"
          style={{ display: 'none' }} onChange={e => handle(e.target.files)} disabled={disabled} />
        <div style={{
          width: 60, height: 60, borderRadius: 14,
          background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(6,182,212,0.15))',
          display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px'
        }}>
          <Upload size={26} style={{ color: 'var(--accent)' }} />
        </div>
        <p style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '1.05rem' }}>
          Drop documents here or click to browse
        </p>
        <p style={{ margin: '8px 0 0', color: 'var(--muted)', fontSize: '0.85rem' }}>
          Aadhaar Card, Voter ID, PAN Card, Passport, Driving License — JPEG, PNG, PDF
        </p>
      </div>
    </div>
  )
}

function DocCard({ doc, onRemove, onLink, linkedTo }) {
  const [preview, setPreview] = useState(false)
  return (
    <div className="doc-card fade-up" style={{ padding: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
      <div style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0, background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <FileText size={20} style={{ color: 'var(--accent)' }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontWeight: 500, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.file.name}</p>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.78rem', marginTop: 2 }}>
          {(doc.file.size / 1024).toFixed(0)} KB · {doc.file.type.split('/')[1]?.toUpperCase()} · <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{doc.side}</span>{linkedTo ? ` (paired with ${linkedTo})` : ''}
        </p>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {doc.file.type.startsWith('image/') && (
          <button onClick={() => setPreview(p => !p)} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--muted)', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem' }}>
            <Eye size={13} /> Preview
          </button>
        )}
        {doc.side !== 'full' && (
          <button onClick={() => onLink(doc.id)} style={{ background: linkedTo ? 'rgba(16,185,129,0.1)' : 'var(--surface2)', border: linkedTo ? '1px solid rgba(16,185,129,0.3)' : '1px solid var(--border)', color: linkedTo ? '#10b981' : 'var(--muted)', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem' }} title={linkedTo ? 'Unlink' : 'Link with another side'}>
            {linkedTo ? <Link2 size={13} /> : <Link2Off size={13} />}
          </button>
        )}
        <button onClick={onRemove} style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: 'var(--danger)', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
          <Trash2 size={14} />
        </button>
      </div>
      {preview && (
        <div onClick={() => setPreview(false)} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <img src={URL.createObjectURL(doc.file)} alt="preview" style={{ maxWidth: '90vw', maxHeight: '85vh', borderRadius: 12 }} />
        </div>
      )}
    </div>
  )
}

function ExtractionCard({ result }) {
  const [open, setOpen] = useState(true)
  const f = result.fields
  const isPaired = result.isPaired && (f?._frontData || f?._backData)

  const getFieldSource = (key) => {
    if (!isPaired) return null
    if (f?._frontData?.[key]) return 'front'
    if (f?._backData?.[key]) return 'back'
    return null
  }

  return (
    <div className="doc-card fade-up" style={{ overflow: 'hidden' }}>
      <div onClick={() => setOpen(o => !o)} style={{ padding: '14px 18px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, borderBottom: open ? '1px solid var(--border)' : 'none' }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, flexShrink: 0, background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(6,182,212,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FileSearch size={16} style={{ color: 'var(--accent2)' }} />
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '0.95rem' }}>{f?.documentType || 'Unknown Document'}</p>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{result.docName}</p>
        </div>
        {open ? <ChevronUp size={16} style={{ color: 'var(--muted)' }} /> : <ChevronDown size={16} style={{ color: 'var(--muted)' }} />}
      </div>
      {open && (
        <div style={{ padding: '14px 18px' }}>
          {isPaired && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
              {/* Front Side */}
              <div>
                <p style={{ margin: '0 0 10px', color: 'rgba(59,130,246,0.8)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>📄 Front Side</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Object.entries(FIELD_LABELS).map(([key, label]) => (
                    getFieldSource(key) === 'front' && (
                      <div key={key} style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 8, padding: '10px 12px' }}>
                        <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</p>
                        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', wordBreak: 'break-word', lineHeight: 1.4 }}>
                          {f?.[key] || <span style={{ color: 'var(--muted)' }}>—</span>}
                        </p>
                      </div>
                    )
                  ))}
                </div>
              </div>

              {/* Back Side */}
              <div>
                <p style={{ margin: '0 0 10px', color: 'rgba(139,92,246,0.8)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>📋 Back Side</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {Object.entries(FIELD_LABELS).map(([key, label]) => (
                    getFieldSource(key) === 'back' && (
                      <div key={key} style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 8, padding: '10px 12px' }}>
                        <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</p>
                        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', wordBreak: 'break-word', lineHeight: 1.4 }}>
                          {f?.[key] || <span style={{ color: 'var(--muted)' }}>—</span>}
                        </p>
                      </div>
                    )
                  ))}
                </div>
              </div>
            </div>
          )}

          {!isPaired && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {Object.entries(FIELD_LABELS).map(([key, label]) => (
                <div key={key} style={{ background: 'var(--surface2)', borderRadius: 10, padding: '10px 14px' }}>
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</p>
                  <p style={{ margin: '4px 0 0', fontSize: '0.85rem', wordBreak: 'break-word', lineHeight: 1.4 }}>
                    {f?.[key] || <span style={{ color: 'var(--muted)' }}>Not found</span>}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ComparisonRow({ fieldKey, label, result }) {
  const [open, setOpen] = useState(result.status === MATCH_STATUS.FUZZY || result.status === MATCH_STATUS.MISMATCH)
  const hasNotes = result.notes && !['Not found in any document', 'Only present in one document'].includes(result.notes)
  return (
    <div style={{ borderBottom: '1px solid var(--border)' }}>
      <div onClick={() => hasNotes && setOpen(o => !o)} style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12, cursor: hasNotes ? 'pointer' : 'default' }}>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</p>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {result.values?.map((v, i) => (
              <span key={i} style={{ background: 'var(--surface2)', borderRadius: 6, padding: '3px 10px', fontSize: '0.82rem', border: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--muted)', fontSize: '0.7rem' }}>{v.docName}: </span>
                {v.value || <span style={{ color: 'var(--muted)' }}>—</span>}
              </span>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <StatusBadge status={result.status} />
          {hasNotes && (open ? <ChevronUp size={14} style={{ color: 'var(--muted)' }} /> : <ChevronDown size={14} style={{ color: 'var(--muted)' }} />)}
        </div>
      </div>
      {open && hasNotes && (
        <div style={{ padding: '0 18px 14px' }}>
          {result.notes.split(' | ').map((note, i) => (
            <div key={i} style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)', borderRadius: 8, padding: '8px 12px', marginBottom: 6, fontSize: '0.82rem', color: '#fcd34d' }}>
              ⚠ {note}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function OverallBadge({ verdict }) {
  const map = {
    verified: { icon: ShieldCheck, color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.25)', label: 'All Documents Verified', sub: 'All fields match across documents' },
    warning: { icon: AlertTriangle, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)', label: 'Spelling Variations Detected', sub: 'Possible spelling errors found — review highlighted fields' },
    critical: { icon: XCircle, color: '#ef4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.25)', label: 'Critical Mismatches Found', sub: 'Significant differences detected — manual review required' },
  }
  const { icon: Icon, color, bg, border, label, sub } = map[verdict] || map.warning
  return (
    <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: 14, padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ width: 52, height: 52, borderRadius: 12, background: bg, border: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: `0 0 20px ${color}33` }}>
        <Icon size={26} style={{ color }} />
      </div>
      <div>
        <p style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '1.1rem', color }}>{label}</p>
        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)' }}>{sub}</p>
      </div>
    </div>
  )
}

export default function App() {
  const apiKey = import.meta.env.VITE_GEMINI_API
  const [docs, setDocs] = useState([])
  const [pairs, setPairs] = useState([]) // [{ front: id, back: id }]
  const [extractions, setExtractions] = useState([])
  const [comparison, setComparison] = useState(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [errors, setErrors] = useState([])
  const [step, setStep] = useState('upload')
  const [linkMode, setLinkMode] = useState(null) // id of doc waiting to be paired

  const addFiles = useCallback((files, side) => {
    const newDocs = files.map(f => ({ id: crypto.randomUUID(), file: f, side: side || 'full' }))
    setDocs(prev => [...prev, ...newDocs])
  }, [])

  const handleLinkDoc = (docId) => {
    if (!linkMode) {
      setLinkMode(docId)
      return
    }

    const doc1 = docs.find(d => d.id === linkMode)
    const doc2 = docs.find(d => d.id === docId)

    if (doc1 && doc2 && doc1.side !== doc2.side && doc1.side !== 'full' && doc2.side !== 'full') {
      const isValidPair = (doc1.side === 'front' && doc2.side === 'back') || (doc1.side === 'back' && doc2.side === 'front')
      if (isValidPair) {
        setPairs(prev => [...prev, { front: doc1.side === 'front' ? linkMode : docId, back: doc1.side === 'back' ? linkMode : docId }])
      }
    }
    setLinkMode(null)
  }

  const getPairedDocName = (docId) => {
    const pair = pairs.find(p => p.front === docId || p.back === docId)
    if (!pair) return null
    const otherId = pair.front === docId ? pair.back : pair.front
    return docs.find(d => d.id === otherId)?.file.name
  }

  const analyze = async () => {
    if (docs.length < 2) return
    setLoading(true)
    setErrors([])
    setProgress({ current: 0, total: docs.length })
    const results = []
    const errs = []
    const processed = new Set()

    // Process paired documents first
    for (const pair of pairs) {
      const frontDoc = docs.find(d => d.id === pair.front)
      const backDoc = docs.find(d => d.id === pair.back)

      if (!frontDoc || !backDoc || processed.has(frontDoc.id) || processed.has(backDoc.id)) continue

      processed.add(frontDoc.id)
      processed.add(backDoc.id)
      setProgress(p => ({ ...p, current: p.current + 2 }))

      try {
        const frontData = await extractDocumentData(frontDoc.file, apiKey)
        const backData = await extractDocumentData(backDoc.file, apiKey)
        const merged = mergeSides(frontData, backData)
        results.push({ docName: `${frontDoc.file.name} + ${backDoc.file.name}`, fields: merged, isPaired: true })
      } catch (e) {
        errs.push(`${frontDoc.file.name} / ${backDoc.file.name}: ${e.message}`)
      }
    }

    // Process unpaired documents
    for (const doc of docs) {
      if (processed.has(doc.id)) continue

      setProgress(p => ({ ...p, current: p.current + 1 }))
      try {
        const data = await extractDocumentData(doc.file, apiKey)
        results.push({ docName: doc.file.name, fields: data, isPaired: false })
      } catch (e) {
        errs.push(`${doc.file.name}: ${e.message}`)
      }
    }

    setExtractions(results)
    if (results.length >= 2) {
      const cmp = compareAllDocuments(results.map(r => ({
        name: r.fields?.documentType || r.docName,
        fields: { name: r.fields?.name, dob: r.fields?.dob, address: r.fields?.address, city: r.fields?.city }
      })))
      setComparison(cmp)
      setStep('result')
    }
    if (errs.length) setErrors(errs)
    setLoading(false)
  }

  const reset = () => { setDocs([]); setPairs([]); setExtractions([]); setComparison(null); setErrors([]); setStep('upload'); setLinkMode(null) }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
        <div style={{ position: 'absolute', top: -180, left: '50%', transform: 'translateX(-50%)', width: 800, height: 400, background: 'radial-gradient(ellipse, rgba(59,130,246,0.08) 0%, transparent 70%)' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg, transparent, rgba(59,130,246,0.4), transparent)' }} />
      </div>

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 960, margin: '0 auto', padding: '0 20px 80px' }}>
        {/* Header */}
        <header style={{ padding: '40px 0 36px', display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 50, height: 50, borderRadius: 13, background: 'linear-gradient(135deg, var(--accent), var(--accent2))', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 0 28px rgba(59,130,246,0.45)' }}>
            <Fingerprint size={26} color="white" />
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '1.6rem', background: 'linear-gradient(90deg, #e2e8f0, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              DocVerify AI
            </h1>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.83rem' }}>
              AI-powered identity document cross-verification
            </p>
          </div>
          {step === 'result' && (
            <button onClick={reset} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 9, padding: '9px 18px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', fontFamily: 'Syne, sans-serif', fontWeight: 600 }}>
              <RotateCcw size={14} /> New Analysis
            </button>
          )}
        </header>

        {step === 'upload' && (
          <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Info banner */}
            <div style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 12, padding: '14px 18px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Info size={16} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'rgba(226,232,240,0.7)', lineHeight: 1.6 }}>
                This tool extracts Name, Date of Birth, Address, and City from identity documents and cross-compares them — detecting exact matches, subtle spelling variations (e.g. <em>Sameesha</em> vs <em>Samisha</em>), and clear mismatches.
              </p>
            </div>

            {/* API Key */}
            {/* <div className="doc-card" style={{ padding: '18px 20px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                <Key size={13} /> Gemini API Key
              </label>
              <input type="password" placeholder="AIza..." value={apiKey} onChange={e => setApiKey(e.target.value)}
                style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', color: 'var(--text)', fontSize: '0.9rem', outline: 'none', fontFamily: 'monospace' }} />
              <p style={{ margin: '8px 0 0', color: 'var(--muted)', fontSize: '0.78rem' }}>Your Gemini API key is used only in this session and never stored.</p>
            </div> */}

            <DropZone onFiles={addFiles} disabled={loading} />

            {docs.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {docs.length} Document{docs.length !== 1 ? 's' : ''} Ready {pairs.length > 0 && `(${pairs.length} pairs)`}
                </p>
                {docs.map(doc => (
                  <DocCard
                    key={doc.id}
                    doc={doc}
                    onRemove={() => setDocs(prev => prev.filter(d => d.id !== doc.id))}
                    onLink={handleLinkDoc}
                    linkedTo={getPairedDocName(doc.id)}
                  />
                ))}
                {linkMode && <p style={{ margin: 0, padding: '10px 14px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 8, color: '#fcd34d', fontSize: '0.8rem' }}>✓ Click another document to pair</p>}
              </div>
            )}

            {errors.length > 0 && (
              <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 12, padding: '14px 18px' }}>
                {errors.map((e, i) => <p key={i} style={{ margin: 0, color: '#fca5a5', fontSize: '0.85rem' }}>⚠ {e}</p>)}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button className="btn-primary" disabled={docs.length < 2 || loading} onClick={analyze}
                style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {loading
                  ? <><div className="spinner" /> Extracting {progress.current}/{progress.total}…</>
                  : <><ShieldCheck size={16} /> Analyze & Compare</>}
              </button>
              {docs.length < 2 && <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.82rem' }}>Upload at least 2 documents to compare</p>}
            </div>
          </div>
        )}

        {step === 'result' && comparison && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <OverallBadge verdict={comparison.overall} />

            {errors.length > 0 && (
              <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 12, padding: '14px 18px' }}>
                {errors.map((e, i) => <p key={i} style={{ margin: 0, color: '#fca5a5', fontSize: '0.85rem' }}>⚠ {e}</p>)}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>
              {/* Extractions */}
              <div>
                <p style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: '0.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Extracted Fields</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {extractions.map((r, i) => <ExtractionCard key={i} result={r} />)}
                </div>
              </div>

              {/* Comparison */}
              <div>
                <p style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: '0.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Cross-Document Comparison</p>
                <div className="doc-card" style={{ overflow: 'hidden', marginBottom: 12 }}>
                  {Object.entries(comparison.fields).map(([key, val]) => (
                    <ComparisonRow key={key} fieldKey={key} label={FIELD_LABELS[key]} result={val} />
                  ))}
                </div>

                {/* Legend */}
                <div className="doc-card" style={{ padding: '14px 18px' }}>
                  <p style={{ margin: '0 0 10px', fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Status Legend</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      { status: MATCH_STATUS.MATCH, desc: 'Exact match across all documents' },
                      { status: MATCH_STATUS.FUZZY, desc: 'Spelling variation — phonetically similar (e.g. Sameesha / Samisha)' },
                      { status: MATCH_STATUS.MISMATCH, desc: 'Clearly different values — requires manual review' },
                      { status: MATCH_STATUS.MISSING, desc: 'Field absent in one or more documents' },
                    ].map(({ status, desc }) => (
                      <div key={status} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <div style={{ flexShrink: 0, marginTop: 2 }}><StatusBadge status={status} /></div>
                        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--muted)', lineHeight: 1.5 }}>{desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
