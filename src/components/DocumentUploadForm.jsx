import { useState, useRef } from 'react'
import { Upload, X, Check, Eye } from 'lucide-react'

const DOCUMENTS = [
  { id: 'aadhaar', name: 'Aadhaar Card', hasFrontBack: true, color: '#3b82f6' },
  { id: 'pan', name: 'PAN Card', hasFrontBack: false, color: '#8b5cf6' },
  { id: 'voter', name: 'Voter ID', hasFrontBack: true, color: '#06b6d4' },
  { id: 'license', name: 'Driving License', hasFrontBack: false, color: '#f59e0b' },
  { id: 'marksheet', name: '10th Marksheet', hasFrontBack: false, color: '#ec4899' },
]

function DocumentUploadBox({ doc, onFileSelect, files, onRemove, onPreview }) {
  const [dragging, setDragging] = useState(false)
  const frontInputRef = useRef()
  const backInputRef = useRef()

  const handleDragOver = (e) => {
    e.preventDefault()
    setDragging(true)
  }

  const handleDragLeave = () => {
    setDragging(false)
  }

  const handleDrop = (e, side) => {
    e.preventDefault()
    setDragging(false)
    const droppedFiles = Array.from(e.dataTransfer.files)
    const valid = droppedFiles.filter(f =>
      ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(f.type)
    )
    if (valid.length) {
      valid.forEach(file => onFileSelect(doc.id, side, file))
    }
  }

  const handleInputChange = (e, side) => {
    const selectedFiles = Array.from(e.target.files)
    const valid = selectedFiles.filter(f =>
      ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(f.type)
    )
    if (valid.length) {
      valid.forEach(file => onFileSelect(doc.id, side, file))
    }
  }

  const frontFile = files[doc.id]?.front
  const backFile = files[doc.id]?.back

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 12,
      padding: 20,
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }}>
        <div style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          background: `${doc.color}20`,
          border: `2px solid ${doc.color}40`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}>
          <span style={{ fontSize: '1.2rem' }}>
            {doc.id === 'aadhaar' && '🆔'}
            {doc.id === 'pan' && '💳'}
            {doc.id === 'voter' && '🗳️'}
            {doc.id === 'license' && '🚗'}
            {doc.id === 'marksheet' && '📜'}
          </span>
        </div>
        <div>
          <p style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '0.95rem' }}>
            {doc.name}
          </p>
          <p style={{ margin: '2px 0 0', color: 'var(--muted)', fontSize: '0.75rem' }}>
            {doc.hasFrontBack ? 'Front & Back' : 'Single Page'}
          </p>
        </div>
      </div>

      {/* Upload Areas */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: doc.hasFrontBack ? '1fr 1fr' : '1fr',
        gap: 12
      }}>
        {/* Front Side */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, 'front')}
          onClick={() => frontInputRef.current?.click()}
          style={{
            border: dragging ? `2px solid ${doc.color}` : '2px dashed var(--border)',
            borderRadius: 10,
            padding: 16,
            textAlign: 'center',
            cursor: 'pointer',
            background: frontFile ? `${doc.color}08` : dragging ? `${doc.color}08` : 'var(--surface2)',
            transition: 'all 0.2s'
          }}
        >
          <input
            ref={frontInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => handleInputChange(e, 'front')}
            style={{ display: 'none' }}
          />

          {frontFile ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: `${doc.color}20`,
                border: `2px solid ${doc.color}40`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto'
              }}>
                <Check size={18} style={{ color: doc.color }} />
              </div>
              <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 600, color: doc.color }}>
                {frontFile.name.slice(0, 20)}
                {frontFile.name.length > 20 ? '...' : ''}
              </p>
              <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--muted)' }}>
                {(frontFile.size / 1024).toFixed(0)} KB
              </p>
              <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onPreview(frontFile)
                  }}
                  style={{
                    background: 'transparent',
                    border: `1px solid ${doc.color}40`,
                    borderRadius: 4,
                    padding: '4px 8px',
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                    color: doc.color,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3
                  }}
                >
                  <Eye size={12} /> Preview
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onRemove(doc.id, 'front')
                  }}
                  style={{
                    background: 'rgba(239,68,68,0.1)',
                    border: '1px solid rgba(239,68,68,0.2)',
                    borderRadius: 4,
                    padding: '4px 8px',
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                    color: '#ef4444'
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <Upload size={20} style={{ color: 'var(--muted)' }} />
              <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 600, color: 'var(--muted)' }}>
                {doc.hasFrontBack ? 'Front Side' : 'Upload Document'}
              </p>
              <p style={{ margin: 0, fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)' }}>
                Drag or click
              </p>
            </div>
          )}
        </div>

        {/* Back Side */}
        {doc.hasFrontBack && (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, 'back')}
            onClick={() => backInputRef.current?.click()}
            style={{
              border: dragging ? `2px solid ${doc.color}` : '2px dashed var(--border)',
              borderRadius: 10,
              padding: 16,
              textAlign: 'center',
              cursor: 'pointer',
              background: backFile ? `${doc.color}08` : dragging ? `${doc.color}08` : 'var(--surface2)',
              transition: 'all 0.2s'
            }}
          >
            <input
              ref={backInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => handleInputChange(e, 'back')}
              style={{ display: 'none' }}
            />

            {backFile ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: `${doc.color}20`,
                  border: `2px solid ${doc.color}40`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto'
                }}>
                  <Check size={18} style={{ color: doc.color }} />
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 600, color: doc.color }}>
                  {backFile.name.slice(0, 20)}
                  {backFile.name.length > 20 ? '...' : ''}
                </p>
                <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--muted)' }}>
                  {(backFile.size / 1024).toFixed(0)} KB
                </p>
                <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onPreview(backFile)
                    }}
                    style={{
                      background: 'transparent',
                      border: `1px solid ${doc.color}40`,
                      borderRadius: 4,
                      padding: '4px 8px',
                      cursor: 'pointer',
                      fontSize: '0.7rem',
                      color: doc.color,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 3
                    }}
                  >
                    <Eye size={12} /> Preview
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onRemove(doc.id, 'back')
                    }}
                    style={{
                      background: 'rgba(239,68,68,0.1)',
                      border: '1px solid rgba(239,68,68,0.2)',
                      borderRadius: 4,
                      padding: '4px 8px',
                      cursor: 'pointer',
                      fontSize: '0.7rem',
                      color: '#ef4444'
                    }}
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <Upload size={20} style={{ color: 'var(--muted)' }} />
                <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 600, color: 'var(--muted)' }}>
                  Back Side
                </p>
                <p style={{ margin: 0, fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)' }}>
                  Drag or click
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Status */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 12px',
        background: 'var(--surface2)',
        borderRadius: 8,
        fontSize: '0.75rem',
        color: 'var(--muted)'
      }}>
        {frontFile && backFile && !doc.hasFrontBack ? (
          <>
            <Check size={14} style={{ color: '#10b981' }} />
            <span>Document ready for analysis</span>
          </>
        ) : frontFile && backFile && doc.hasFrontBack ? (
          <>
            <Check size={14} style={{ color: '#10b981' }} />
            <span>Both sides ready</span>
          </>
        ) : frontFile || backFile ? (
          <>
            <span style={{ color: '#f59e0b' }}>⚠️</span>
            <span>
              {doc.hasFrontBack
                ? backFile ? 'Front side missing' : 'Back side missing'
                : 'Ready'}
            </span>
          </>
        ) : (
          <>
            <span style={{ color: 'var(--muted)' }}>○</span>
            <span>{doc.hasFrontBack ? 'Waiting for front & back' : 'Waiting for document'}</span>
          </>
        )}
      </div>
    </div>
  )
}

