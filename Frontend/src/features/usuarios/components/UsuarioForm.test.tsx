/**
 * Unit tests for the `UsuarioForm` component.
 *
 * Covers required-field validation and the role-specific payloads sent
 * to the parent component.
 */

import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UsuarioForm } from './UsuarioForm';

vi.mock('../../flotas/hooks/useFlotas', () => ({
  useFlotas: () => ({
    flotas: [
      { id: 1, nombre: 'Flota Norte', vehiculos: [], repartidores: [] },
    ],
    isLoading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));

vi.mock('../../centros/hooks/useCentros', () => ({
  useCentros: () => ({
    centros: [
      {
        id: 10,
        nombre: 'Centro Norte',
        programaLogistico: 'A',
        direccion: null,
        latitud: null,
        longitud: null,
        zonas: [],
      },
      {
        id: 11,
        nombre: 'Centro Sur',
        programaLogistico: 'B',
        direccion: null,
        latitud: null,
        longitud: null,
        zonas: [],
      },
    ],
    isLoading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));

async function fillCommonFields() {
  await userEvent.type(screen.getByLabelText(/nombre/i), 'Ana Pérez');
  await userEvent.type(
    screen.getByLabelText(/correo/i),
    'ana@rutas.local',
  );
  await userEvent.type(
    screen.getByLabelText(/contraseña/i),
    'Secreta123',
  );
}

describe('UsuarioForm', () => {
  it('shows validation errors for empty required fields', async () => {
    const onSubmit = vi.fn();
    render(<UsuarioForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.click(
      screen.getByRole('button', { name: /crear usuario/i }),
    );

    expect(
      await screen.findByText(/el nombre es obligatorio/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/el correo es obligatorio/i)).toBeInTheDocument();
    expect(
      screen.getByText(/la contraseña es obligatoria/i),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects an invalid email and a short password', async () => {
    const onSubmit = vi.fn();
    render(<UsuarioForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/nombre/i), 'Ana');
    await userEvent.type(screen.getByLabelText(/correo/i), 'ana');
    await userEvent.type(screen.getByLabelText(/contraseña/i), 'corta');
    await userEvent.click(
      screen.getByRole('button', { name: /crear usuario/i }),
    );

    expect(
      await screen.findByText(/introduce un correo válido/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/al menos 8 caracteres/i),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a driver with age, fleet and assigned centers', async () => {
    const onSubmit = vi.fn();
    render(<UsuarioForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await fillCommonFields();
    await userEvent.selectOptions(screen.getByLabelText(/rol/i), 'repartidor');
    await userEvent.type(screen.getByLabelText(/edad/i), '30');
    await userEvent.selectOptions(screen.getByLabelText(/flota/i), '1');

    const centros = screen.getByRole('group', { name: /centros asignados/i });
    await userEvent.click(within(centros).getByLabelText('Centro Norte'));

    await userEvent.click(
      screen.getByRole('button', { name: /crear usuario/i }),
    );

    expect(onSubmit).toHaveBeenCalledWith({
      nombre: 'Ana Pérez',
      email: 'ana@rutas.local',
      password: 'Secreta123',
      rol: 'repartidor',
      edad: 30,
      idFlota: 1,
      centrosIds: [10],
    });
  });

  it('requires a fleet and a valid age for drivers', async () => {
    const onSubmit = vi.fn();
    render(<UsuarioForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await fillCommonFields();
    await userEvent.selectOptions(screen.getByLabelText(/rol/i), 'repartidor');
    await userEvent.type(screen.getByLabelText(/edad/i), '16');
    await userEvent.click(
      screen.getByRole('button', { name: /crear usuario/i }),
    );

    expect(
      await screen.findByText(/mayor o igual a 18/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Selecciona una flota.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a coordinator with centers for creating and validating', async () => {
    const onSubmit = vi.fn();
    render(<UsuarioForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await fillCommonFields();
    await userEvent.selectOptions(
      screen.getByLabelText(/rol/i),
      'supervisor',
    );

    const crear = screen.getByRole('group', {
      name: /centros para crear rutas/i,
    });
    const validar = screen.getByRole('group', {
      name: /centros para validar rutas/i,
    });

    await userEvent.click(within(crear).getByLabelText('Centro Norte'));
    await userEvent.click(within(validar).getByLabelText('Centro Norte'));
    await userEvent.click(within(validar).getByLabelText('Centro Sur'));

    await userEvent.click(
      screen.getByRole('button', { name: /crear usuario/i }),
    );

    expect(onSubmit).toHaveBeenCalledWith({
      nombre: 'Ana Pérez',
      email: 'ana@rutas.local',
      password: 'Secreta123',
      rol: 'supervisor',
      centrosCrearIds: [10],
      centrosValidarIds: [10, 11],
    });
  });
});
