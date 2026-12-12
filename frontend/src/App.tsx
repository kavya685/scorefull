import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ModulePlaceholderPage } from './pages/ModulePlaceholderPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterUniversityPage } from './pages/RegisterUniversityPage';
import { SignupPage } from './pages/SignupPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/register-university" element={<RegisterUniversityPage />} />

              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/papers"
                element={
                  <ProtectedRoute>
                    <ModulePlaceholderPage
                      moduleCode="FE-2"
                      title="Question Papers & Exam Prep Spotlight"
                      description="Browse, filter, preview PDFs inline, and download question papers + solutions here in FE-2."
                    />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/bookmarks"
                element={
                  <ProtectedRoute>
                    <ModulePlaceholderPage
                      moduleCode="FE-3"
                      title="Saved Bookmarks"
                      description="Your bookmarked revision papers and must-do lists will live here in FE-3."
                    />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/polls"
                element={
                  <ProtectedRoute>
                    <ModulePlaceholderPage
                      moduleCode="FE-3"
                      title="Campus & Subject Polls"
                      description="Create and vote in university, subject, and paper polls here in FE-3."
                    />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/teacher"
                element={
                  <ProtectedRoute allowedRoles={['TEACHER', 'UNIVERSITY_ADMIN', 'ADMIN']}>
                    <ModulePlaceholderPage
                      moduleCode="FE-4"
                      title="Teacher Catalog & Upload Hub"
                      description="Create courses, subjects, upload PDFs/solutions, and pin teacher spotlights here in FE-4."
                    />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/university-admin"
                element={
                  <ProtectedRoute allowedRoles={['UNIVERSITY_ADMIN']}>
                    <ModulePlaceholderPage
                      moduleCode="FE-4"
                      title="University Admin Console"
                      description="Approve/revoke teachers and moderate paper issue reports for your university here in FE-4."
                    />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <ModulePlaceholderPage
                      moduleCode="FE-4"
                      title="Platform Admin Console"
                      description="Approve/reject registering universities, teachers, and resolve reported issues here in FE-4."
                    />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
