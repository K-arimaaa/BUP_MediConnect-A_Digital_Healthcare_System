import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import * as AppContextModule from '../context/AppContext';

vi.mock('../context/AppContext', () => ({
  useApp: vi.fn(),
}));

describe('ProtectedRoute Component', () => {
  it('redirects to /login when user is not authenticated', () => {
    vi.mocked(AppContextModule.useApp).mockReturnValue({ session: null });

    render(
      <MemoryRouter initialEntries={['/portal']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route
            path="/portal"
            element={
              <ProtectedRoute>
                <div>Secret Portal</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Secret Portal')).not.toBeInTheDocument();
  });

  it('redirects patient to /dashboard when accessing restricted doctor route', () => {
    vi.mocked(AppContextModule.useApp).mockReturnValue({
      session: { id: 'U001', role: 'patient' },
    });

    render(
      <MemoryRouter initialEntries={['/doctor']}>
        <Routes>
          <Route path="/dashboard" element={<div>Patient Dashboard</div>} />
          <Route
            path="/doctor"
            element={
              <ProtectedRoute roles={['doctor']}>
                <div>Doctor Panel</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Patient Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Doctor Panel')).not.toBeInTheDocument();
  });

  it('renders children when user role matches authorized roles', () => {
    vi.mocked(AppContextModule.useApp).mockReturnValue({
      session: { id: 'D001', role: 'doctor' },
    });

    render(
      <MemoryRouter initialEntries={['/doctor']}>
        <Routes>
          <Route
            path="/doctor"
            element={
              <ProtectedRoute roles={['doctor']}>
                <div>Doctor Panel Content</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Doctor Panel Content')).toBeInTheDocument();
  });
});
