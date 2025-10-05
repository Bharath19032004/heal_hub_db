import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, User, Edit, Save, Mic, FileText, Camera, X, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const AddPatient = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Check URL parameters for edit mode
  const urlParams = new URLSearchParams(window.location.search);
  const editPatientId = urlParams.get('edit');
  
  // Check if we're editing an existing patient
  const editPatient = location.state?.editPatient;
  const isEditing = !!editPatient || !!editPatientId;

  const [formData, setFormData] = useState<{
    caseNumber: string;
    firstName: string;
    lastName: string;
    age: string;
    gender: string;
    phoneNumber: string;
    emailAddress: string;
    medicalHistory: string;
    referredBy: string;
    city: string;
  }>({
    caseNumber: editPatient?.caseNumber || '',
    firstName: editPatient?.firstName || '',
    lastName: editPatient?.lastName || '',
    age: editPatient?.age || '',
    gender: editPatient?.gender || '',
    phoneNumber: editPatient?.phoneNumber || '',
    emailAddress: editPatient?.emailAddress || '',
    medicalHistory: editPatient?.medicalHistory || '',
    referredBy: editPatient?.referredBy || '',
    city: editPatient?.city || ''
  });

  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(editPatient?.photoUrl ? `http://localhost:7860/api/patient-photo/${editPatient.photoUrl}` : null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [isVideoReady, setIsVideoReady] = useState(false);

  const [isSaved, setIsSaved] = useState(false);
  const [savedPatientData, setSavedPatientData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch patient data if editing via URL
  useEffect(() => {
    const fetchPatientData = async () => {
      if (editPatientId && !editPatient) {
        setIsLoading(true);
        try {
          const token = localStorage.getItem('token');
          const response = await fetch(`http://localhost:7860/api/patients/${editPatientId}`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          if (response.ok) {
            const data = await response.json();
            setFormData({
              caseNumber: data.patient.caseNumber || '',
              firstName: data.patient.firstName || '',
              lastName: data.patient.lastName || '',
              age: data.patient.age || '',
              gender: data.patient.gender || '',
              phoneNumber: data.patient.phoneNumber || '',
              emailAddress: data.patient.emailAddress || '',
              medicalHistory: data.patient.medicalHistory || '',
              referredBy: data.patient.referredBy || '',
              city: data.patient.city || ''
            });
          } else {
            toast({
              title: "Error",
              description: "Failed to load patient data",
              variant: "destructive",
            });
            navigate('/select-patient');
          }
        } catch (error) {
          console.error('Fetch patient error:', error);
          toast({
            title: "Error",
            description: "Network error. Please try again.",
            variant: "destructive",
          });
          navigate('/select-patient');
        } finally {
          setIsLoading(false);
        }
      }
    };

    fetchPatientData();
  }, [editPatientId, editPatient, navigate, toast]);

  // Cleanup camera stream when component unmounts
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  const capitalizeWords = (str: string) => str.replace(/\b\w/g, c => c.toUpperCase());

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: (field === 'firstName' || field === 'lastName') ? capitalizeWords(value) : value
    }));
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log('handlePhotoChange called');
    console.log('Files:', event.target.files);
    const file = event.target.files?.[0];
    if (file) {
      console.log('File selected:', file.name, file.size, file.type);
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Error",
          description: "File size must be less than 5MB",
          variant: "destructive",
        });
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Error",
          description: "Please select an image file",
          variant: "destructive",
        });
        return;
      }

      setPhotoFile(file);
      console.log('Photo file set, starting FileReader');
      const reader = new FileReader();
      reader.onload = (e) => {
        console.log('FileReader onload called');
        setSelectedPhoto(e.target?.result as string);
        console.log('Photo set successfully');
        toast({
          title: "Success",
          description: "Photo uploaded successfully",
        });
      };
      reader.onerror = (e) => {
        console.error('FileReader error:', e);
        toast({
          title: "Error",
          description: "Failed to read image file",
          variant: "destructive",
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const openCamera = async () => {
    console.log('openCamera called');
    try {
      // First check if camera is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast({
          title: "Camera Not Supported",
          description: "Your browser doesn't support camera access.",
          variant: "destructive",
        });
        return;
      }

      // Clean up any existing camera stream first
      if (cameraStream) {
        console.log('Cleaning up existing camera stream');
        cameraStream.getTracks().forEach(track => track.stop());
        setCameraStream(null);
        // Small delay to ensure cleanup is complete
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Reset video ready state and clear any existing photo
      setIsVideoReady(false);
      setIsCameraOpen(true);
      console.log('Camera state reset, requesting camera access...');

      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      setCameraStream(stream);
      
      // Set a timeout to fallback if video doesn't load
      const timeout = setTimeout(() => {
        if (!isVideoReady) {
          console.log('Video loading timeout, forcing ready state');
          setIsVideoReady(true);
        }
      }, 3000);
      
      // Wait for video element to be ready
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Set up event listeners
        videoRef.current.onloadedmetadata = () => {
          console.log('Video metadata loaded');
          clearTimeout(timeout);
          if (videoRef.current) {
            videoRef.current.play()
              .then(() => {
                console.log('Video playing successfully');
                setIsVideoReady(true);
              })
              .catch(err => {
                console.error('Error playing video:', err);
                setIsVideoReady(true); // Still allow capture even if autoplay fails
                toast({
                  title: "Video Error",
                  description: "Video may not autoplay, but capture should still work.",
                  variant: "destructive",
                });
              });
          }
        };

        videoRef.current.oncanplay = () => {
          console.log('Video can play');
          clearTimeout(timeout);
          setIsVideoReady(true);
        };

        videoRef.current.onerror = (e) => {
          console.error('Video error:', e);
          clearTimeout(timeout);
          toast({
            title: "Video Error",
            description: "Error loading video stream.",
            variant: "destructive",
          });
        };
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setIsCameraOpen(false);
      
      let errorMessage = "Unable to access camera. Please check permissions.";
      
      if (error.name === 'NotAllowedError') {
        errorMessage = "Camera access denied. Please allow camera permissions and try again.";
      } else if (error.name === 'NotFoundError') {
        errorMessage = "No camera found on this device.";
      } else if (error.name === 'NotReadableError') {
        errorMessage = "Camera is already in use by another application.";
      }
      
      toast({
        title: "Camera Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const closeCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraOpen(false);
    setIsVideoReady(false);
    
    // Clean up video element
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const switchCamera = async () => {
    closeCamera();
    const newFacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newFacingMode);
    
    setTimeout(() => {
      openCamera();
    }, 300);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current && videoRef.current.videoWidth > 0) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      // Draw video frame to canvas
      const context = canvas.getContext('2d');
      if (context) {
        // If using front camera, flip the image horizontally for natural photo
        if (facingMode === 'user') {
          context.scale(-1, 1);
          context.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
        } else {
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
        }
        
        // Convert canvas to blob and create file
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], 'captured-photo.jpg', { type: 'image/jpeg' });
            setPhotoFile(file);
            
            // Convert to data URL for preview
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            setSelectedPhoto(dataUrl);
            
            closeCamera();
            
            toast({
              title: "Success",
              description: "Photo captured successfully",
            });
          }
        }, 'image/jpeg', 0.8);
      }
    } else {
      toast({
        title: "Error",
        description: "Camera not ready. Please wait for the video to load.",
        variant: "destructive",
      });
    }
  };

  const removePhoto = () => {
    setSelectedPhoto(null);
    setPhotoFile(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    const requiredFields = ['firstName', 'lastName', 'age', 'phoneNumber'];
    for (const field of requiredFields) {
      if (!formData[field]) {
        toast({
          title: "Error",
          description: `${field.charAt(0).toUpperCase() + field.slice(1)} is required`,
          variant: "destructive",
        });
        return;
      }
    }

    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');
      const url = isEditing 
        ? `http://localhost:7860/api/patients/${editPatient?.id || editPatientId}`
        : 'http://localhost:7860/api/patients';
      
      // Prepare data with photo if available
      const submitData: any = { ...formData };
      console.log('Form data:', formData);
      console.log('Selected photo:', selectedPhoto ? 'Yes' : 'No');
      console.log('Photo file:', photoFile ? photoFile.name : 'No file');
      
      if (selectedPhoto && photoFile) {
        submitData.photo = selectedPhoto;
        console.log('Photo included in submission:', photoFile.name, photoFile.size);
        console.log('Photo data length:', selectedPhoto.length);
      } else {
        console.log('No photo to upload');
      }
      
      console.log('Final submit data keys:', Object.keys(submitData));

      console.log('Sending request to:', url);
      console.log('Request method:', isEditing ? 'PUT' : 'POST');
      
      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(submitData),
      });
      
      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      const data = await response.json();
      console.log('Response data:', data);

      if (response.ok) {
        const finalData = {
          ...formData,
          id: isEditing ? (editPatient?.id || editPatientId) : data.patient.id,
          caseNumber: formData.caseNumber || data.patient.caseNumber,
          fullName: `${formData.firstName} ${formData.lastName}`.trim(),
          photoUrl: data.patient.photoUrl || (data.patient.photoUrl === '' ? '' : undefined)
        };
        
        setSavedPatientData(finalData);
        setIsSaved(true);
        
        // Notify dashboard to refresh data
        localStorage.setItem('patientAdded', Date.now().toString());
        // Trigger storage event for other tabs/windows
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'patientAdded',
          newValue: Date.now().toString()
        }));
        
        toast({
          title: isEditing ? "Patient Updated" : "Patient Saved",
          description: `Patient ${finalData.fullName} has been ${isEditing ? 'updated' : 'saved'} successfully.`,
        });
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to save patient",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Save patient error:', error);
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoToAudio = () => {
    navigate('/assessment', { 
      state: { 
        selectedPatient: savedPatientData,
        startWithAudio: true 
      } 
    });
  };

  const handleGoToAssessment = () => {
    navigate('/assessment', { 
      state: { 
        selectedPatient: savedPatientData 
      } 
    });
  };

  const handleGoToResults = () => {
    navigate('/assessment-results', { 
      state: { 
        selectedPatient: savedPatientData 
      } 
    });
  };

  if (isSaved) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-green-600 mb-2">
              Patient {isEditing ? 'Updated' : 'Saved'} Successfully!
            </h1>
            <p className="text-gray-600">Choose your next action</p>
          </div>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Patient Summary</CardTitle>
              <CardDescription>Review the saved patient information</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><strong>ID:</strong> {savedPatientData.caseNumber}</div>
                <div><strong>Name:</strong> {savedPatientData.fullName}</div>
                <div><strong>Age:</strong> {savedPatientData.age}</div>
                <div><strong>Gender:</strong> {savedPatientData.gender}</div>
                <div><strong>Phone:</strong> {savedPatientData.phoneNumber}</div>
                <div><strong>Referred By:</strong> {savedPatientData.referredBy || 'Not specified'}</div>
                <div><strong>City:</strong> {savedPatientData.city || 'Not specified'}</div>
                {savedPatientData.photoUrl && (
                  <div className="md:col-span-2">
                    <strong>Photo:</strong> 
                    <img 
                      src={`http://localhost:7860/api/patient-photo/${savedPatientData.photoUrl}`}
                      alt="Patient"
                      className="w-16 h-16 object-cover rounded-lg border ml-2 inline-block"
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Button
              onClick={() => {
                setIsSaved(false);
                // Refresh the form with current data
                const nameParts = (savedPatientData.fullName || '').split(' ');
                setFormData({
                  caseNumber: savedPatientData.caseNumber || '',
                  firstName: nameParts[0] || '',
                  lastName: nameParts.slice(1).join(' ') || '',
                  age: savedPatientData.age || '',
                  gender: savedPatientData.gender || '',
                  phoneNumber: savedPatientData.phoneNumber || '',
                  emailAddress: savedPatientData.emailAddress || '',
                  medicalHistory: savedPatientData.medicalHistory || '',
                  referredBy: savedPatientData.referredBy || '',
                  city: savedPatientData.city || ''
                });
                      if (savedPatientData.photoUrl) {
        setSelectedPhoto(`http://localhost:7860/api/patient-photo/${savedPatientData.photoUrl}`);
                }
              }}
              variant="outline"
              className="h-20 flex flex-col items-center space-y-2"
            >
              <Edit className="h-6 w-6" />
              <span>Recheck & Edit</span>
            </Button>
            
            <Button
              onClick={handleGoToAudio}
              className="h-20 flex flex-col items-center space-y-2 bg-blue-600 hover:bg-blue-700"
            >
              <Mic className="h-6 w-6" />
              <span>Audio Recording</span>
            </Button>
            
            <Button
              onClick={handleGoToAssessment}
              className="h-20 flex flex-col items-center space-y-2 bg-green-600 hover:bg-green-700"
            >
              <FileText className="h-6 w-6" />
              <span>Start Assessment</span>
            </Button>
            
            <Button
              onClick={handleGoToResults}
              className="h-20 flex flex-col items-center space-y-2 bg-purple-600 hover:bg-purple-700"
            >
              <FileText className="h-6 w-6" />
              <span>View Results</span>
            </Button>
          </div>

          <div className="flex justify-center">
            <Button
              onClick={() => navigate('/dashboard')}
              variant="outline"
            >
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isEditing ? 'Edit Patient' : 'Add New Patient'}
          </h1>
          <p className="text-gray-600">
            {isEditing ? 'Update patient information' : 'Enter patient information to begin assessment'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Patient Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>Patient Information (Step 1 of 3)</span>
              </CardTitle>
              <CardDescription>Basic patient details and contact information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="caseNumber">ID</Label>
                  <Input
                    id="caseNumber"
                    placeholder="Auto-generated if left empty"
                    value={formData.caseNumber}
                    onChange={(e) => handleInputChange('caseNumber', e.target.value)}
                    className="bg-green-50 border-green-200"
                  />
                  <p className="text-xs text-green-600">Auto-generated if left empty</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input
                      id="firstName"
                      placeholder="Enter first name"
                      required
                      value={formData.firstName}
                      onChange={(e) => handleInputChange('firstName', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name *</Label>
                    <Input
                      id="lastName"
                      placeholder="Enter last name"
                      required
                      value={formData.lastName}
                      onChange={(e) => handleInputChange('lastName', e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="age">Age *</Label>
                  <Input
                    id="age"
                    placeholder="Enter age"
                    type="number"
                    required
                    value={formData.age}
                    onChange={(e) => handleInputChange('age', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={formData.gender} onValueChange={(value) => handleInputChange('gender', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Phone Number *</Label>
                  <Input
                    id="phoneNumber"
                    placeholder="Enter phone number"
                    required
                    value={formData.phoneNumber}
                    onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emailAddress">Email Address</Label>
                  <Input
                    id="emailAddress"
                    placeholder="Enter email address"
                    type="email"
                    value={formData.emailAddress}
                    onChange={(e) => handleInputChange('emailAddress', e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Medical History */}
          <Card>
            <CardHeader>
              <CardTitle>Medical History</CardTitle>
              <CardDescription>Patient's medical background and doctor information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="medicalHistory">Medical History</Label>
                <Textarea
                  id="medicalHistory"
                  placeholder="Enter relevant medical details"
                  rows={4}
                  value={formData.medicalHistory}
                  onChange={(e) => handleInputChange('medicalHistory', e.target.value)}
                  className="bg-green-50 border-green-200"
                />
              </div>

              {/* Doctor Information Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-gray-900 border-b border-gray-200 pb-2">
                  Doctor Information
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="referredBy">Referred By</Label>
                    <Input
                      id="referredBy"
                      placeholder="Enter referring doctor's name"
                      value={formData.referredBy || ''}
                      onChange={(e) => handleInputChange('referredBy', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      placeholder="Enter city"
                      value={formData.city || ''}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Patient Photo Section */}
          <Card>
            <CardHeader>
              <CardTitle>Patient Photo</CardTitle>
              <CardDescription>Choose how you want to add the patient's photo</CardDescription>
            </CardHeader>
            <CardContent>
              {selectedPhoto ? (
                <div className="text-center">
                  <div className="relative inline-block">
                    <img 
                      src={selectedPhoto} 
                      alt="Patient" 
                      className="w-32 h-32 object-cover rounded-lg border-2 border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
                    >
                      ×
                    </button>
                  </div>
                  <p className="text-sm text-gray-500 mt-2">Photo ready</p>
                  <div className="flex gap-2 justify-center mt-3">
                    <Button 
                      variant="outline" 
                      type="button" 
                      onClick={async () => {
                        // Clear current photo and open camera
                        setSelectedPhoto(null);
                        setPhotoFile(null);
                        await openCamera();
                      }}
                      className="text-blue-600 border-blue-200 hover:bg-blue-50"
                      disabled={isCameraOpen}
                    >
                      <Camera className="h-4 w-4 mr-2" />
                      {isCameraOpen ? 'Opening Camera...' : 'Retake Photo'}
                    </Button>
                    <Button 
                      variant="outline" 
                      type="button" 
                      onClick={() => document.getElementById('photo-upload')?.click()}
                      className="text-green-600 border-green-200 hover:bg-green-50"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload New
                    </Button>
                  </div>
                </div>
              ) : isCameraOpen ? (
                <div className="text-center">
                  <div className="relative inline-block">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-80 h-60 object-cover rounded-lg border-2 border-gray-200 bg-gray-100 ${isVideoReady ? 'block' : 'hidden'}`}
                      style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
                    />
                    <canvas
                      ref={canvasRef}
                      className="hidden"
                    />
                    {/* Loading indicator */}
                    {!isVideoReady && (
                      <div className="w-80 h-60 flex items-center justify-center bg-gray-100 rounded-lg border-2 border-gray-200">
                        <div className="text-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                          <p className="text-sm text-gray-600">Loading camera...</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 justify-center mt-4">
                    <Button 
                      variant="outline" 
                      type="button" 
                      onClick={switchCamera}
                      className="text-blue-600 border-blue-200 hover:bg-blue-50"
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Switch Camera
                    </Button>
                    <Button 
                      type="button" 
                      onClick={capturePhoto}
                      disabled={!isVideoReady}
                      className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
                    >
                      <Camera className="h-4 w-4 mr-2" />
                      Capture Photo
                    </Button>
                    <Button 
                      variant="outline" 
                      type="button" 
                      onClick={closeCamera}
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Option 1: Take Photo */}
                  <div className="border-2 border-dashed border-blue-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors bg-blue-50/30">
                    <div className="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                      <Camera className="h-8 w-8 text-blue-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Take Photo</h3>
                    
                                          <div className="space-y-2">
                        <Button 
                          type="button" 
                          onClick={openCamera}
                          className="bg-blue-600 hover:bg-blue-700 w-full"
                        >
                          <Camera className="h-4 w-4 mr-2" />
                          Open Camera
                        </Button>
                      </div>
                  </div>

                  {/* Option 2: Upload Photo */}
                  <div 
                    className="border-2 border-dashed border-green-300 rounded-lg p-6 text-center hover:border-green-400 transition-colors bg-green-50/30 cursor-pointer"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.add('border-green-400', 'bg-green-50');
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove('border-green-400', 'bg-green-50');
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove('border-green-400', 'bg-green-50');
                      const files = e.dataTransfer.files;
                      if (files.length > 0) {
                        const file = files[0];
                        const input = document.getElementById('photo-upload') as HTMLInputElement;
                        if (input) {
                          input.files = files;
                          input.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                      }
                    }}
                  >
                    <div className="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                      <Upload className="h-8 w-8 text-green-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload Photo</h3>
                    
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                      id="photo-upload"
                    />
                    <Button 
                      variant="outline" 
                      type="button" 
                      className="w-full border-green-200 text-green-600 hover:bg-green-50"
                      onClick={() => {
                        const input = document.getElementById('photo-upload') as HTMLInputElement;
                        if (input) {
                          input.click();
                        }
                      }}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Choose File
                    </Button>
                    <p className="text-xs text-gray-500 mt-2">Drag & drop or click to browse</p>
                    <p className="text-xs text-gray-500">JPG, PNG, GIF (Max 5MB)</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4">
            <Button 
              variant="outline" 
              type="button"
              onClick={() => navigate('/dashboard')}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? 'Saving...' : (isEditing ? 'Update Patient' : 'Save Patient')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddPatient;
