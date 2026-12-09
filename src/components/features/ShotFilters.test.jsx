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
});
