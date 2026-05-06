/**
 * Report generation utilities
 */

export function generateReport(documents, comparisonResults) {
  const timestamp = new Date().toISOString();
  
  const report = {
    metadata: {
      timestamp,
      documentCount: documents.length,
      documentNames: documents.map(d => d.name),
      generatedAt: new Date().toLocaleString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    },
    documentDetails: documents.map((doc, idx) => ({
      index: idx + 1,
      name: doc.name,
      type: doc.fields?.documentType || 'Unknown',
      fields: {
        fullName: {
          value: doc.fields?.name || 'N/A',
          status: 'raw'
        },
        dateOfBirth: {
          value: doc.fields?.dob || 'N/A',
          status: 'raw'
        },
        address: {
          value: doc.fields?.address || 'N/A',
          status: 'raw'
        },
        city: {
          value: doc.fields?.city || 'N/A',
          status: 'raw'
        },
        idNumber: {
          value: doc.fields?.idNumber || 'N/A',
          status: 'raw'
        }
      }
    })),
    comparisonResults: {
      name: {
        status: comparisonResults.fields.name.status,
        score: comparisonResults.fields.name.score,
        notes: comparisonResults.fields.name.notes,
        values: comparisonResults.fields.name.values
      },
      dateOfBirth: {
        status: comparisonResults.fields.dob.status,
        score: comparisonResults.fields.dob.score,
        notes: comparisonResults.fields.dob.notes,
        values: comparisonResults.fields.dob.values
      },
      address: {
        status: comparisonResults.fields.address.status,
        score: comparisonResults.fields.address.score,
        notes: comparisonResults.fields.address.notes,
        values: comparisonResults.fields.address.values
      },
      city: {
        status: comparisonResults.fields.city.status,
        score: comparisonResults.fields.city.score,
        notes: comparisonResults.fields.city.notes,
        values: comparisonResults.fields.city.values
      }
    },
    overallVerdict: {
      status: comparisonResults.overall,
      message: getVerdictMessage(comparisonResults.overall)
    }
  };

  return report;
}

function getVerdictMessage(status) {
  const messages = {
    verified: 'All documents are consistent. Data verified successfully.',
    warning: 'Some spelling variations detected. Manual review recommended.',
    critical: 'Critical mismatches found. Requires immediate review.'
  };
  return messages[status] || 'Unknown status';
}

export function exportReportAsJSON(report) {
  return JSON.stringify(report, null, 2);
}

export function exportReportAsCSV(report) {
  let csv = 'Field,Status,Score,Notes\n';
  
  Object.entries(report.comparisonResults).forEach(([field, data]) => {
    if (field !== 'overall' && data.status) {
      const notes = (data.notes || '').replace(/"/g, '""').replace(/\n/g, ' ');
      csv += `"${field}","${data.status}",${(data.score || 0).toFixed(2)},"${notes}"\n`;
    }
  });

  return csv;
}

export function exportReportAsHTML(report) {
  const { metadata, documentDetails, comparisonResults, overallVerdict } = report;

  let html = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Document Verification Report</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 1000px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 8px; margin-bottom: 30px; }
        .header h1 { margin: 0; }
        .metadata { background: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px; font-size: 0.9em; }
        .verdict { padding: 20px; border-radius: 8px; margin-bottom: 20px; font-weight: bold; }
        .verdict.verified { background: #d4edda; color: #155724; }
        .verdict.warning { background: #fff3cd; color: #856404; }
        .verdict.critical { background: #f8d7da; color: #721c24; }
        .section { margin-bottom: 30px; }
        .section h2 { border-bottom: 2px solid #667eea; padding-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; margin: 15px 0; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background: #667eea; color: white; }
        tr:nth-child(even) { background: #f9f9f9; }
        .status-match { color: #28a745; font-weight: bold; }
        .status-fuzzy { color: #ffc107; font-weight: bold; }
        .status-mismatch { color: #dc3545; font-weight: bold; }
        .status-missing { color: #6c757d; font-weight: bold; }
        .notes { font-size: 0.9em; color: #666; }
        .footer { text-align: center; color: #999; font-size: 0.9em; margin-top: 30px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🛡️ Document Verification Report</h1>
            <p>AI-powered identity document verification</p>
        </div>

        <div class="metadata">
            <p><strong>Generated:</strong> ${metadata.generatedAt}</p>
            <p><strong>Documents Verified:</strong> ${metadata.documentCount}</p>
            <p><strong>Document Types:</strong> ${metadata.documentNames.join(', ')}</p>
        </div>

        <div class="verdict ${overallVerdict.status}">
            <p>${overallVerdict.message}</p>
        </div>

        <div class="section">
            <h2>📄 Document Details</h2>
            <table>
                <tr>
                    <th>#</th>
                    <th>Document Name</th>
                    <th>Document Type</th>
                    <th>Full Name</th>
                    <th>Date of Birth</th>
                </tr>`;

  documentDetails.forEach(doc => {
    html += `<tr>
                    <td>${doc.index}</td>
                    <td>${doc.name}</td>
                    <td>${doc.type}</td>
                    <td>${doc.fields.fullName.value}</td>
                    <td>${doc.fields.dateOfBirth.value}</td>
                </tr>`;
  });

  html += `</table>
        </div>

        <div class="section">
            <h2>✓ Comparison Results</h2>
            <table>
                <tr>
                    <th>Field</th>
                    <th>Status</th>
                    <th>Match Score</th>
                    <th>Details</th>
                </tr>`;

  Object.entries(comparisonResults).forEach(([field, data]) => {
    if (field !== 'overall' && data.status) {
      const statusClass = `status-${data.status}`;
      html += `<tr>
                    <td><strong>${field}</strong></td>
                    <td><span class="${statusClass}">${data.status.toUpperCase()}</span></td>
                    <td>${data.score !== null ? (data.score * 100).toFixed(1) + '%' : 'N/A'}</td>
                    <td class="notes">${data.notes || '-'}</td>
                </tr>`;
    }
  });

  html += `</table>
        </div>

        <div class="footer">
            <p>Report generated by DocVerify AI - Document Verification System</p>
            <p>⚠️ For critical mismatches, manual verification is recommended.</p>
        </div>
    </div>
</body>
</html>`;

  return html;
}
