import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { useToast } from '@/components/ui/use-toast';
import { 
  Search, 
  ArrowLeft,
  Clock,
  UserPlus,
  FileCheck
} from 'lucide-react';

interface ActivityItem {
  id: string; // Changed to string to accommodate unique IDs
  text: string;
  time: string;
  type: 'success' | 'info' | 'warning';
  timestamp: string;
  relatedData?: any;
}

export default function RecentActivity() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [filteredActivity, setFilteredActivity] = useState<ActivityItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Calculate pagination
  const totalPages = Math.ceil(filteredActivity.length / itemsPerPage);
  const paginatedActivity = filteredActivity.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:7860/api/patients', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        const patients = data.patients || [];
        let allAssessments: any[] = [];
        
        patients.forEach((patient: any) => {
          (patient.assessments || []).forEach((assessment: any) => {
            allAssessments.push({
              ...assessment,
              patientName: patient.fullName,
              patientPhoto: patient.photoUrl,
              caseNumber: patient.caseNumber,
              patientId: patient._id
            });
          });
        });
        
        // Sort by timestamp descending
        allAssessments.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        
        // Generate recent activity items
        generateRecentActivity(allAssessments, patients);
        
      } else {
        setRecentActivity([]);
      }
    } catch {
      setRecentActivity([]);
      toast({
        title: "Error",
        description: "Failed to load recent activity.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Listen for assessment updates to refresh data
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'assessmentUpdated' || e.key === 'assessmentSaved' || e.key === 'patientAdded') {
        fetchData();
      }
    };

    const handleAssessmentUpdate = () => {
      fetchData();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('assessmentSaved', handleAssessmentUpdate);
    window.addEventListener('assessmentUpdated', handleAssessmentUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('assessmentSaved', handleAssessmentUpdate);
      window.removeEventListener('assessmentUpdated', handleAssessmentUpdate);
    };
  }, [fetchData]);

  const generateRecentActivity = (allAssessments: any[], patients: any[]) => {
    const activityItems: ActivityItem[] = [];
    const seenAssessmentIds = new Set<string>(); // Track seen assessment IDs
    const seenPatientIds = new Set<string>(); // Track seen patient IDs
    
    // Get recent assessments (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentAssessments = allAssessments.filter(assessment => 
      new Date(assessment.timestamp) >= thirtyDaysAgo
    );
    
    // Remove duplicates based on assessment ID and timestamp
    const uniqueAssessments = recentAssessments.filter(assessment => {
      const assessmentId = assessment._id || assessment.id;
      const timestamp = assessment.timestamp;
      const patientName = assessment.patientName;
      const caseNumber = assessment.caseNumber;
      const score = assessment.score;
      const rating = assessment.rating;
      
      // Create a more comprehensive key for duplicate detection
      const key = `${patientName}_${caseNumber}_${score}_${rating}_${timestamp}`;
      
      if (seenAssessmentIds.has(key)) {
        console.log('Duplicate assessment detected:', key);
        return false; // Skip duplicate
      }
      seenAssessmentIds.add(key);
      return true;
    });
    
    // Additional duplicate detection: group by time proximity and content
    const finalUniqueAssessments: any[] = [];
    const timeGroupedAssessments = new Map<string, any[]>();
    
    uniqueAssessments.forEach(assessment => {
      const timestamp = new Date(assessment.timestamp);
      const timeKey = timestamp.toISOString().slice(0, -5); // Remove seconds and milliseconds
      const contentKey = `${assessment.patientName}_${assessment.caseNumber}_${assessment.score}_${assessment.rating}`;
      const groupKey = `${timeKey}_${contentKey}`;
      
      if (!timeGroupedAssessments.has(groupKey)) {
        timeGroupedAssessments.set(groupKey, []);
      }
      timeGroupedAssessments.get(groupKey)!.push(assessment);
    });
    
    // Take only the first assessment from each time group
    timeGroupedAssessments.forEach((assessments, groupKey) => {
      if (assessments.length > 0) {
        finalUniqueAssessments.push(assessments[0]);
      }
    });
    
    // Sort by timestamp and limit
    const limitedAssessments = finalUniqueAssessments
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 20);
    
    limitedAssessments.forEach((assessment, index) => {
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
      
      activityItems.push({
        id: `assessment_${assessment._id || assessment.id}_${index}`, // Use unique ID
        text: `Assessment completed for ${assessment.patientName} (Case: ${assessment.caseNumber}) - Nasality score: ${assessment.rating || 'N/A'}`,
        time: timeText,
        type: 'success',
        timestamp: assessment.timestamp,
        relatedData: assessment
      });
    });
    
    // Get recent patients (last 30 days)
    const recentPatients = patients.filter((patient: any) => {
      const patientDate = new Date(patient.createdAt || patient._id);
      return patientDate >= thirtyDaysAgo;
    });
    
    // Remove duplicate patients
    const uniquePatients = recentPatients.filter((patient: any) => {
      const patientId = patient._id || patient.id;
      if (seenPatientIds.has(patientId)) {
        return false; // Skip duplicate
      }
      seenPatientIds.add(patientId);
      return true;
    }).slice(0, 10); // Limit to 10 most recent unique patients
    
    uniquePatients.forEach((patient: any, index: number) => {
      const timeDiff = Date.now() - new Date(patient.createdAt || patient._id).getTime();
      const daysAgo = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
      
      let timeText = '';
      if (daysAgo > 0) {
        timeText = `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`;
      } else {
        timeText = 'Today';
      }
      
      activityItems.push({
        id: `patient_${patient._id || patient.id}_${index}`, // Use unique ID
        text: `New patient added: ${patient.fullName} (Case: ${patient.caseNumber})`,
        time: timeText,
        type: 'info',
        timestamp: patient.createdAt || patient._id,
        relatedData: patient
      });
    });
    
    // Sort all activities by timestamp and take most recent
    activityItems.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    setRecentActivity(activityItems);
    setFilteredActivity(activityItems);
  };

  useEffect(() => {
    // Filter recent activity
    let filtered = recentActivity;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(activity => 
        activity.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        new Date(activity.timestamp).toLocaleDateString().includes(searchTerm.toLowerCase()) ||
        new Date(activity.timestamp).toLocaleTimeString().includes(searchTerm.toLowerCase())
      );
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      
      switch (dateFilter) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          filtered = filtered.filter(activity => 
            new Date(activity.timestamp) >= filterDate
          );
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          filtered = filtered.filter(activity => 
            new Date(activity.timestamp) >= filterDate
          );
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          filtered = filtered.filter(activity => 
            new Date(activity.timestamp) >= filterDate
          );
          break;
      }
    }

    setFilteredActivity(filtered);
  }, [searchTerm, dateFilter, recentActivity]);

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <FileCheck className="h-5 w-5 text-green-500" />;
      case 'info':
        return <UserPlus className="h-5 w-5 text-blue-500" />;
      case 'warning':
        return <Clock className="h-5 w-5 text-orange-500" />;
      default:
        return <FileCheck className="h-5 w-5 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12 text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            Loading Recent Activity...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
              <Clock className="h-5 w-5 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-white">Recent Activity</h1>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/dashboard')}
            className="text-white hover:bg-white/20"
          >
            ✕
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg p-6 mb-6 shadow-lg">
          <div className="flex flex-col lg:flex-row gap-4 items-end">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by activity, date, or time..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-4">
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by date" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                </SelectContent>
              </Select>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Search className="h-4 w-4 mr-2" />
                SEARCH
              </Button>
            </div>
          </div>
        </div>

        {/* Recent Activity List */}
        <Card className="shadow-lg">
          <CardContent className="p-6">
            <div className="space-y-4">
              {paginatedActivity.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium">No recent activity found</p>
                  <p className="text-sm">Start by adding a patient or completing an assessment</p>
                </div>
              ) : (
                paginatedActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex-shrink-0 mt-1">
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{activity.text}</p>
                      <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex justify-center">
            <Pagination className="bg-white rounded-lg p-4 shadow-lg">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(currentPage > 1 ? currentPage - 1 : 1)}
                    aria-disabled={currentPage === 1}
                    className="cursor-pointer"
                  />
                </PaginationItem>
                {[...Array(totalPages)].map((_, i) => (
                  <PaginationItem key={i}>
                    <PaginationLink
                      isActive={currentPage === i + 1}
                      onClick={() => setCurrentPage(i + 1)}
                      href="#"
                      className="cursor-pointer"
                    >
                      {i + 1}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(currentPage < totalPages ? currentPage + 1 : totalPages)}
                    aria-disabled={currentPage === totalPages}
                    className="cursor-pointer"
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>
    </div>
  );
} 
