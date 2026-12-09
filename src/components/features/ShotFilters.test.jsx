import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import ShotFilters from './ShotFilters.jsx';

const FAMILIES = [
  { id: 6, name: 'Inquadratura' },
  { id: 8, name: 'Movimento' },
];

function LocationProbe() {
  const location = useLocation();
  return <output aria-label="query">{location.search}</output>;
}

function renderAt(url) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <ShotFilters families={FAMILIES} />
      <LocationProbe />
    </MemoryRouter>,
  );
}

describe('ShotFilters', () => {
  test('reads the current filters from the URL', () => {
    renderAt('/shots?family=8&equipment=DRONE');
    expect(screen.getByLabelText('Famiglia')).toHaveValue('8');
    expect(screen.getByLabelText('Attrezzatura')).toHaveValue('DRONE');
  });

  test('writes a new filter in the URL and goes back to page 1', async () => {
    const user = userEvent.setup();
    renderAt('/shots?family=6&page=2');
    await user.selectOptions(screen.getByLabelText('Attrezzatura'), 'NONE');
    expect(screen.getByLabelText('query')).toHaveTextContent('?family=6&equipment=NONE');
  });

  test('"Tutte" removes the family filter', async () => {
    const user = userEvent.setup();
    renderAt('/shots?family=6');
    await user.selectOptions(screen.getByLabelText('Famiglia'), '');
    expect(screen.getByLabelText('query')).toBeEmptyDOMElement();
  });

  test('"Solo telefono" turns the phone-only filter on and back to page 1', async () => {
    const user = userEvent.setup();
    renderAt('/shots?family=6&page=2');
    const toggle = screen.getByRole('button', { name: 'Solo telefono' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggle);

    expect(screen.getByLabelText('query')).toHaveTextContent('?family=6&equipment=NONE');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Attrezzatura')).toHaveValue('NONE');
  });

  test('"Solo telefono" pressed again removes the filter', async () => {
    const user = userEvent.setup();
    renderAt('/shots?equipment=NONE');

    await user.click(screen.getByRole('button', { name: 'Solo telefono' }));

    expect(screen.getByLabelText('query')).toBeEmptyDOMElement();
  });

  test('"Solo telefono" is not pressed when another equipment is chosen', () => {
    renderAt('/shots?equipment=TRIPOD');
    expect(screen.getByRole('button', { name: 'Solo telefono' })).toHaveAttribute('aria-pressed', 'false');
  });
});
