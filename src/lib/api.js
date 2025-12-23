export function getCourseChapters(courseId, token) {
  // prefer gateway-friendly path; gateway rewrites /api/courses/{id}/chapters -> /api/course-service/course/{id}/chapters
  return request(`/api/courses/${courseId}/chapters`, { method: 'GET', token });
}
// Admin quiz management
export function getAdminQuizzes(token) {
  // Gateway rewrites /api/quizzes/** -> /api/quiz-service/**
  return request('/api/quizzes/quiz/all', { method: 'GET', token });
}

// Thêm câu hỏi cho quiz
export function addQuizQuestion(quizId, question, options, token) {
  // options: [{ optionText, isCorrect }]
  return request(`/api/quizzes/quiz/${quizId}/question`, {
    method: 'POST',
    body: JSON.stringify({ question, options }),
    token
  });
}

export function updateQuiz(id, data, token) {
  return request(`/api/quizzes/quiz/${id}`, { method: 'PUT', body: JSON.stringify(data), token });
}

export function deleteQuiz(id, token) {
  return request(`/api/quizzes/quiz/${id}`, { method: 'DELETE', token });
}
// Admin user management
export function getAllUsers(token) {
  return request('/api/user-service/user/all', {
    method: 'GET',
    token
  });
}

export function createUser(data, token) {
  return request('/api/user-service/user', { method: 'POST', body: JSON.stringify(data), token });
}

export function updateUser(id, data, token) {
  return request(`/api/user-service/user/${id}`, { method: 'PUT', body: JSON.stringify(data), token });
}

export function deleteUser(id, token) {
  return request(`/api/user-service/user/${id}`, { method: 'DELETE', token });
}

