import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Search, 
  Download, 
  Play, 
  Eye, 
  FileText, 
  Edit, 
  Plus,
  X,
  Printer,
  User,
  ArrowLeft
} from 'lucide-react';
import { saveAs } from 'file-saver';
// @ts-ignore
import jsPDF from 'jspdf';
// @ts-ignore
import 'jspdf-autotable';
import { generatePatientReportPDF } from '../utils/generatePatientReportPDF';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from './ui/pagination';

interface AssessmentReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  assessments: any[];
  patient: any;
}

const PAGE_SIZE = 20;

const AssessmentReportsModal = ({ isOpen, onClose, assessments, patient }: AssessmentReportsModalProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [scoreFilter, setScoreFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  // Helper to format timestamp
  const formatTimestamp = (ts: string) => {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleString();
  };

  // Filtered assessments (optional: add search/filter logic)
  const filteredData = (assessments || []).filter(a => {
    if (searchTerm && patient?.fullName) {
      return patient.fullName.toLowerCase().includes(searchTerm.toLowerCase());
    }
    return true;
  });

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'normal':
        return 'bg-green-500 text-white';
      case 'mild':
        return 'bg-yellow-500 text-white';
      case 'moderate':
        return 'bg-orange-500 text-white';
      case 'severe':
        return 'bg-red-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getScoreColor = (score: number) => {
    if (score <= 0.3) return 'bg-blue-500 text-white';
    if (score <= 0.5) return 'bg-blue-600 text-white';
    return 'bg-blue-700 text-white';
  };

  const handleAudioPlay = (audioFile: string) => {
    console.log('Playing audio:', audioFile);
    // Add audio play functionality here
  };

  const handleEdit = (caseNumber: number) => {
    console.log('Editing case:', caseNumber);
    // Add edit functionality here
  };

  {/* Delete function removed as requested */}

  const handleDownload = (caseNumber: number) => {
    console.log('Downloading report for case:', caseNumber);
    // Add download functionality here
  };

  const handlePrint = (caseNumber: number) => {
    console.log('Printing report for case:', caseNumber);
    // Add print functionality here
  };

  // CSV export
  const handleExportCSV = () => {
    if (!assessments || assessments.length === 0) return;
    const header = ['ID', 'Name', 'Date/Time', 'Score', 'Rating', 'Audio URL'];
    const rows = assessments.map(a => [
      patient?.caseNumber || '',
      patient?.fullName || '',
      formatTimestamp(a.timestamp),
      a.score !== undefined ? a.score.toFixed(3) : '',
      a.rating ? a.rating.toUpperCase() : '',
      a.audioPath ? `http://localhost:7860/api/patient-audio/${a.audioPath.split('/').pop()}` : ''
    ]);
    const csv = [header, ...rows].map(r => r.map(x => `"${x}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `assessment_reports_${patient?.caseNumber || 'patient'}.csv`);
  };

  // PDF export
  const handleExportPDF = async (a: any) => {
    if (!patient) return;
    try {
      const userData = localStorage.getItem('user');
      const user = userData ? JSON.parse(userData) : null;
      await generatePatientReportPDF({
        patient: {
          fullName: patient.fullName || 'N/A',
          caseNumber: patient.caseNumber || 'N/A',
          id: patient._id,
          age: parseInt(patient.age || '0'),
          gender: patient.gender || 'N/A',
          phoneNumber: patient.phoneNumber || 'N/A',
          doctorName: patient.doctorName || 'N/A',
          photoUrl: patient.photoUrl,
          referredBy: patient.referredBy || ''
        },
        assessment: {
          score: a.score,
          rating: a.rating,
          timestamp: a.timestamp,
          comments: a.comments,
          audioPath: a.audioPath
        },
        doctorName: user?.fullName
      });
    } catch (error) {
      alert('Failed to generate PDF report. Please try again.');
    }
  };

  // Print single assessment row
  const handlePrintRow = (a: any) => {
    const win = window.open('', '', 'width=800,height=600');
    if (!win) return;
    win.document.write('<html><head><title>Assessment Report</title></head><body>');
    win.document.write(`<h2>Assessment Report</h2>`);
    win.document.write(`<p><b>ID:</b> ${patient?.caseNumber || ''}</p>`);
    win.document.write(`<p><b>Name:</b> ${patient?.fullName || ''}</p>`);
    win.document.write(`<p><b>Date/Time:</b> ${formatTimestamp(a.timestamp)}</p>`);
    win.document.write(`<p><b>Score:</b> ${a.score !== undefined ? a.score.toFixed(3) : ''}</p>`);
    win.document.write(`<p><b>Rating:</b> ${a.rating ? a.rating.toUpperCase() : ''}</p>`);
    if (a.audioPath) {
      win.document.write(`<audio controls src='http://localhost:7860/api/patient-audio/${a.audioPath.split('/').pop()}'></audio>`);
    }
    win.document.write('</body></html>');
    win.document.close();
    win.print();
  };

  // Download audio
  const handleDownloadAudio = (a: any) => {
    if (!a.audioPath) return;
    const url = `http://localhost:7860/api/patient-audio/${a.audioPath.split('/').pop()}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = url.split('/').pop() || 'audio.wav';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintPDF = async (a: any) => {
    if (!patient) return;
    try {
      const userData = localStorage.getItem('user');
      const user = userData ? JSON.parse(userData) : null;
      await generatePatientReportPDF({
        patient: {
          fullName: patient.fullName || 'N/A',
          caseNumber: patient.caseNumber || 'N/A',
          id: patient._id,
          age: parseInt(patient.age || '0'),
          gender: patient.gender || 'N/A',
          phoneNumber: patient.phoneNumber || 'N/A',
          doctorName: patient.doctorName || 'N/A',
          photoUrl: patient.photoUrl,
          referredBy: patient.referredBy || ''
        },
        assessment: {
          score: a.score,
          rating: a.rating,
          timestamp: a.timestamp,
          comments: a.comments,
          audioPath: a.audioPath
        },
        doctorName: user?.fullName
      }, 'print');
    } catch (error) {
      alert('Failed to print PDF report. Please try again.');
    }
  };

  const totalPages = Math.ceil(filteredData.length / PAGE_SIZE);
  const paginatedData = filteredData.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-hidden">
        <DialogHeader className="bg-gradient-to-r from-blue-500 to-cyan-400 text-white p-6 -m-6 mb-6 rounded-t-lg">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl flex items-center">
              <FileText className="h-6 w-6 mr-3" />
              Assessment Reports
            </DialogTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onClose}
              className="text-white hover:bg-white/20 px-2"
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="ml-2">Back</span>
            </Button>
          </div>
        </DialogHeader>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search by name, ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="All Dates" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Dates</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
            </SelectContent>
          </Select>
          <Select value={scoreFilter} onValueChange={setScoreFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="All Scores" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Scores</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="mild">Mild</SelectItem>
              <SelectItem value="moderate">Moderate</SelectItem>
              <SelectItem value="severe">Severe</SelectItem>
            </SelectContent>
          </Select>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Search className="h-4 w-4 mr-2" />
            SEARCH
          </Button>
        </div>

        {/* Assessment Table */}
        <div className="flex justify-end mb-2">
          <Button onClick={handleExportCSV} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded flex items-center">
            <Download className="h-4 w-4 mr-2" /> Export CSV
          </Button>
          <Button onClick={() => filteredData.length > 0 && handleExportPDF(filteredData[0])} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded flex items-center ml-2">
            <Printer className="h-4 w-4 mr-2" /> Download PDF
          </Button>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Photo</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Date/Time</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Audio</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-gray-400">No assessments found.</TableCell>
                </TableRow>
              ) : (
                paginatedData.slice().reverse().map((a, idx) => (
                  <TableRow key={a.timestamp || idx}>
                    <TableCell>{patient?.caseNumber || ''}</TableCell>
                    <TableCell>
                      {patient?.photoUrl ? (
                        <img src={`http://localhost:7860/api/patient-photo/${patient.photoUrl}`} alt="Patient" className="w-10 h-10 rounded-full object-cover border" />
                      ) : (
                        <User className="w-8 h-8 text-gray-400" />
                      )}
                    </TableCell>
                    <TableCell>{patient?.fullName || ''}</TableCell>
                    <TableCell>{formatTimestamp(a.timestamp)}</TableCell>
                    <TableCell>{a.score !== undefined ? a.score.toFixed(3) : ''}</TableCell>
                    <TableCell>
                      <span className={`px-3 py-1 rounded-full text-white font-semibold ${a.rating === 'normal' ? 'bg-green-500' : a.rating === 'mild' ? 'bg-yellow-500' : a.rating === 'moderate' ? 'bg-orange-500' : 'bg-red-500'}`}>
                        {a.rating ? a.rating.toUpperCase() : ''}
                      </span>
                    </TableCell>
                    <TableCell>
                      {a.audioPath ? (
                        <audio controls src={`http://localhost:7860/api/patient-audio/${a.audioPath.split('/').pop()}`} />
                      ) : ''}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="icon" variant="ghost" onClick={() => handleEdit(a)} title="Edit Report">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => handleExportPDF(a)} title="Download PDF Report">
                          <Printer className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => handlePrintPDF(a)} title="Print PDF Report">
                          <Download className="h-4 w-4" />
                        </Button>
                        {/* Delete button removed as requested */}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {totalPages > 1 && (
          <Pagination className="mt-4">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => setPage(page > 1 ? page - 1 : 1)}
                  aria-disabled={page === 1}
                />
              </PaginationItem>
              {[...Array(totalPages)].map((_, i) => (
                <PaginationItem key={i}>
                  <PaginationLink
                    isActive={page === i + 1}
                    onClick={() => setPage(i + 1)}
                    href="#"
                  >
                    {i + 1}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  onClick={() => setPage(page < totalPages ? page + 1 : totalPages)}
                  aria-disabled={page === totalPages}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AssessmentReportsModal;
