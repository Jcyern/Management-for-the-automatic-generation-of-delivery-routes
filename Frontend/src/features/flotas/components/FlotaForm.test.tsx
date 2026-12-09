/**
 * Unit tests for the `FlotaForm` component.
 *
 * Covers the required-name validation and the payload sent on submit.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlotaForm } from './FlotaForm';
import type { Flota } from '../types/flota';

describe('FlotaForm', () => {
  it('should show an error when the name is empty', async () => {
    const onSubmit = vi.fn();
    render(<FlotaForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.click(
      screen.getByRole('button', { name: /crear flota/i }),
    );

    expect(
      await screen.findByText(/el nombre es obligatorio/i),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should submit the trimmed name when creating', async () => {
    const onSubmit = vi.fn();
    render(<FlotaForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.type(
      screen.getByLabelText(/nombre/i),
      '  Flota Norte  ',
    );
    await userEvent.click(
      screen.getByRole('button', { name: /crear flota/i }),
    );

    expect(onSubmit).toHaveBeenCalledWith({ nombre: 'Flota Norte' });
  });

  it('should preload the name and submit when editing', async () => {
    const onSubmit = vi.fn();
    const initial: Flota = {
      id: 1,
      nombre: 'Flota Sur',
      vehiculos: [],
      repartidores: [],
    };

    render(
      <FlotaForm
        initial={initial}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByLabelText(/nombre/i)).toHaveValue('Flota Sur');

    await userEvent.click(
      screen.getByRole('button', { name: /guardar cambios/i }),
    );

    expect(onSubmit).toHaveBeenCalledWith({ nombre: 'Flota Sur' });
  });
});
