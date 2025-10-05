import { useState, useEffect, useCallback } from 'react';
import { Users, FileCheck, Clock, Calendar, Plus, UserCheck, BarChart3, Settings, Download, Bug, LogOut, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatsCard from '@/components/StatsCard';
import ActionCard from '@/components/ActionCard';

import SettingsModal from '@/components/SettingsModal';
import DownloadModal from '@/components/DownloadModal';
import DebugAudioModal from '@/components/DebugAudioModal';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';

const Dashboard = () => {
  const navigate = useNavigate();

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [isDebugAudioModalOpen, setIsDebugAudioModalOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [patientCount, setPatientCount] = useState<number>(0);
  const [totalAssessments, setTotalAssessments] = useState<number>(0);
  const [todayAssessments, setTodayAssessments] = useState<number>(0);
  const [pendingReviews, setPendingReviews] = useState<number>(0);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [allAssessments, setAllAssessments] = useState<any[]>([]);
  const [allPatients, setAllPatients] = useState<any[]>([]);
  const ACTIVITY_PAGE_SIZE = 20;
  const [activityPage, setActivityPage] = useState(1);
  const paginatedActivity = recentActivity.slice((activityPage - 1) * ACTIVITY_PAGE_SIZE, activityPage * ACTIVITY_PAGE_SIZE);
  const activityTotalPages = Math.ceil(recentActivity.length / ACTIVITY_PAGE_SIZE);

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (!userData || !token) {
      // Redirect to login if not authenticated
      navigate('/login');
      return;
    }

    try {
      setUser(JSON.parse(userData));
    } catch (error) {
      console.error('Error parsing user data:', error);
      navigate('/login');
    }
    setIsLoading(false);
  }, [navigate]);

  // Function to fetch all patient data and calculate statistics
  const fetchDashboardData = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:7860/api/patients', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        const patients = data.patients || [];
        
        // Set patient count
        setPatientCount(patients.length);
        
        // Calculate assessment statistics
        let totalAssessmentsCount = 0;
        let todayAssessmentsCount = 0;
        const allAssessmentsData: any[] = [];
        const today = new Date();
        const todayString = today.toISOString().split('T')[0]; // YYYY-MM-DD format
        
        patients.forEach((patient: any) => {
          const assessments = patient.assessments || [];
          totalAssessmentsCount += assessments.length;
          
          assessments.forEach((assessment: any) => {
            allAssessmentsData.push({
              ...assessment,
              patientName: patient.fullName,
              patientCaseNumber: patient.caseNumber,
              patientId: patient._id
            });
            
            // Check if assessment was done today
            if (assessment.timestamp) {
              const assessmentDate = new Date(assessment.timestamp).toISOString().split('T')[0];
              if (assessmentDate === todayString) {
                todayAssessmentsCount++;
              }
            }
          });
        });
        
        setTotalAssessments(totalAssessmentsCount);
        setTodayAssessments(todayAssessmentsCount);
        setPendingReviews(0); // For now, set to 0 as we don't have pending review logic
        setAllAssessments(allAssessmentsData);
        setAllPatients(patients);
        
        // Generate recent activity from assessments
        const sortedAssessments = allAssessmentsData
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        
        // Remove duplicates based on assessment ID and timestamp
        const seenAssessmentIds = new Set<string>();
        const uniqueAssessments = sortedAssessments.filter(assessment => {
          const assessmentId = assessment._id || assessment.id;
          const timestamp = assessment.timestamp;
          const key = `${assessmentId}_${timestamp}`;
          
          if (seenAssessmentIds.has(key)) {
            return false; // Skip duplicate
          }
          seenAssessmentIds.add(key);
          return true;
        }).slice(0, 5); // Get last 5 unique assessments
        
        const activityItems = uniqueAssessments.map((assessment, index) => {
          const timeDiff = Date.now() - new Date(assessment.timestamp).getTime();
          const hoursAgo = Math.floor(timeDiff / (1000 * 60 * 60));
          const daysAgo = Math.floor(hoursAgo / 24);
          
          let timeText = '';
          if (daysAgo > 0) {
            timeText = `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`;
          } else if (hoursAgo > 0) {
            timeText = `${hoursAgo} hour${hoursAgo > 1 ? 's' : ''} ago`;
          } else {
            timeText = 'Just now';
          }
          
          return {
            id: `dashboard_assessment_${assessment._id || assessment.id}_${index}`,
            text: `Assessment completed for ${assessment.patientName} (Case: ${assessment.patientCaseNumber}), Nasality score: ${assessment.rating || 'N/A'}`,
            time: timeText,
            type: 'success'
          };
        });
        
        // Add patient addition activity if we have recent patients
        const recentPatients = patients
          .sort((a: any, b: any) => new Date(b.createdAt || b._id).getTime() - new Date(a.createdAt || a._id).getTime());
        
        // Remove duplicate patients
        const seenPatientIds = new Set<string>();
        const uniquePatients = recentPatients.filter((patient: any) => {
          const patientId = patient._id || patient.id;
          if (seenPatientIds.has(patientId)) {
            return false; // Skip duplicate
          }
          seenPatientIds.add(patientId);
          return true;
        }).slice(0, 2);
        
        uniquePatients.forEach((patient: any, index: number) => {
          const timeDiff = Date.now() - new Date(patient.createdAt || patient._id).getTime();
          const daysAgo = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
          
          if (daysAgo <= 7) { // Only show patients added in last 7 days
            activityItems.push({
              id: `dashboard_patient_${patient._id || patient.id}_${index}`,
              text: `New patient added: ${patient.fullName} (Case: ${patient.caseNumber})`,
              time: `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`,
              type: 'info'
            });
          }
        });
        
        // Sort activities by time and take top 5
        setRecentActivity(activityItems.slice(0, 5));
        
      } else {
        setPatientCount(0);
        setTotalAssessments(0);
        setTodayAssessments(0);
        setPendingReviews(0);
        setRecentActivity([]);
        setAllAssessments([]);
        setAllPatients([]);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setPatientCount(0);
      setTotalAssessments(0);
      setTodayAssessments(0);
      setPendingReviews(0);
      setRecentActivity([]);
      setAllAssessments([]);
      setAllPatients([]);
    } finally {
      // setIsRefreshing(false); // Removed as per edit hint
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Listen for storage changes to refresh data when assessments are added
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'assessmentUpdated' || e.key === 'patientAdded') {
        fetchDashboardData();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [fetchDashboardData]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const getFormattedDate = () => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = now.toLocaleString('default', { month: 'long' });
    const year = now.getFullYear();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${day} ${month} ${year} ${hours}:${minutes} ${ampm}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Welcome back, Dr {user?.fullName ? user.fullName.replace(/^dr\.?\s*/i, '') : 'Doctor'}!
            </h1>
            <p className="text-lg text-gray-500 mb-6">
              As on {getFormattedDate()}, you have the following:
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <StatsCard
            title="Total Patients"
            value={patientCount}
            icon={Users}
            color="blue"
          />
          <StatsCard
            title="Assessments Done"
            value={totalAssessments}
            icon={FileCheck}
            color="green"
          />
          <StatsCard
            title="Assessment Pending for Review"
            value={pendingReviews}
            icon={Clock}
            color="orange"
          />
        </div>

        {/* Action Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <ActionCard
            title="Add Patient"
            description="Add a new patient and start assessment"
            icon={Plus}
            color="green"
            onClick={() => navigate('/add-patient')}
          />
          <ActionCard
            title="Select Patient"
            description="Choose existing patient for assessment"
            icon={UserCheck}
            color="blue"
            onClick={() => navigate('/select-patient')}
          />
          <ActionCard
            title="Reports"
            description="Generate and download assessment reports"
            icon={BarChart3}
            color="purple"
            onClick={() => navigate('/assessment-reports')}
          />
          <ActionCard
            title="Download All Details"
            description="Export all patient details with analysis scores"
            icon={Download}
            color="blue"
            onClick={() => setIsDownloadModalOpen(true)}
          />
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Recent Activity</h2>
            <Button size="sm" variant="outline" onClick={() => navigate('/recent-activity?view=activity')} className="text-blue-600 border-blue-200 hover:bg-blue-50">View All</Button>
          </div>

          <div className="space-y-4">
            {paginatedActivity.length > 0 ? (
              paginatedActivity.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className={`w-2 h-2 rounded-full mt-2 ${activity.type === 'success' ? 'bg-green-500' : 'bg-blue-500'}`} />
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">{activity.text}</p>
                    <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <FileCheck className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No recent activity</p>
                <p className="text-sm">Start by adding a patient or completing an assessment</p>
              </div>
            )}
          </div>
          {activityTotalPages > 1 && (
            <Pagination className="mt-4">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setActivityPage(activityPage > 1 ? activityPage - 1 : 1)}
                    aria-disabled={activityPage === 1}
                  />
                </PaginationItem>
                {[...Array(activityTotalPages)].map((_, i) => (
                  <PaginationItem key={i}>
                    <PaginationLink
                      isActive={activityPage === i + 1}
                      onClick={() => setActivityPage(i + 1)}
                      href="#"
                    >
                      {i + 1}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setActivityPage(activityPage < activityTotalPages ? activityPage + 1 : activityTotalPages)}
                    aria-disabled={activityPage === activityTotalPages}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </div>
      </div>



      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
      />

      {/* Download Modal */}
      <DownloadModal
        isOpen={isDownloadModalOpen}
        onClose={() => setIsDownloadModalOpen(false)}
      />

      {/* Debug Audio Modal */}
      <DebugAudioModal
        isOpen={isDebugAudioModalOpen}
        onClose={() => setIsDebugAudioModalOpen(false)}
      />
    </div>
  );
};

export default Dashboard;
