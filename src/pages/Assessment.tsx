import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import AssessmentReportsModal from '@/components/AssessmentReportsModal';
import { 
  FileText,
  User,
  Calendar,
  Phone,
  IdCard,
  UserCheck
} from 'lucide-react';
import AudioRecorderWithRegion from '../components/AudioRecorderWithRegion';

const Assessment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [isReportsModalOpen, setIsReportsModalOpen] = useState(false);
  const [patientAssessments, setPatientAssessments] = useState<any[]>([]);
  const [patientInfo, setPatientInfo] = useState<any>(null);
  const [user, setUser] = useState<any>(null);

  // --- Patient context persistence ---
  // Try to get patient from route state, then from localStorage
  const [selectedPatient, setSelectedPatient] = useState(() => {
    // Try route state first
    if (location.state?.selectedPatient) {
      localStorage.setItem('selectedPatient', JSON.stringify(location.state.selectedPatient));
      localStorage.setItem('selectedPatientId', location.state.selectedPatient.id || location.state.selectedPatient._id);
      return location.state.selectedPatient;
    }
    // Fallback to localStorage
    const stored = localStorage.getItem('selectedPatient');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return null;
      }
    }
    return null;
  });

  useEffect(() => {
    // If selectedPatient is set, persist to localStorage
    if (selectedPatient) {
      localStorage.setItem('selectedPatient', JSON.stringify(selectedPatient));
      localStorage.setItem('selectedPatientId', selectedPatient.id || selectedPatient._id);
    }
  }, [selectedPatient]);

  useEffect(() => {
    // Always prioritize ?patient=ID in URL
    const patientId = searchParams.get('patient');
    if (patientId) {
      const token = localStorage.getItem('token');
      fetch(`http://localhost:7860/api/patients/${patientId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data && data.patient) {
            setSelectedPatient({ ...data.patient, id: data.patient._id });
            localStorage.setItem('selectedPatient', JSON.stringify({ ...data.patient, id: data.patient._id }));
            localStorage.setItem('selectedPatientId', data.patient._id);
          }
        });
    } else if (!selectedPatient) {
      // Fallback to localStorage if no query param
      const stored = localStorage.getItem('selectedPatient');
      if (stored) {
        try {
          setSelectedPatient(JSON.parse(stored));
        } catch {}
      }
    }
  }, [searchParams]);

  const handleViewReports = () => {
    setIsReportsModalOpen(true);
  };

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (error) {
        setUser(null);
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-2 py-4"> {/* Reduced px-4 py-8 to px-2 py-4 */}
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-4 mb-4"> {/* Reduced p-8 mb-8 to p-4 mb-4 */}
            {/* Patient Information Header */}
            {selectedPatient ? (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 mb-4 border border-blue-200"> {/* Reduced p-6 mb-8 to p-4 mb-4 */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-6">
                    {/* Patient Photo */}
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center overflow-hidden shadow-lg">
              {selectedPatient.photoUrl ? (
                        <img 
                          src={`http://localhost:7860/api/patient-photo/${selectedPatient.photoUrl}`} 
                          alt={selectedPatient.fullName || selectedPatient.name} 
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.parentElement!.innerHTML = '<svg class="h-10 w-10 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
                          }}
                        />
              ) : (
                        <User className="h-10 w-10 text-white" />
              )}
          </div>
                    
                    {/* Patient Details */}
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        {selectedPatient.fullName || selectedPatient.name}
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                        <div className="flex items-center space-x-2">
                          <IdCard className="h-4 w-4 text-blue-500" />
                          <span className="font-medium">ID:</span>
                          <span className="font-mono bg-blue-100 px-2 py-1 rounded text-blue-800">
                            {selectedPatient.caseNumber?.replace(/^CASE-/, '') || selectedPatient.caseNumber}
                          </span>
            </div>
                        {selectedPatient.age && (
                          <div className="flex items-center space-x-2">
                            <Calendar className="h-4 w-4 text-blue-500" />
                            <span className="font-medium">Age:</span>
                            <span>{selectedPatient.age} years</span>
          </div>
        )}
                        {selectedPatient.gender && (
                          <div className="flex items-center space-x-2">
                            <UserCheck className="h-4 w-4 text-blue-500" />
                            <span className="font-medium">Gender:</span>
                            <span className="capitalize">{selectedPatient.gender}</span>
                </div>
                        )}
                        {selectedPatient.phoneNumber && (
                          <div className="flex items-center space-x-2">
                            <Phone className="h-4 w-4 text-blue-500" />
                            <span className="font-medium">Phone:</span>
                            <span>{selectedPatient.phoneNumber}</span>
                  </div>
                )}
                </div>
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex items-center space-x-3">
                    <Badge variant="secondary" className="bg-green-100 text-green-700 px-3 py-1">
                      Active Session
                    </Badge>
                  </div>
                </div>
                  </div>
            ) : (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 mb-8">
                <div className="flex items-center justify-center space-x-4">
                  <div className="bg-yellow-100 text-yellow-600 rounded-full p-3">
                    <User className="h-6 w-6" />
                  </div>
                  <div className="text-center">
                    <h2 className="text-xl font-semibold text-yellow-800 mb-1">No Patient Selected</h2>
                    <p className="text-yellow-600">Please select a patient to start assessment</p>
                    <Button
                      onClick={() => navigate('/patient-selection')}
                      className="mt-3 bg-yellow-600 hover:bg-yellow-700 text-white"
                    >
                      Select Patient
                    </Button>
                  </div>
                </div>
                </div>
              )}

            {/* Assessment Card */}
            <Card className="bg-gray-50">
              <CardHeader>
                <CardTitle className="text-xl text-gray-800 flex items-center space-x-2">
                  <span>🎤</span>
                  <span>Hypernasality Assessment</span>
                </CardTitle>
                <CardDescription className="text-gray-600">
                  Record or upload audio for hypernasality analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4"> {/* Reduced p-8 to p-4 */}
                <AudioRecorderWithRegion selectedPatient={selectedPatient} />
              </CardContent>
            </Card>
          </div>
      </div>

      {/* Assessment Reports Modal */}
      <AssessmentReportsModal
        isOpen={isReportsModalOpen}
        onClose={() => setIsReportsModalOpen(false)}
          assessments={patientAssessments}
          patient={patientInfo}
      />
      </div>
    </div>
  );
};

export default Assessment;
