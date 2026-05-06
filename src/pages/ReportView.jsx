import { useState } from 'react'
import {
  Download, FileJson, FileText, Eye, EyeOff,
  AlertCircle, CheckCircle, AlertTriangle, XCircle
} from 'lucide-react'
import { generateReport, exportReportAsJSON, exportReportAsCSV, exportReportAsHTML } from '../utils/report'
import { MATCH_STATUS } from '../utils/compare'

const STATUS_CONFIG = {
  [MATCH_STATUS.MATCH]: {
    icon: CheckCircle,
    color: '#10b981',
    bg: 'rgba(16,185,129,0.1)',
    border: 'rgba(16,185,129,0.3)',
    label: 'Match'
  },
  [MATCH_STATUS.FUZZY]: {
    icon: AlertTriangle,
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.1)',
    border: 'rgba(245,158,11,0.3)',
    label: 'Spelling Variation'
  },
  [MATCH_STATUS.MISMATCH]: {
    icon: XCircle,
    color: '#ef4444',
    bg: 'rgba(239,68,68,0.1)',
    border: 'rgba(239,68,68,0.3)',
    label: 'Mismatch'
  },
  [MATCH_STATUS.MISSING]: {
    icon: AlertCircle,
    color: '#6c757d',
    bg: 'rgba(108,117,125,0.1)',
    border: 'rgba(108,117,125,0.3)',
    label: 'Missing'
  }
}

function StatusBadgeSmall({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG[MATCH_STATUS.MISSING]
  const Icon = config.icon
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '4px 10px',
      background: config.bg,
      border: `1px solid ${config.border}`,
      borderRadius: 6,
      fontSize: '0.75rem',
      fontWeight: 600,
      color: config.color
    }}>
      <Icon size={12} />
      {config.label}
    </div>
  )
}

