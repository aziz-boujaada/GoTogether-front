import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AuthProvider } from '../AuthContext';
import { AuthService } from '../authService';
import { LoginPage } from '../../../pages/LoginPage';
import { RegisterPage } from '../../../pages/RegisterPage';

function renderWithProviders(ui: React.ReactElement, initialEntry = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AuthProvider>{ui}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Formulaires de connexion et inscription', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('valide les champs requis du formulaire de connexion et appelle AuthService.login', async () => {
    const loginSpy = vi.spyOn(AuthService, 'login').mockResolvedValue({
      accessToken: 'jwt-token',
      tokenType: 'Bearer',
      user: { id: 2, name: 'Sara Alami', role: 'PASSENGER' },
    });
    vi.spyOn(AuthService, 'me').mockResolvedValue({
      id: 2,
      name: 'Sara Alami',
      email: 'sara@gotogether.ma',
      phone: '0623456789',
      role: 'PASSENGER',
      active: true,
    });

    renderWithProviders(<LoginPage />, '/login');

    fireEvent.click(screen.getByRole('button', { name: /se connecter/i }));
    expect(await screen.findByText(/adresse email invalide/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/adresse email/i), {
      target: { value: 'sara@gotogether.ma' },
    });
    fireEvent.change(screen.getByLabelText(/^mot de passe$/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /se connecter/i }));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: 'sara@gotogether.ma',
        password: 'Password123!',
      });
    });
  });

  it('affiche dynamiquement le numero de permis lorsque Conducteur est selectionne', async () => {
    const registerSpy = vi.spyOn(AuthService, 'register').mockResolvedValue({
      id: 1,
      name: 'Ahmed Alami',
      email: 'ahmed@example.com',
      phone: '0612345678',
      role: 'DRIVER',
      active: true,
      permisNumber: 'AB123456',
    });
    vi.spyOn(AuthService, 'login').mockResolvedValue({
      accessToken: 'jwt',
      tokenType: 'Bearer',
      user: { id: 1, name: 'Ahmed Alami', role: 'DRIVER' },
    });
    vi.spyOn(AuthService, 'me').mockResolvedValue({
      id: 1,
      name: 'Ahmed Alami',
      email: 'ahmed@example.com',
      phone: '0612345678',
      role: 'DRIVER',
      active: true,
      permisNumber: 'AB123456',
    });

    renderWithProviders(<RegisterPage />, '/register');

    expect(screen.queryByLabelText(/numéro de permis/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /conducteur/i }));
    expect(screen.getByLabelText(/numéro de permis/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/nom complet/i), {
      target: { value: 'Ahmed Alami' },
    });
    fireEvent.change(screen.getByLabelText(/adresse email/i), {
      target: { value: 'ahmed@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/téléphone/i), {
      target: { value: '0612345678' },
    });
    fireEvent.change(screen.getByLabelText(/numéro de permis/i), {
      target: { value: 'AB123456' },
    });
    fireEvent.change(screen.getByLabelText(/^mot de passe$/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.change(screen.getByLabelText(/confirmer le mot de passe/i), {
      target: { value: 'Password123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /créer mon compte/i }));

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          role: 'DRIVER',
          permisNumber: 'AB123456',
        }),
      );
    });
  });
});
