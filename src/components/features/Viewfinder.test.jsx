import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import Viewfinder from './Viewfinder.jsx';

const PHOTO = { frame: '/frames/primo-piano.jpg', name: 'Primo piano', credit: 'Matheus Bertelli · StockSnap · CC0' };

describe('Viewfinder', () => {
  test('shows the photo of the shot and credits it', () => {
    render(<Viewfinder {...PHOTO} />);
    expect(screen.getByRole('img', { name: 'Fotogramma: Primo piano' })).toHaveAttribute('src', 'http://localhost:3000/frames/primo-piano.jpg');
    expect(screen.getByText('Foto: Matheus Bertelli · StockSnap · CC0')).toBeInTheDocument();
  });

  test('starts in 16:9 and switches the mask with the aspect buttons', async () => {
    const { container } = render(<Viewfinder {...PHOTO} />);
    const wide = screen.getByRole('button', { name: '2.39:1' });
    expect(screen.getByRole('button', { name: '16:9' })).toHaveAttribute('aria-pressed', 'true');
    expect(wide).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(wide);

    expect(wide).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '16:9' })).toHaveAttribute('aria-pressed', 'false');
    expect(container.querySelector('.viewfinder')).toHaveAttribute('data-aspect', '2.39');
  });

  test('without a photo it shows the placeholder and no credit', () => {
    render(<Viewfinder frame={null} name="Nuova" credit={null} />);
    expect(screen.getByRole('img', { name: 'Fotogramma non ancora disponibile' })).toBeInTheDocument();
    expect(screen.queryByText(/^Foto:/)).not.toBeInTheDocument();
  });
});
