import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import PatientProfileModal from '@/components/PatientProfileModal';
import { useToast } from '@/hooks/use-toast';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const PatientSelection = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [patients, setPatients] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const PAGE_SIZE = 20;
  const [page, setPage] = useState(1);
  const totalPages = Math.ceil(patients.length / PAGE_SIZE);
  const paginatedPatients = patients.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  // Add state for multi-select mode and selected patients
  const [selectMode, setSelectMode] = useState(false);
  const [selectedPatients, setSelectedPatients] = useState<string[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch patients from backend
  const fetchPatients = useCallback(async (search = '') => {
    try {
      const token = localStorage.getItem('token');
      const url = search 
        ? `http://localhost:7860/api/patients?search=${encodeURIComponent(search)}`
        : 'http://localhost:7860/api/patients';
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPatients(data.patients || []);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch patients",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Fetch patients error:', error);
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchPatients();
  }, []);

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm !== '') {
        fetchPatients(searchTerm);
      } else {
        fetchPatients();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, fetchPatients]);

  const handlePatientSelect = (patient: any) => {
    console.log('Starting assessment for patient:', patient);
    // Navigate to assessment page with the selected patient
    navigate('/assessment', { state: { selectedPatient: patient } });
  };

  const handleAddPatient = () => {
    navigate('/add-patient');
  };

  const handleDeleteSelectedPatients = () => {
    setDeleteDialogOpen(true);
  };

  const confirmDeletePatients = async () => {
    setIsDeleting(true);
    try {
      const token = localStorage.getItem('token');
      const deletePromises = selectedPatients.map(patientId =>
        fetch(`http://localhost:7860/api/patients/${patientId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        })
      );

      const results = await Promise.all(deletePromises);
      const successCount = results.filter(response => response.ok).length;
      const failedCount = results.length - successCount;

      if (successCount > 0) {
        toast({
          title: "Success",
          description: `Successfully deleted ${successCount} patient(s).${failedCount > 0 ? ` Failed to delete ${failedCount} patient(s).` : ''}`,
          variant: "default",
        });
        
        // Refresh the patient list
        fetchPatients();
        // Clear selection
        setSelectedPatients([]);
        setSelectMode(false);
      } else {
        toast({
          title: "Error",
          description: "Failed to delete any patients.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Delete patients error:', error);
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  const handlePatientProfile = (patient: any, event: React.MouseEvent) => {
    event.stopPropagation();
    setSelectedPatient(patient);
    setIsProfileModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Patient Management</h1>
          <p className="text-lg text-gray-600">View and manage your patient records</p>
        </div>

        {/* Search and Actions Bar */}
        <div className="mb-8 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <Input
              type="text"
              placeholder="Search by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-12"
            />
          </div>
          
          <div className="flex gap-2">
            <Button
              onClick={handleAddPatient}
              className="bg-green-600 hover:bg-green-700 flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Patient
            </Button>
            <Button
              variant="outline"
              className="flex items-center gap-2"
              onClick={() => setSelectMode((prev) => !prev)}
            >
              <User className="h-4 w-4" />
              {selectMode ? 'Cancel Select' : 'Select Patients'}
            </Button>
          </div>
        </div>

        {/* Delete Selected Patients Button */}
        {selectMode && selectedPatients.length > 0 && (
          <div className="mb-6 flex justify-center">
            <Button
              variant="destructive"
              onClick={handleDeleteSelectedPatients}
              className="bg-red-600 hover:bg-red-700 flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Delete Selected Patients ({selectedPatients.length})
            </Button>
          </div>
        )}

        {/* Patient Grid */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-500">Loading patients...</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              {paginatedPatients.map((patient) => (
                <Card
                  key={patient._id}
                  className={`p-6 hover:shadow-lg transition-shadow bg-white border-2 hover:border-blue-200 relative ${selectMode && selectedPatients.includes(patient._id) ? 'ring-2 ring-blue-500' : ''}`}
                  onClick={(e) => {
                    if (selectMode) {
                      // If the click is on the checkbox or delete button, do nothing (they handle their own logic)
                      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).closest('button')) return;
                      // Otherwise, toggle selection
                      setSelectedPatients((prev) => prev.includes(patient._id)
                        ? prev.filter((id) => id !== patient._id)
                        : [...prev, patient._id]);
                    } else {
                      handlePatientSelect(patient);
                    }
                  }}
                >
                  {selectMode && (
                    <input
                      type="checkbox"
                      checked={selectedPatients.includes(patient._id)}
                      onClick={e => e.stopPropagation()}
                      onChange={e => {
                        setSelectedPatients((prev) => prev.includes(patient._id)
                          ? prev.filter((id) => id !== patient._id)
                          : [...prev, patient._id]);
                      }}
                      className="absolute top-2 left-2 w-5 h-5 accent-blue-600 z-10"
                    />
                  )}
                  <div className="flex flex-col items-center text-center">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center mb-4 overflow-hidden">
                      {patient.photoUrl ? (
                        <img 
                          src={`http://localhost:7860/api/patient-photo/${patient.photoUrl}`}
                          alt={patient.fullName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            console.log('Photo load error for patient:', patient.fullName, 'photo:', patient.photoUrl);
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                          onLoad={() => console.log('Photo loaded successfully for patient:', patient.fullName, 'photo:', patient.photoUrl)}
                        />
                      ) : null}
                      <User className={`h-10 w-10 text-white ${patient.photoUrl ? 'hidden' : ''}`} />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">{patient.fullName ? patient.fullName.split(' ')[0].charAt(0).toUpperCase() + patient.fullName.split(' ')[0].slice(1).toLowerCase() : ''}</h3>
                    <p className="text-sm text-gray-500 mb-3">ID: {patient.caseNumber.replace(/^CASE-/, '')}</p>
                    <div className="flex gap-2 w-full">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/patient-profile/${patient._id}`);
                        }}
                        className="text-blue-600 border-blue-200 hover:bg-blue-50 flex-1"
                      >
                        View Profile
                      </Button>
                      {/* Delete button removed as requested */}
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {patients.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">
                  {searchTerm ? 'No patients found matching your search.' : 'No patients found. Add your first patient to get started.'}
                </p>
                {!searchTerm && (
                  <Button
                    onClick={handleAddPatient}
                    className="mt-4 bg-green-600 hover:bg-green-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Patient
                  </Button>
                )}
              </div>
            )}

            {totalPages > 1 && (
              <Pagination className="mt-8">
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
          </>
        )}
      </div>

      {/* Patient Profile Modal */}
      {selectedPatient && (
        <PatientProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          patient={selectedPatient}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Selected Patients</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedPatients.length} selected patient(s)? This action cannot be undone and will permanently remove all patient data including assessments.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeletePatients}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? 'Deleting...' : 'Delete Patients'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default PatientSelection;
