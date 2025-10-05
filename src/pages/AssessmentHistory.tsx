import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { User, Calendar, Phone, ArrowLeft, Download } from 'lucide-react';
import { generatePatientReportPDF } from '../utils/generatePatientReportPDF';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '../components/ui/pagination';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function AssessmentHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const paginatedAssessments = (patient?.assessments || []).slice().reverse().slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil((patient?.assessments?.length || 0) / pageSize);
  {/* Delete dialog state removed as requested */}
  const { toast } = useToast();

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

  {/* Delete functions removed as requested */}

  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (!patient) return <div className="p-8 text-center text-red-600">Patient not found.</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button 
            variant="outline" 
            onClick={() => navigate(-1)} 
            className="mb-4 flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Assessment History</h1>
          <p className="text-lg text-gray-600">Complete assessment history for patient</p>
        </div>

        {/* Patient Info Card */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center overflow-hidden">
              {patient.photoUrl ? (
                <img src={`http://localhost:7860/api/patient-photo/${patient.photoUrl}`} alt={patient.fullName} className="w-full h-full object-cover" />
              ) : <User className="h-8 w-8 text-white" />}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{patient.fullName}</h2>
              <div className="text-gray-600 mb-1">ID: <span className="font-semibold">{patient.caseNumber}</span></div>
              <div className="flex gap-4 text-sm text-gray-600">
                <span><Calendar className="inline h-4 w-4 mr-1" />{patient.age || 'N/A'} years</span>
                <span><User className="inline h-4 w-4 mr-1" />{patient.gender || 'N/A'}</span>
                {patient.phoneNumber && <span><Phone className="inline h-4 w-4 mr-1" />{patient.phoneNumber}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Assessment History Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">All Assessments ({patient.assessments?.length || 0})</h3>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Show:</span>
                <select 
                  value={pageSize} 
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1); // Reset to first page when changing page size
                  }}
                  className="border border-gray-300 rounded px-2 py-1 text-sm"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="text-sm text-gray-600">per page</span>
              </div>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Case No.</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Rating</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Audio</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Comments</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedAssessments.map((assessment: any, idx: number) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(assessment.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">
                      {assessment.caseNumber || patient.caseNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                      {assessment.score.toFixed(4)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        assessment.rating.toLowerCase() === 'mild' ? 'bg-green-100 text-green-800' :
                        assessment.rating.toLowerCase() === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                        assessment.rating.toLowerCase() === 'severe' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {assessment.rating.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {assessment.audioPath ? (
                        <audio controls className="w-32 h-8">
                          <source src={`http://localhost:7860/api/patient-audio/${assessment.audioPath.split('/').pop()}`} type="audio/wav" />
                        </audio>
                      ) : (
                        <span className="text-gray-400">No audio</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                      <div className="break-words">{assessment.comments || 'No comments'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex gap-2 justify-center">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => handleDownloadPDF(assessment)}
                          className="text-xs border-blue-500 text-blue-700 hover:bg-blue-50"
                        >
                          <Download className="h-3 w-3 mr-1" />
                          PDF
                        </Button>
                        {/* Delete button removed as requested */}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, patient?.assessments?.length || 0)} of {patient?.assessments?.length || 0} assessments
                </div>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => setPage(page > 1 ? page - 1 : 1)}
                        aria-disabled={page === 1}
                      />
                    </PaginationItem>
                    
                    {/* Show first page */}
                    {page > 3 && (
                      <>
                        <PaginationItem>
                          <PaginationLink onClick={() => setPage(1)}>1</PaginationLink>
                        </PaginationItem>
                        {page > 4 && <span className="px-2 text-gray-500">...</span>}
                      </>
                    )}
                    
                    {/* Show pages around current page */}
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const pageNum = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                      if (pageNum <= totalPages) {
                        return (
                          <PaginationItem key={pageNum}>
                            <PaginationLink
                              isActive={page === pageNum}
                              onClick={() => setPage(pageNum)}
                              href="#"
                            >
                              {pageNum}
                            </PaginationLink>
                          </PaginationItem>
                        );
                      }
                      return null;
                    })}
                    
                    {/* Show last page */}
                    {page < totalPages - 2 && (
                      <>
                        {page < totalPages - 3 && <span className="px-2 text-gray-500">...</span>}
                        <PaginationItem>
                          <PaginationLink onClick={() => setPage(totalPages)}>{totalPages}</PaginationLink>
                        </PaginationItem>
                      </>
                    )}
                    
                    <PaginationItem>
                      <PaginationNext
                        onClick={() => setPage(page < totalPages ? page + 1 : totalPages)}
                        aria-disabled={page === totalPages}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            </div>
          )}
        </div>

        {/* Empty State */}
        {(!patient.assessments || patient.assessments.length === 0) && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="text-gray-400 mb-4">
              <Calendar className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Assessments Found</h3>
            <p className="text-gray-600">This patient doesn't have any assessment history yet.</p>
          </div>
        )}
      </div>

      {/* Delete dialog removed as requested */}
    </div>
  );
} 
