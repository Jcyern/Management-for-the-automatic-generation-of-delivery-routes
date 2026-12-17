/**
 * Unit tests for the `VehiculoForm` component.
 *
 * Covers capacity validation, fleet selection and the payload sent on
 * create/edit.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VehiculoForm } from './VehiculoForm';
import type { Vehiculo } from '../types/vehiculo';

vi.mock('../../flotas/hooks/useFlotas', () => ({
  useFlotas: () => ({
    flotas: [
      { id: 1, nombre: 'Flota Norte', vehiculos: [], repartidores: [] },
      { id: 2, nombre: 'Flota Sur', vehiculos: [], repartidores: [] },
    ],
    isLoading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));

describe('VehiculoForm', () => {
  it('should submit a valid capacity and fleet', async () => {
    const onSubmit = vi.fn();
    render(<VehiculoForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/cantidad de pedidos/i), '500');
    await userEvent.selectOptions(screen.getByLabelText(/flota/i), '1');
    await userEvent.click(
      screen.getByRole('button', { name: /crear vehículo/i }),
    );

    expect(onSubmit).toHaveBeenCalledWith({ capacidad: 500, idFlota: 1 });
  });

  it('should reject a capacity that is not a positive integer', async () => {
    const onSubmit = vi.fn();
    render(<VehiculoForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/cantidad de pedidos/i), '0');
    await userEvent.selectOptions(screen.getByLabelText(/flota/i), '1');
    await userEvent.click(
      screen.getByRole('button', { name: /crear vehículo/i }),
    );

    expect(
      await screen.findByText(
        /la capacidad debe ser un número entero mayor a 0/i,
      ),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should require selecting a fleet', async () => {
    const onSubmit = vi.fn();
    render(<VehiculoForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/cantidad de pedidos/i), '500');
    await userEvent.click(
      screen.getByRole('button', { name: /crear vehículo/i }),
    );

    expect(
      await screen.findByText(/selecciona una flota\./i),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should preload the values and submit when editing', async () => {
    const onSubmit = vi.fn();
    const initial: Vehiculo = {
      id: 10,
      capacidad: 300,
      flota: { id: 2, nombre: 'Flota Sur' },
    };

    render(
      <VehiculoForm
        initial={initial}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByLabelText(/cantidad de pedidos/i)).toHaveValue(300);
    expect(screen.getByLabelText(/flota/i)).toHaveValue('2');

    await userEvent.click(
      screen.getByRole('button', { name: /guardar cambios/i }),
    );

    expect(onSubmit).toHaveBeenCalledWith({ capacidad: 300, idFlota: 2 });
  });
});
