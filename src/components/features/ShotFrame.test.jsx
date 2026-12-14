import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import ShotFrame from './ShotFrame.jsx';

describe('ShotFrame', () => {
  test('shows the pixel-art frame from the API', () => {
    render(<ShotFrame frame="/frames/primo-piano.png" name="Primo piano" />);
    const img = screen.getByRole('img', { name: 'Fotogramma: Primo piano' });
    expect(img).toHaveAttribute('src', 'http://localhost:3000/frames/primo-piano.png');
    expect(img).toHaveClass('frame-pixel');
  });

  test('shows a placeholder when the frame is empty', () => {
    render(<ShotFrame frame={null} name="Nuova inquadratura" />);
    expect(screen.getByRole('img', { name: 'Fotogramma non ancora disponibile' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Fotogramma:/ })).not.toBeInTheDocument();
  });

  test('falls back to the placeholder when the image cannot be loaded', () => {
    render(<ShotFrame frame="/frames/missing.png" name="Primo piano" />);
    fireEvent.error(screen.getByRole('img', { name: 'Fotogramma: Primo piano' }));
    expect(screen.getByRole('img', { name: 'Fotogramma non ancora disponibile' })).toBeInTheDocument();
  });

  test('inside a card the frame is decorative, the card title already names it', () => {
    const { container } = render(<ShotFrame frame="/frames/primo-piano.png" name="Primo piano" isDecorative />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });
});

describe('ShotFrame rendering style', () => {
  test('pixel-art frames are pixelated, uploaded photos are not', () => {
    const { rerender } = render(<ShotFrame frame="/frames/primo-piano.png" name="Primo piano" />);
    expect(screen.getByRole('img')).toHaveClass('frame-pixel');
    rerender(<ShotFrame frame="/uploads/7-0123456789abcdef.jpg" name="Primo piano" />);
    expect(screen.getByRole('img')).not.toHaveClass('frame-pixel');
    expect(screen.getByRole('img')).toHaveClass('frame-photo');
  });
});

describe('ShotFrame sizes', () => {
  test('an atlas photo offers its 640 px copy to small slots', () => {
    render(<ShotFrame frame="/frames/primo-piano.jpg" name="Primo piano" />);
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('srcset', expect.stringContaining('/frames/640/primo-piano.jpg 640w'));
    expect(img).toHaveAttribute('sizes');
  });

  test('pixel-art and uploads have one size only, so no srcset', () => {
    const { rerender } = render(<ShotFrame frame="/frames/primo-piano.png" name="Primo piano" />);
    expect(screen.getByRole('img')).not.toHaveAttribute('srcset');
    rerender(<ShotFrame frame="/uploads/7-0123456789abcdef.jpg" name="Primo piano" />);
    expect(screen.getByRole('img')).not.toHaveAttribute('srcset');
  });
});
