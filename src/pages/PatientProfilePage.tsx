import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { User, Folder, Calendar, Phone, Plus, Edit } from 'lucide-react';
import { generatePatientReportPDF } from '../utils/generatePatientReportPDF';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '../components/ui/pagination';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function PatientProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [patient, setPatient] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const PAGE_SIZE = 20;
  const [page, setPage] = useState(1);
  const paginatedAssessments = (patient?.assessments || []).slice().reverse().slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.ceil((patient?.assessments?.length || 0) / PAGE_SIZE);
  const [showDeleteAssessmentDialog, setShowDeleteAssessmentDialog] = useState<{ open: boolean, assessment: any | null }>({ open: false, assessment: null });

  useEffect(() => {
    const fetchPatient = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:7860/api/patients/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setPatient(data.patient);
        } else {
          setPatient(null);
        }
      } catch {
        setPatient(null);
      } finally {
        setLoading(false);
      }
    };
    fetchPatient();
  }, [id]);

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

  const handleNewAssessment = () => {
    navigate(`/assessment?patient=${patient._id}`);
  };

  const handleEditPatient = () => {
    navigate(`/add-patient?edit=${patient._id}`);
  };

  const handleDeleteAssessment = (assessment: any) => {
    setShowDeleteAssessmentDialog({ open: true, assessment });
  };

  const confirmDeleteAssessment = async () => {
    if (!showDeleteAssessmentDialog.assessment) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:7860/api/patients/${patient._id}/assessments/${showDeleteAssessmentDialog.assessment._id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        toast({ title: 'Assessment deleted', description: 'Assessment deleted successfully.', variant: 'default' });
        // Refresh the assessments list
        const fetchPatient = async () => {
          setLoading(true);
          try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:7860/api/patients/${id}`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
              const data = await res.json();
              setPatient(data.patient);
            } else {
              setPatient(null);
            }
          } catch {
            setPatient(null);
          } finally {
            setLoading(false);
          }
        };
        await fetchPatient();
      } else {
        toast({ title: 'Delete failed', description: 'Failed to delete assessment.', variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Error deleting assessment.', variant: 'destructive' });
    } finally {
      setShowDeleteAssessmentDialog({ open: false, assessment: null });
    }
  };

  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (!patient) return <div className="p-8 text-center text-red-600">Patient not found.</div>;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="flex gap-4 mb-6 justify-end">
        <Button variant="outline" size="sm" onClick={handleNewAssessment} className="flex items-center gap-2">
          <Plus className="h-4 w-4" /> New Assessment
        </Button>
        <Button variant="outline" size="sm" onClick={handleEditPatient} className="flex items-center gap-2">
          <Edit className="h-4 w-4" /> Edit Patient Details
        </Button>
      </div>
      <Button variant="outline" size="sm" onClick={() => navigate(-1)} className="mb-6">&larr; Back</Button>
      <div className="flex flex-col items-center mb-8">
        <div className="w-28 h-28 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center mb-4 overflow-hidden">
          {patient.photoUrl ? (
            <img src={`http://localhost:7860/api/patient-photo/${patient.photoUrl}`} alt={patient.fullName} className="w-full h-full object-cover" />
          ) : <User className="h-14 w-14 text-white" />}
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-1">{patient.fullName}</h2>
        <div className="text-gray-600 mb-2">ID: <span className="font-semibold">{patient.caseNumber}</span></div>
        <div className="flex flex-wrap gap-4 justify-center text-gray-600">
          <span><Calendar className="inline h-4 w-4 mr-1" />{patient.age || 'N/A'} years</span>
          <span><User className="inline h-4 w-4 mr-1" />{patient.gender || 'N/A'}</span>
          {patient.phoneNumber && <span><Phone className="inline h-4 w-4 mr-1" />{patient.phoneNumber}</span>}
        </div>
      </div>
      <div className="mb-8">
        <h3 className="text-xl font-semibold text-blue-700 mb-4 flex items-center"><Folder className="h-5 w-5 mr-2" />Assessment History</h3>
        <div className="overflow-x-visible">
          <table className="min-w-full text-sm bg-white border rounded">
            <thead>
              <tr>
                <th className="px-4 py-2 border text-left">Date</th>
                <th className="px-4 py-2 border text-center">Case No.</th>
                <th className="px-4 py-2 border text-right">Score</th>
                <th className="px-4 py-2 border text-center">Rating</th>
                <th className="px-4 py-2 border text-center">Audio</th>
                <th className="px-4 py-2 border text-left w-40">Comments</th>
                <th className="px-4 py-2 border text-center min-w-[220px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedAssessments.map((a: any, idx: number) => (
                <tr key={idx} className={idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                  <td className="px-4 py-2 border align-top">{new Date(a.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-2 border text-center align-top">{a.caseNumber || ''}</td>
                  <td className="px-4 py-2 border text-right align-top">{a.score.toFixed(4)}</td>
                  <td className="px-4 py-2 border text-center align-top">{a.rating.toUpperCase()}</td>
                  <td className="px-4 py-2 border text-center">
                    {a.audioPath ? (
                      <div className="flex flex-col gap-1">
                        <audio controls className="w-32 h-8">
                          <source src={`http://localhost:7860/api/patient-audio/${a.audioPath.split('/').pop()}`} type="audio/wav" />
                        </audio>
                      </div>
                    ) : (
                      <span className="text-gray-400">No audio</span>
                    )}
                  </td>
                  <td className="px-4 py-2 border align-top break-words max-w-xs">{a.comments || ''}</td>
                  <td className="px-4 py-2 border text-center align-top min-w-[220px]">
                    <div className="flex gap-2 justify-center flex-wrap">
                      <Button size="sm" variant="outline" onClick={() => handleDownloadPDF(a)} className="text-xs border-blue-500 text-blue-700 hover:bg-blue-50">Download PDF</Button>
                      <Button size="sm" variant="destructive" onClick={() => handleDeleteAssessment(a)} className="text-xs text-white">Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
            
            {/* View All Button */}
            <div className="mt-4 text-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/assessment-history/${patient._id}`)}
                className="text-blue-600 border-blue-200 hover:bg-blue-50"
              >
                View All Assessments
              </Button>
            </div>
      </div>
      <Dialog open={showDeleteAssessmentDialog.open} onOpenChange={open => setShowDeleteAssessmentDialog({ open, assessment: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Assessment</DialogTitle>
          </DialogHeader>
          <p>Are you sure you want to delete this assessment? This action cannot be undone.</p>
          <div className="flex gap-4 justify-end mt-6">
            <Button variant="outline" onClick={() => setShowDeleteAssessmentDialog({ open: false, assessment: null })}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDeleteAssessment}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
} 
