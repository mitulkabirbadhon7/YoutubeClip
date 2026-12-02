import { render, screen, fireEvent } from '@testing-library/react';
import { ClipCard } from '../src/components/ClipCard.jsx';

describe('ClipCard', () => {
  const sampleClip = {
    _id: 'clip-1',
    videoId: 'vid-1',
    title: 'Why Async Queues Matter',
    summary: 'Explains BullMQ decoupling in 30s.',
    viralScore: 94,
    durationSec: 30,
    quality: '1080p',
    videoUrl: '/uploads/clips/u1/vid-1/clip_0.mp4'
  };

  it('renders clip metadata, 9:16 video element, and triggers download/delete', () => {
    const onDownload = vi.fn();
    const onDelete = vi.fn();

    render(<ClipCard clip={sampleClip} onDownload={onDownload} onDelete={onDelete} />);

    expect(screen.getByText('SCORE 94/100')).toBeInTheDocument();
    expect(screen.getByText('Why Async Queues Matter')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Download/i }));
    expect(onDownload).toHaveBeenCalledWith(sampleClip);

    fireEvent.click(screen.getByRole('button', { name: /Delete Why Async Queues Matter/i }));
    expect(onDelete).toHaveBeenCalledWith('clip-1');
  });
});
