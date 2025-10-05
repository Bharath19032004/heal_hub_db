import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface PatientData {
  fullName: string;
  caseNumber: string;
  id?: string;
  _id?: string;
  age: number;
  gender: string;
  phoneNumber: string;
  doctorName?: string;
  photoUrl?: string;
  referredBy?: string;
}

interface AssessmentData {
  score: number;
  rating: string;
  timestamp: string;
  comments?: string;
  audioPath?: string;
}

interface PDFReportData {
  patient: PatientData;
  assessment: AssessmentData;
  doctorName?: string;
}

// Add a simple test function
export const testPDFGeneration = (): void => {
  try {
    console.log('Testing basic PDF generation...');
    const doc = new jsPDF();
    doc.text('Test PDF Generation', 20, 20);
    doc.save('test.pdf');
    console.log('Basic PDF generation test successful');
  } catch (error) {
    console.error('Basic PDF generation test failed:', error);
  }
};

export const generatePatientReportPDF = async (data: PDFReportData, mode: 'save' | 'print' = 'save'): Promise<void> => {
  try {
    console.log('Creating new jsPDF instance...');
    const doc = new jsPDF();
    console.log('jsPDF instance created successfully');
    
    let y = 20;
    
    // 1. Title - First at the top
    console.log('Adding title...');
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Patient Assessment Report', 105, y, { align: 'center' });
    y += 20;
    
    // 2. Add patient photo below the title if available
    if (data.patient.photoUrl) {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new window.Image();
        img.crossOrigin = 'Anonymous';
        img.src = `http://localhost:7860/api/patient-photo/${data.patient.photoUrl}`;
        // Wait for image to load (with timeout)
        await new Promise((resolve) => {
          img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx?.drawImage(img, 0, 0);
            const imgData = canvas.toDataURL('image/jpeg', 0.8);
            doc.addImage(imgData, 'JPEG', 14, y, 40, 40);
            resolve(true);
          };
          img.onerror = () => resolve(false);
          setTimeout(() => resolve(false), 4000);
        });
        y += 45; // Move below the photo
      } catch (err) {
        // If image fails, just continue
        console.log('Photo loading failed, continuing without photo');
      }
    }

    // 3. Patient Information Section
    console.log('Adding patient information...');
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Patient Information', 14, y);
    y += 8;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    
    // Debug logging
    console.log('Patient data for PDF:', data.patient);
    console.log('Assessment data for PDF:', data.assessment);
    
    const patientInfo = [
      ['Name:', data.patient.fullName || 'N/A'],
      ['ID:', data.patient.caseNumber || 'N/A'],
      ['Age:', `${data.patient.age || 0} years`],
      ['Gender:', data.patient.gender || 'N/A'],
      ['Phone:', data.patient.phoneNumber || 'N/A'],
      ['Doctor:', `Dr ${data.doctorName || data.patient.doctorName || 'N/A'}`]
    ];
    
    patientInfo.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, 14, y);
      doc.setFont('helvetica', 'normal');
      doc.text(value, 50, y);
      y += 6;
    });
    
    y += 5;
    
    // 4. Assessment Information Section
    console.log('Adding assessment information...');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Assessment Details', 14, y);
    y += 8;
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    
    const assessmentDate = new Date(data.assessment.timestamp).toLocaleString();
    const assessmentInfo = [
      ['Assessment Date:', assessmentDate],
      ['Nasality Score:', data.assessment.score.toFixed(2)],
      ['Severity Rating:', data.assessment.rating.charAt(0).toUpperCase() + data.assessment.rating.slice(1)],
      ['Pattern:', getPatternFromRating(data.assessment.rating)]
    ];
    
    assessmentInfo.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, 14, y);
      doc.setFont('helvetica', 'normal');
      doc.text(value, 50, y);
      y += 6;
    });
    
    y += 5;
    
    // 5. Audio File Link
    if (data.assessment.audioPath) {
      console.log('Adding audio file link...');
      doc.setFont('helvetica', 'bold');
      doc.text('Audio File:', 14, y);
      y += 6;
      
      doc.setFont('helvetica', 'normal');
      // Handle both full path and filename
      const audioFilename = data.assessment.audioPath.includes('/') 
        ? data.assessment.audioPath.split('/').pop() 
        : data.assessment.audioPath;
      const audioUrl = `http://localhost:7860/api/patient-audio/${audioFilename}`;
      doc.setTextColor(0, 0, 255);
      doc.text('Audio file available at:', 14, y);
      y += 6;
      doc.text(audioUrl, 14, y);
      doc.setTextColor(0, 0, 0);
      y += 10;
    }

    // 6. Severity Pattern Visualization (move here, no legends)
    console.log('Adding severity pattern visualization...');
    if (y > 200) { doc.addPage(); y = 20; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Severity Pattern Analysis', 14, y);
    y += 8;
    // Draw color bar (Normal, Mild, Moderate, Severe)
    const barX = 14;
    const barY = y;
    const barWidth = 160;
    const barHeight = 12;
    const segmentCount = 4;
    const segmentWidth = barWidth / segmentCount;
    const colors = [
      [34, 197, 94], // Normal (green)
      [250, 204, 21], // Mild (yellow)
      [245, 158, 66], // Moderate (orange)
      [239, 68, 68], // Severe (red)
    ];
    const ratings = ['normal', 'mild', 'moderate', 'severe'];
    const highlightIndex = ratings.indexOf(data.assessment.rating.toLowerCase());
    for (let i = 0; i < segmentCount; i++) {
      doc.setFillColor(colors[i][0], colors[i][1], colors[i][2]);
      doc.rect(barX + i * segmentWidth, barY, segmentWidth, barHeight, 'F');
      // Highlight border for selected
      if (i === highlightIndex) {
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(1.2);
        doc.rect(barX + i * segmentWidth, barY, segmentWidth, barHeight);
        doc.setLineWidth(0.2);
      }
    }
    y += barHeight + 6;
    // Add labels below bar
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Normal', barX + segmentWidth / 2, y, { align: 'center' });
    doc.text('Mild', barX + segmentWidth * 1.5, y, { align: 'center' });
    doc.text('Moderate', barX + segmentWidth * 2.5, y, { align: 'center' });
    doc.text('Severe', barX + segmentWidth * 3.5, y, { align: 'center' });
    y += 14;

    // 7. Comments Section at the end
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Comments', 14, y);
    y += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const comments = data.assessment.comments && data.assessment.comments.trim() ? data.assessment.comments : 'NA';
    const maxWidth = 180;
    const lines = doc.splitTextToSize(comments, maxWidth);
    lines.forEach((line: string) => {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.text(line, 14, y);
      y += 5;
    });
    y += 5;
    
    // Footer
    console.log('Adding footer...');
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`Page ${i} of ${pageCount}`, 105, 290, { align: 'center' });
      doc.text(`Generated on ${new Date().toLocaleString()}`, 105, 295, { align: 'center' });
    }
    
    // Save or print the PDF
    const fileName = `${data.patient.caseNumber || 'unknown'}_${new Date(data.assessment.timestamp).toISOString().split('T')[0]}.pdf`;
    if (mode === 'print') {
      doc.autoPrint();
      doc.output('dataurlnewwindow');
    } else {
      doc.save(fileName);
    }
    
    console.log('PDF generated successfully:', fileName);
    
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error(`Failed to generate PDF report: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

const getPatternFromRating = (rating: string): string => {
  switch (rating.toLowerCase()) {
    case 'normal':
      return 'Normal Nasality';
    case 'mild':
      return 'Mild Hypernasality';
    case 'moderate':
      return 'Moderate Hypernasality';
    case 'severe':
      return 'Severe Hypernasality';
    default:
      return 'Unknown Pattern';
  }
}; 
