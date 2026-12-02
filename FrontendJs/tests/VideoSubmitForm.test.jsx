import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { VideoSubmitForm } from '../src/components/VideoSubmitForm.jsx';

describe('VideoSubmitForm', () => {
  it('submits valid YouTube URL and selected options', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<VideoSubmitForm onSubmit={onSubmit} submitting={false} />);

    fireEvent.change(screen.getByLabelText(/YouTube URL/i), {
      target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }
    });
    fireEvent.change(screen.getByLabelText(/Clip Duration/i), { target: { value: '60' } });
    fireEvent.change(screen.getByLabelText(/Output Quality/i), { target: { value: '1080p' } });

    fireEvent.click(screen.getByRole('button', { name: /Generate Reels/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        targetClipDurationSec: 60,
        targetQuality: '1080p',
        requestedClipCount: 3,
        subtitlePreset: 'default'
      });
    });
  });

  it('displays API error message when submission fails', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('Monthly clip quota exceeded'));
    render(<VideoSubmitForm onSubmit={onSubmit} submitting={false} />);

    fireEvent.change(screen.getByLabelText(/YouTube URL/i), {
      target: { value: 'https://youtu.be/dQw4w9WgXcQ' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate Reels/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Monthly clip quota exceeded');
  });
});