export function updateUserRole(id, role, token) {
  return request(`/api/user-service/user/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }), token });
}
const API_BASE = process.env.REACT_APP_API_URL || 'http://47.129.188.53';

async function request(path, options = {}) {
  let headers = {};
  const isForm = options.body instanceof FormData;
  if (!isForm) headers['Content-Type'] = 'application/json';
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  // Add userId and role from localStorage (can be overridden by custom headers)
  const userId = localStorage.getItem('userId');
  const role = localStorage.getItem('role');
  if (userId) headers['X-User-Id'] = userId;
  if (role) headers['X-User-Role'] = role;
  
  // Merge custom headers (these take precedence over defaults)
  if (options.headers) {
    headers = { ...headers, ...options.headers };
  }
  
  const fetchOptions = { ...options, headers };
  // For FormData, remove Content-Type to let browser set it with boundary
  if (isForm) {
    delete fetchOptions.headers['Content-Type'];
  }
  const res = await fetch(`${API_BASE}${path}`, fetchOptions);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return res.json();
  return res.text();
}

export function login(email, password) {
  return request('/api/user-service/user/login', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export function register(user) {
  return request('/api/user-service/user/register', { method: 'POST', body: JSON.stringify(user) });
}

export function getCourses(token) {
  return request('/api/courses', { method: 'GET', token });
}

export function getCourse(id, token) {
  return request(`/api/courses/${id}`, { method: 'GET', token });
}

export function getProfile(token) {
  // Call user-service directly; gateway will inject X-User-Id from token
  return request('/api/user-service/user', { method: 'GET', token });
}

export function updateProfile(profileData, token) {
  // PUT /api/user-service/user/profile
  return request('/api/user-service/user/profile', { 
    method: 'PUT', 
    body: JSON.stringify(profileData), 
    token 
  });
}

export function uploadAvatar(file, token) {
  const formData = new FormData();
  formData.append('file', file);
  
  return fetch(`${API_BASE}/api/user-service/user/upload-avatar`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  }).then(async res => {
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `HTTP error! status: ${res.status}`);
    }
    const text = await res.text();
    if (!text) {
      throw new Error('Empty response from server');
    }
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(`Invalid JSON response: ${text}`);
    }
  });
}

// Admin course management (use direct course-service paths to avoid gateway rewrite collision)
// Admin dashboard summary stats
export async function getAdminStats(token) {
  try {
    const [userCount, courseCount, enrollmentCount, totalRevenue] = await Promise.all([
      request('/api/user-service/user/count', { method: 'GET', token }),
      request('/api/course-service/course/count', { method: 'GET', token }),
      request('/api/course-service/course/enrollment-count', { method: 'GET', token }),
      request('/api/payment-service/revenue/total', { method: 'GET', token })
    ]);
    
    return {
      totalUsers: userCount,
      totalCourses: courseCount,
      totalEnrollments: enrollmentCount,
      totalRevenue: totalRevenue
    };
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return {
      totalUsers: 0,
      totalCourses: 0,
      totalEnrollments: 0,
      totalRevenue: 0
    };
  }
}

export function getAdminCourses(token) {
  // gateway-friendly list of courses
  return request('/api/courses', { method: 'GET', token });
}

export function createCourse(course, token) {
  // Nếu đầu vào là FormData thì gửi trực tiếp, nếu là object thì tạo FormData
  let body;
  if (course instanceof FormData) {
    body = course;
  } else {
    body = new FormData();
    Object.keys(course || {}).forEach(k => {
      if (course[k] !== undefined && course[k] !== null) body.append(k, course[k]);
    });
  }
  return request('/api/course-service/course', { method: 'POST', body, token });
}

export function updateCourse(id, course, token) {
  const form = new FormData();
  Object.keys(course || {}).forEach(k => {
    if (course[k] !== undefined && course[k] !== null) form.append(k, course[k]);
  });
  return request(`/api/course-service/course/${id}`, {
    method: 'PUT',
    body: form,
    token,
  });
}

export function deleteCourse(id, token) {
  return request(`/api/course-service/course/${id}`, { method: 'DELETE', token });
}

export function getPayments(token) {
  return request('/api/payments/orders', { method: 'GET', token });
}

// Modules & lessons (course-service)
export function createModule(courseId, moduleDto, token) {
  // moduleDto: { title, order_index }
  return request(`/api/course-service/course/${courseId}/module`, { method: 'POST', body: JSON.stringify(moduleDto), token });
}

export function getCourseModules(courseId, token) {
  return request(`/api/course-service/course/${courseId}/module`, { method: 'GET', token });
}

export function createLesson(courseId, moduleId, lesson, token) {
  // lesson is FormData or { title, content(File), orderIndex }
  let body;
  if (lesson instanceof FormData) body = lesson;
  else {
    body = new FormData();
    Object.keys(lesson || {}).forEach(k => {
      if (lesson[k] !== undefined && lesson[k] !== null) body.append(k, lesson[k]);
    });
  }
  return request(`/api/course-service/course/${courseId}/module/${moduleId}/lesson`, { method: 'POST', body, token });
}

export function getCourseLessons(courseId, moduleId, token) {
  return request(`/api/course-service/course/${courseId}/module/${moduleId}/lesson`, { method: 'GET', token });
}

// Enrollment helpers
export function enrollCourse(userId, courseId, token) {
  // POST /api/course-service/course/enrolled?userId=&courseId=
  return request(`/api/course-service/course/enrolled?userId=${userId}&courseId=${courseId}`, { method: 'POST', token });
}

export function getEnrolledUsers(courseId, token) {
  // instructor-only endpoint: GET /api/course-service/course/{courseId}/enrolled
  return request(`/api/course-service/course/${courseId}/enrolled`, { method: 'GET', token });
}

export function getMyEnrolledCourses(token) {
  // GET /api/course-service/course/enrolled (uses X-User-Id header)
  return request('/api/course-service/course/enrolled', { method: 'GET', token });
}

export function submitQuiz(quizId, answers, token) {
  // Quiz service expects POST /api/quiz-service/quiz/{quizId}/score
  return request(`/api/quizzes/quiz/${quizId}/score`, { method: 'POST', body: JSON.stringify(answers), token });
}

export function getQuizQuestions(quizId, token) {
  return request(`/api/quizzes/quiz/${quizId}/question`, { method: 'GET', token });
}

export function getQuizzesByCourse(courseId, token) {
  // GET /api/quiz-service/quiz/course/{courseId}
  return request(`/api/quizzes/quiz/course/${courseId}`, { method: 'GET', token });
}

export function createQuiz(courseId, quizDto, token) {
  // POST /api/quiz-service/quiz/course/{courseId}
  return request(`/api/quizzes/quiz/course/${courseId}`, { method: 'POST', body: JSON.stringify(quizDto), token });
}

export function createQuizQuestion(quizId, questionDto, token) {
  // POST /api/quiz-service/quiz/{quizId}/question
  return request(`/api/quizzes/quiz/${quizId}/question`, { method: 'POST', body: JSON.stringify(questionDto), token });
}

export function checkout(courseId, token) {
  // Payment service expects POST /api/payment-service/payment/course/{courseId}
  // Gateway rewrites /api/payments/... -> /api/payment-service/...
  return request(`/api/payments/payment/course/${courseId}`, { method: 'POST', token });
}

export function checkPayment(orderId, token) {
  // Calls PUT /api/payment-service/payment/check/{orderId}
  return request(`/api/payments/payment/check/${orderId}`, { method: 'PUT', token });
}

export function simulatePayment(orderId, token) {
  // Calls POST /api/payment-service/payment/simulate/{orderId} (dev helper)
  return request(`/api/payments/payment/simulate/${orderId}`, { method: 'POST', token });
}

// Module CRUD
export function updateModule(courseId, moduleId, moduleDto, token) {
  return request(`/api/course-service/course/${courseId}/module/${moduleId}`, { method: 'PUT', body: JSON.stringify(moduleDto), token });
}

export function deleteModule(courseId, moduleId, token) {
  return request(`/api/course-service/course/${courseId}/module/${moduleId}`, { method: 'DELETE', token });
}

// Lesson CRUD
export function updateLesson(courseId, moduleId, lessonId, lesson, token) {
  let body;
  if (lesson instanceof FormData) body = lesson;
  else {
    body = new FormData();
    Object.keys(lesson || {}).forEach(k => {
      if (lesson[k] !== undefined && lesson[k] !== null) body.append(k, lesson[k]);
    });
  }
  return request(`/api/course-service/course/${courseId}/module/${moduleId}/lesson/${lessonId}`, { method: 'PUT', body, token });
}

export function deleteLesson(courseId, moduleId, lessonId, token) {
  return request(`/api/course-service/course/${courseId}/module/${moduleId}/lesson/${lessonId}`, { method: 'DELETE', token });
}

// Quiz CRUD
export function getQuiz(quizId, token) {
  return request(`/api/quizzes/quiz/${quizId}`, { method: 'GET', token });
}

export function updateQuizDetails(quizId, quizDto, token) {
  return request(`/api/quizzes/quiz/${quizId}`, { method: 'PUT', body: JSON.stringify(quizDto), token });
}

export function deleteQuizById(quizId, token) {
  return request(`/api/quizzes/quiz/${quizId}`, { method: 'DELETE', token });
}

// Question CRUD
export function updateQuestion(quizId, questionId, questionDto, token) {
  return request(`/api/quizzes/quiz/${quizId}/question/${questionId}`, { method: 'PUT', body: JSON.stringify(questionDto), token });
}

export function deleteQuestion(quizId, questionId, token) {
  return request(`/api/quizzes/quiz/${quizId}/question/${questionId}`, { method: 'DELETE', token });
}
