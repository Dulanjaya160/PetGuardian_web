// API Service for PetGuardian Backend Integration

const API_BASE_URL = 'http://localhost:8080/api';
const AI_SERVICE_URL = 'http://127.0.0.1:5000';

// Helper function for API calls
async function apiCall(endpoint: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    let errorMessage = `API Error: ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData && errorData.message) {
        errorMessage = errorData.message;
      }
    } catch (e) {
      // If response is not JSON, use default status text
    }
    throw new Error(errorMessage);
  }

  // Return empty object for DELETE requests
  if (options.method === 'DELETE') {
    return {};
  }

  // Handle empty or non-JSON responses (e.g., 201 Created with no body)
  const text = await response.text();
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch (e) {
    // If it's not JSON but has content, return as is or {}
    return { message: text };
  }
}

// Pet API
export const petApi = {
  getAll: () => apiCall('/pets'),

  getById: (id: number) => apiCall(`/pets/${id}`),

  getByOwnerId: (ownerId: number) => apiCall(`/pets/owner/${ownerId}`),

  create: (pet: any) => apiCall('/pets', {
    method: 'POST',
    body: JSON.stringify(pet),
  }),

  update: (id: number, pet: any) => apiCall(`/pets/${id}`, {
    method: 'PUT',
    body: JSON.stringify(pet),
  }),

  delete: (id: number) => apiCall(`/pets/${id}`, {
    method: 'DELETE',
  }),
};

// User API (for future implementation)
export const userApi = {
  login: (email: string, password: string) => apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),

  register: (userData: any) => apiCall('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  }),
};

// Vaccination API
export const vaccinationApi = {
  create: (passportId: number, vaccination: any) => apiCall(`/health/${passportId}/vaccinations`, {
    method: 'POST',
    body: JSON.stringify(vaccination),
  }),

  update: (id: number, vaccination: any) => apiCall(`/health/vaccinations/${id}`, {
    method: 'PUT',
    body: JSON.stringify(vaccination),
  }),

  delete: (id: number) => apiCall(`/health/vaccinations/${id}`, {
    method: 'DELETE',
  }),
};

// Medical Records API
export const medicalRecordApi = {
  create: (passportId: number, record: any) => apiCall(`/health/${passportId}/records`, {
    method: 'POST',
    body: JSON.stringify(record),
  }),

  update: (id: number, record: any) => apiCall(`/health/records/${id}`, {
    method: 'PUT',
    body: JSON.stringify(record),
  }),

  delete: (id: number) => apiCall(`/health/records/${id}`, {
    method: 'DELETE',
  }),
};

// Allergy API
export const allergyApi = {
  create: (passportId: number, allergy: any) => apiCall(`/health/${passportId}/allergies`, {
    method: 'POST',
    body: JSON.stringify(allergy),
  }),

  update: (id: number, allergy: any) => apiCall(`/health/allergies/${id}`, {
    method: 'PUT',
    body: JSON.stringify(allergy),
  }),

  delete: (id: number) => apiCall(`/health/allergies/${id}`, {
    method: 'DELETE',
  }),
};

// Symptom Scan API
export const symptomScanApi = {
  getByPetId: (petId: number) => apiCall(`/symptom-scans/pet/${petId}`),

  create: (scan: any) => apiCall('/symptom-scans', {
    method: 'POST',
    body: JSON.stringify(scan),
  }),

  updateSeverity: (id: number, severity: string) => apiCall(`/symptom-scans/${id}/severity`, {
    method: 'PATCH',
    body: JSON.stringify(severity),
  }),

  delete: (id: number) => apiCall(`/symptom-scans/${id}`, {
    method: 'DELETE',
  }),

  // Link to real AI service on port 5000
  diagnose: async (imageFile: File) => {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await fetch(`${AI_SERVICE_URL}/predict`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`AI Scan Error: ${response.statusText}`);
    }

    return response.json();
  },

  // Enhanced diagnosis with emergency detection
  diagnoseEnhanced: async (imageFile: File) => {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await fetch(`${AI_SERVICE_URL}/predict/enhanced`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`AI Enhanced Scan Error: ${response.statusText}`);
    }

    return response.json();
  },
  
  // Breed classification
  predictBreed: async (imageFile: File) => {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await fetch(`${AI_SERVICE_URL}/predict-breed`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Breed Prediction Error: ${response.statusText}`);
    }

    return response.json();
  },
};

// Vet API
export const vetApi = {
  getAll: () => apiCall('/vets'),

  getById: (id: number) => apiCall(`/vets/${id}`),

  create: (vet: any) => apiCall('/vets', {
    method: 'POST',
    body: JSON.stringify(vet),
  }),

  delete: (id: number) => apiCall(`/vets/${id}`, {
    method: 'DELETE',
  }),

  getNearby: (lat: number, lon: number, radius: number = 5.0) =>
    apiCall(`/vets/nearby?lat=${lat}&lon=${lon}&radius=${radius}`),

  getEmergency: () => apiCall('/vets/emergency'),
};

// Community API
export const communityApi = {
  getAll: () => apiCall('/community'),
  create: (post: any) => apiCall('/community', {
    method: 'POST',
    body: JSON.stringify(post),
  }),
  update: (id: number, post: any) => apiCall(`/community/${id}`, {
    method: 'PUT',
    body: JSON.stringify(post),
  }),
  delete: (id: number) => apiCall(`/community/${id}`, {
    method: 'DELETE',
  }),
};

// Chat API
export const chatApi = {
  getHistory: (userId1: string, userId2: string) => apiCall(`/chat/history/${userId1}/${userId2}`),
  getAiHistory: (userId: string) => apiCall(`/chat/ai/history/${userId}`),
  sendMessage: (message: any) => apiCall('/chat/send', {
    method: 'POST',
    body: JSON.stringify(message),
  }),
  queryAi: (userId: string, query: string) => apiCall(`/chat/ai/query/${userId}`, {
    method: 'POST',
    body: query,
  }),
  getAdminKnowledge: () => apiCall('/chat/admin/knowledge'),
  addAdminKnowledge: (knowledge: any) => apiCall('/chat/admin/knowledge', {
    method: 'POST',
    body: JSON.stringify(knowledge),
  }),
};

// Health Passport API
export const healthApi = {
  getByPetId: (petId: number) => apiCall(`/health/pet/${petId}`),
  update: (id: number, passport: any) => apiCall(`/health/${id}`, {
    method: 'PUT',
    body: JSON.stringify(passport),
  }),
};

export default {
  pet: petApi,
  user: userApi,
  health: healthApi,
  vaccination: vaccinationApi,
  medicalRecord: medicalRecordApi,
  allergy: allergyApi,
  symptomScan: symptomScanApi,
  vet: vetApi,
  community: communityApi,
  chat: chatApi,
};
