import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  User, 
  Download, 
  Plus, 
  Edit, 
  Calendar,
  Phone,
  MapPin,
  Folder,
  X
} from 'lucide-react';
import { generatePatientReportPDF } from '../utils/generatePatientReportPDF';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from './ui/pagination';

interface PatientProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: {
    _id: string;
    fullName: string;
    caseNumber: string;
    age?: string;
    gender?: string;
    phoneNumber?: string;
    emailAddress?: string;
    medicalHistory?: string;
    doctorName?: string;
    specialty?: string;
    doctorPhone?: string;
    doctorEmail?: string;
    clinicName?: string;
    photoUrl?: string;
    assessmentCount?: number;
    createdAt?: string;
    referredBy?: string;
    assessments?: { timestamp: string; score: number; rating: string; audioPath?: string; caseNumber?: string; comments?: string }[];
  };
}

const PatientProfileModal = ({ isOpen, onClose, patient }: PatientProfileModalProps) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const PAGE_SIZE = 20;
  const [page, setPage] = useState(1);
  const paginatedAssessments = (patient?.assessments || []).slice().reverse().slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.ceil((patient?.assessments?.length || 0) / PAGE_SIZE);

  const handleEdit = () => {
    // Navigate to add-patient page with edit data
    window.location.href = `/add-patient?edit=${patient._id}`;
  };

  {/* Delete function removed as delete functionality is disabled */}

  const handleNewAssessment = () => {
    window.location.href = `/assessment?patient=${patient._id}`;
  };

  const handleDownloadCSV = async () => {
    setIsDownloading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:7860/api/patients/${patient._id}/assessments/csv`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `patient_${patient._id}_assessments.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } else {
        alert('Failed to download CSV');
      }
    } catch (error) {
      alert('Error downloading CSV');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadPDF = async (assessment: any) => {
    if (!patient) return;
    try {
      const userData = localStorage.getItem('user');
      const user = userData ? JSON.parse(userData) : null;
      await generatePatientReportPDF({
        patient: {
          fullName: patient.fullName,
          caseNumber: patient.caseNumber,
          id: patient._id,
          age: parseInt(patient.age || '0'),
          gender: patient.gender || '',
          phoneNumber: patient.phoneNumber || '',
          doctorName: patient.doctorName,
          photoUrl: patient.photoUrl,
          referredBy: patient.referredBy || ''
        },
        assessment: {
          score: assessment.score,
          rating: assessment.rating,
          timestamp: assessment.timestamp,
          comments: assessment.comments,
          audioPath: assessment.audioPath
        },
        doctorName: user?.fullName
      });
    } catch (error) {
      alert('Failed to generate PDF report. Please try again.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader className="relative">
          {/* Removed the close (X) button */}
        </DialogHeader>
        
        <div className="text-center py-6">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onClose}
            className="mb-4 flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
            Back
          </Button>
          
          {/* Profile Avatar */}
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center mx-auto mb-4 overflow-hidden">
            {patient.photoUrl ? (
              <img 
                src={`http://localhost:7860/api/patient-photo/${patient.photoUrl}`}
                alt={patient.fullName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
            ) : null}
            <User className={`h-12 w-12 text-white ${patient.photoUrl ? 'hidden' : ''}`} />
          </div>
          
          {/* Patient Name */}
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{patient.fullName}</h2>
          
          {/* Case Information */}
          <div className="space-y-2 mb-6">
            <div className="flex items-center justify-center text-gray-600">
              <Folder className="h-4 w-4 mr-2" />
              <span className="font-medium">ID:</span>
              <span className="ml-1">{patient.caseNumber}</span>
            </div>
            
            <div className="flex items-center justify-center text-gray-600">
              <Calendar className="h-4 w-4 mr-2" />
              <span>{patient.age || 'N/A'} years</span>
            </div>
            
            <div className="flex items-center justify-center text-gray-600">
              <User className="h-4 w-4 mr-2" />
              <span>{patient.gender || 'N/A'}</span>
            </div>
            
            {patient.phoneNumber && (
              <div className="flex items-center justify-center text-gray-600">
                <Phone className="h-4 w-4 mr-2" />
                <span>{patient.phoneNumber}</span>
              </div>
            )}
            
            {patient.doctorName && (
              <div className="flex items-center justify-center text-gray-600">
                <User className="h-4 w-4 mr-2" />
                <span>Dr {patient.doctorName}</span>
              </div>
            )}
          </div>
          
          {/* Assessment Status */}
          <div className="mb-6">
            <Badge className="bg-green-500 text-white px-4 py-2 rounded-full">
              Assessment Complete
            </Badge>
            <div className="flex items-center justify-center mt-2 text-gray-600">
              <Plus className="h-4 w-4 mr-1" />
              <span>{patient.assessmentCount || (patient.assessments ? patient.assessments.length : 2)} assessment(s)</span>
            </div>
          </div>
          
          {/* Assessment History Table */}
          {patient.assessments && patient.assessments.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between text-blue-600 font-semibold mb-4">
                <span className="flex items-center"><Folder className="h-5 w-5 mr-2" />Assessment History</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadCSV}
                  disabled={isDownloading}
                  className="ml-2"
                >
                  {isDownloading ? 'Downloading...' : 'Download CSV'}
                </Button>
              </div>
              <table className="min-w-full text-sm bg-white border rounded">
                <thead>
                  <tr>
                    <th className="px-4 py-2 border text-left">Date</th>
                    <th className="px-4 py-2 border text-right">Score</th>
                    <th className="px-4 py-2 border text-center">Rating</th>
                    <th className="px-4 py-2 border text-center">Audio</th>
                    <th className="px-4 py-2 border text-center">ID</th>
                    <th className="px-4 py-2 border text-left w-40">Comments</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedAssessments.map((a, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                      <td className="px-4 py-2 border align-top">{new Date(a.timestamp).toLocaleString()}</td>
                      <td className="px-4 py-2 border text-right align-top">{a.score.toFixed(4)}</td>
                      <td className="px-4 py-2 border text-center align-top">{a.rating.toUpperCase()}</td>
                      <td className="px-4 py-2 border text-center">
                        {a.audioPath ? (
                          <div className="flex flex-col gap-1">
                            <audio controls className="w-32 h-8">
                              <source src={`http://localhost:7860/api/patient-audio/${a.audioPath.split('/').pop()}`} type="audio/wav" />
                            </audio>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDownloadPDF(a)}
                              className="text-xs"
                            >
                              Download PDF
                            </Button>
                          </div>
                        ) : (
                          <span className="text-gray-400">No audio</span>
                        )}
                      </td>
                      <td className="px-4 py-2 border text-center align-top">{a.caseNumber || ''}</td>
                      <td className="px-4 py-2 border align-top break-words max-w-xs">{a.comments || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
            </div>
          )}
          
          {/* Records Section */}
          <div className="mb-6">
            <div className="flex items-center justify-center text-blue-600 font-semibold mb-4">
              <Folder className="h-5 w-5 mr-2" />
              RECORDS
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="space-y-3">
            <Button className="w-full bg-cyan-400 hover:bg-cyan-500 text-white py-3 rounded-full">
              <Download className="h-4 w-4 mr-2" />
              DOWNLOAD DETAILS
            </Button>
            
            <Button 
              onClick={handleNewAssessment}
              className="w-full bg-green-500 hover:bg-green-600 text-white py-3 rounded-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              NEW ASSESSMENT
            </Button>
            
            <Button 
              onClick={handleEdit}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-full"
            >
              <Edit className="h-4 w-4 mr-2" />
              EDIT
            </Button>
            
            {/* Delete button removed as requested */}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PatientProfileModal;