export default function ReportView({ documents, comparisonResults, extractions }) {
  const [showDetails, setShowDetails] = useState({})
  const [expandedField, setExpandedField] = useState(null)

  const report = generateReport(documents, comparisonResults)

  const downloadReport = (format) => {
    let content, filename, mimeType

    if (format === 'json') {
      content = exportReportAsJSON(report)
      filename = `docverify-report-${Date.now()}.json`
      mimeType = 'application/json'
    } else if (format === 'csv') {
      content = exportReportAsCSV(report)
      filename = `docverify-report-${Date.now()}.csv`
      mimeType = 'text/csv'
    } else if (format === 'html') {
      content = exportReportAsHTML(report)
      filename = `docverify-report-${Date.now()}.html`
      mimeType = 'text/html'
    }

    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Export Section */}
      <div style={{
        background: 'rgba(59,130,246,0.05)',
        border: '1px solid rgba(59,130,246,0.2)',
        borderRadius: 12,
        padding: '18px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div>
          <p style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '0.95rem' }}>
            📥 Export Report
          </p>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: '0.82rem' }}>
            Download verification results in your preferred format
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => downloadReport('json')}
            style={{
              background: 'var(--surface2)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '8px 14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text)',
              transition: 'all 0.2s'
            }}
          >
            <FileJson size={14} /> JSON
          </button>
          <button
            onClick={() => downloadReport('csv')}
            style={{
              background: 'var(--surface2)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '8px 14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text)',
              transition: 'all 0.2s'
            }}
          >
            <FileText size={14} /> CSV
          </button>
          <button
            onClick={() => downloadReport('html')}
            style={{
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              border: 'none',
              borderRadius: 8,
              padding: '8px 14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'white',
              transition: 'all 0.2s'
            }}
          >
            <Download size={14} /> HTML Report
          </button>
        </div>
      </div>

      {/* Metadata */}
      <div style={{
        background: 'var(--surface2)',
        borderRadius: 12,
        padding: '18px 20px',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: 16
      }}>
        <div>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            📄 Documents Analyzed
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '1.2rem', fontWeight: 700 }}>
            {report.metadata.documentCount}
          </p>
        </div>
        <div>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            ⏰ Generated
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '0.9rem' }}>
            {report.metadata.generatedAt}
          </p>
        </div>
        <div>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            ✓ Verdict
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '0.9rem', fontWeight: 600, color: comparisonResults.overall === 'verified' ? '#10b981' : comparisonResults.overall === 'warning' ? '#f59e0b' : '#ef4444' }}>
            {comparisonResults.overall.toUpperCase()}
          </p>
        </div>
      </div>

      {/* Document Details Table */}
      <div style={{
        background: 'var(--surface)',
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid var(--border)'
      }}>
        <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border)' }}>
          <p style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '0.95rem' }}>
            📄 Document Details
          </p>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '0.82rem'
          }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '12px 20px', textAlign: 'left', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.06em' }}>#</th>
                <th style={{ padding: '12px 20px', textAlign: 'left', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.06em' }}>Document</th>
                <th style={{ padding: '12px 20px', textAlign: 'left', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.06em' }}>Type</th>
                <th style={{ padding: '12px 20px', textAlign: 'left', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.06em' }}>Full Name</th>
                <th style={{ padding: '12px 20px', textAlign: 'left', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.06em' }}>DOB</th>
                <th style={{ padding: '12px 20px', textAlign: 'center', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.06em' }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {report.documentDetails.map((doc, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '14px 20px', color: 'var(--muted)' }}>{doc.index}</td>
                  <td style={{ padding: '14px 20px', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {doc.name}
                  </td>
                  <td style={{ padding: '14px 20px', fontSize: '0.78rem', color: 'rgba(59,130,246,0.8)' }}>
                    {doc.type}
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    {doc.fields.fullName.value || '-'}
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    {doc.fields.dateOfBirth.value || '-'}
                  </td>
                  <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                    <button
                      onClick={() => setShowDetails(prev => ({ ...prev, [idx]: !prev[idx] }))}
                      style={{
                        background: 'var(--surface2)',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        padding: '4px 8px',
                        cursor: 'pointer',
                        color: 'var(--muted)',
                        display: 'inline-flex',
                        alignItems: 'center'
                      }}
                    >
                      {showDetails[idx] ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Expandable Details */}
        {report.documentDetails.map((doc, idx) => showDetails[idx] && (
          <div key={`details-${idx}`} style={{
            padding: '16px 20px',
            background: 'rgba(59,130,246,0.05)',
            borderTop: '1px solid var(--border)',
            borderBottom: idx < report.documentDetails.length - 1 ? '1px solid var(--border)' : 'none'
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  📍 Address
                </p>
                <p style={{ margin: '6px 0 0', fontSize: '0.82rem', lineHeight: 1.5 }}>
                  {doc.fields.address?.value || 'Not available'}
                </p>
              </div>
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  🏙️ City
                </p>
                <p style={{ margin: '6px 0 0', fontSize: '0.82rem' }}>
                  {doc.fields.city?.value || 'Not available'}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Results */}
      <div style={{
        background: 'var(--surface)',
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid var(--border)'
      }}>
        <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border)' }}>
          <p style={{ margin: 0, fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '0.95rem' }}>
            ✓ Cross-Document Comparison
          </p>
        </div>

        {Object.entries(report.comparisonResults).map(([fieldKey, fieldData]) => {
          if (fieldKey === 'overall') return null

          const isExpanded = expandedField === fieldKey
          const fieldLabel = {
            name: 'Full Name',
            dateOfBirth: 'Date of Birth',
            address: 'Address',
            city: 'City'
          }[fieldKey] || fieldKey

          // Check if field is excluded for any document
          const hasExclusions = fieldData.values?.some(v => v.excluded)
          const exclusionReasons = fieldData.values
            ?.filter(v => v.excluded)
            .map(v => `${v.docName}: ${v.reason}`)

          return (
            <div key={fieldKey} style={{ borderBottom: '1px solid var(--border)' }}>
              <div
                onClick={() => setExpandedField(isExpanded ? null : fieldKey)}
                style={{
                  padding: '16px 20px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: isExpanded ? 'rgba(59,130,246,0.05)' : 'transparent',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: '0.9rem' }}>
                    {fieldLabel}
                    {hasExclusions && <span style={{ fontSize: '0.8rem', color: 'var(--muted)', marginLeft: 8 }}>✓ (Some documents excluded)</span>}
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                    {fieldData.values?.map((v, i) => (
                      <div key={i} style={{
                        background: v.excluded ? 'rgba(108,117,125,0.2)' : 'var(--surface2)',
                        border: v.excluded ? '1px solid rgba(108,117,125,0.4)' : '1px solid var(--border)',
                        borderRadius: 6,
                        padding: '6px 10px',
                        fontSize: '0.78rem',
                        opacity: v.excluded ? 0.6 : 1
                      }}>
                        <span style={{ color: v.excluded ? 'var(--muted)' : 'var(--muted)', fontSize: '0.7rem' }}>{v.docName}:</span>
                        {' '}
                        <span>{v.value ? v.value : v.excluded ? `(excluded)` : '(not found)'}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                  {fieldData.status && <StatusBadgeSmall status={fieldData.status} />}
                  {fieldData.score !== null && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                      {(fieldData.score * 100).toFixed(0)}%
                    </div>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div style={{
                  padding: '16px 20px',
                  background: 'rgba(59,130,246,0.05)',
                  borderTop: '1px solid var(--border)'
                }}>
                  {hasExclusions && exclusionReasons?.length > 0 && (
                    <div style={{
                      background: 'rgba(108,117,125,0.1)',
                      border: '1px solid rgba(108,117,125,0.3)',
                      borderRadius: 8,
                      padding: '12px 14px',
                      fontSize: '0.82rem',
                      lineHeight: 1.6,
                      color: 'var(--muted)',
                      marginBottom: 12
                    }}>
                      <div style={{ fontWeight: 600, marginBottom: 8 }}>ℹ️ Exclusions:</div>
                      {exclusionReasons.map((reason, i) => (
                        <div key={i} style={{ marginBottom: i < exclusionReasons.length - 1 ? 6 : 0 }}>
                          • {reason}
                        </div>
                      ))}
                    </div>
                  )}

                  {fieldData.notes && !['Not found in any document', 'Only present in one document'].includes(fieldData.notes) ? (
                    <div style={{
                      background: 'rgba(245,158,11,0.1)',
                      border: '1px solid rgba(245,158,11,0.3)',
                      borderRadius: 8,
                      padding: '12px 14px',
                      fontSize: '0.82rem',
                      lineHeight: 1.6,
                      color: '#fcd34d'
                    }}>
                      <div style={{ fontWeight: 600, marginBottom: 8 }}>⚠ Analysis Details:</div>
                      {fieldData.notes.split(' | ').map((note, i) => (
                        <div key={i} style={{ marginBottom: i < fieldData.notes.split(' | ').length - 1 ? 8 : 0 }}>
                          • {note}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.82rem' }}>
                      {fieldData.notes || 'No additional details'}
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Summary */}
      <div style={{
        background: comparisonResults.overall === 'verified'
          ? 'rgba(16,185,129,0.1)'
          : comparisonResults.overall === 'warning'
            ? 'rgba(245,158,11,0.1)'
            : 'rgba(239,68,68,0.1)',
        border: comparisonResults.overall === 'verified'
          ? '1px solid rgba(16,185,129,0.3)'
          : comparisonResults.overall === 'warning'
            ? '1px solid rgba(245,158,11,0.3)'
            : '1px solid rgba(239,68,68,0.3)',
        borderRadius: 12,
        padding: '18px 20px',
        textAlign: 'center'
      }}>
        <p style={{
          margin: 0,
          fontSize: '0.82rem',
          color: comparisonResults.overall === 'verified'
            ? '#10b981'
            : comparisonResults.overall === 'warning'
              ? '#f59e0b'
              : '#ef4444'
        }}>
          {comparisonResults.overall === 'verified'
            ? '✅ All documents are consistent. Data verified successfully.'
            : comparisonResults.overall === 'warning'
              ? '⚠️ Some spelling variations detected. Manual review recommended.'
              : '❌ Critical mismatches found. Requires immediate review.'}
        </p>
      </div>
    </div>
  )
}