export default function DocumentUploadForm({ onSubmit, loading }) {
  const [files, setFiles] = useState({})
  const [preview, setPreview] = useState(null)

  const handleFileSelect = (docId, side, file) => {
    setFiles(prev => ({
      ...prev,
      [docId]: {
        ...prev[docId],
        [side]: file
      }
    }))
  }

  const handleRemove = (docId, side) => {
    setFiles(prev => ({
      ...prev,
      [docId]: {
        ...prev[docId],
        [side]: null
      }
    }))
  }

  const handlePreview = (file) => {
    setPreview(file)
  }

  const getAllFiles = () => {
    const allFiles = []
    Object.entries(files).forEach(([docId, sides]) => {
      if (sides.front) {
        allFiles.push({ file: sides.front, docId, side: 'front' })
      }
      if (sides.back) {
        allFiles.push({ file: sides.back, docId, side: 'back' })
      }
    })
    return allFiles
  }

  const getCompletedCount = () => {
    let count = 0
    Object.entries(files).forEach(([docId, sides]) => {
      const doc = DOCUMENTS.find(d => d.id === docId)
      if (doc?.hasFrontBack) {
        if (sides.front && sides.back) count++
      } else {
        if (sides.front) count++
      }
    })
    return count
  }

  const allFiles = getAllFiles()
  const completedCount = getCompletedCount()
  const canAnalyze = completedCount >= 2

  return (
    <>
      {/* Form Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 16,
        marginBottom: 24
      }}>
        {DOCUMENTS.map(doc => (
          <DocumentUploadBox
            key={doc.id}
            doc={doc}
            onFileSelect={handleFileSelect}
            files={files}
            onRemove={handleRemove}
            onPreview={handlePreview}
          />
        ))}
      </div>

      {/* Summary */}
      <div style={{
        background: 'var(--surface2)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16
      }}>
        <div>
          <p style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '0.95rem' }}>
            {completedCount} of 5 documents ready
          </p>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: '0.82rem' }}>
            Upload at least 2 complete documents to analyze
          </p>
        </div>
        <button
          onClick={() => onSubmit(allFiles)}
          disabled={!canAnalyze || loading}
          style={{
            background: canAnalyze && !loading ? 'linear-gradient(135deg, #667eea, #764ba2)' : 'var(--surface)',
            border: canAnalyze && !loading ? 'none' : '1px solid var(--border)',
            color: canAnalyze && !loading ? 'white' : 'var(--muted)',
            borderRadius: 8,
            padding: '10px 24px',
            cursor: canAnalyze && !loading ? 'pointer' : 'not-allowed',
            fontWeight: 600,
            fontSize: '0.9rem',
            transition: 'all 0.2s',
            whiteSpace: 'nowrap'
          }}
        >
          {loading ? 'Analyzing...' : 'Analyze Documents'}
        </button>
      </div>

      {/* Preview Modal */}
      {preview && (
        <div
          onClick={() => setPreview(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <img
            src={URL.createObjectURL(preview)}
            alt="preview"
            style={{
              maxWidth: '90vw',
              maxHeight: '85vh',
              borderRadius: 12,
              cursor: 'default'
            }}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  )
}
