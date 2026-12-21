import { fireEvent, render, screen } from '@testing-library/react';
import ProfileImportForm from './profile-import-form';

const props = {
  id: 'viewed-maps',
  icon: null,
  title: 'Import viewed maps',
  description: 'Import map IDs',
  label: 'Map IDs',
  example: '["abc12"]',
  help: [],
  token: 'test-token',
};

describe('ProfileImportForm', () => {
  it.each(['invalid', '[123]', '[" "]', '[]'])(
    'rejects invalid input %s',
    (value) => {
      const onImport = jest.fn();
      render(
        <ProfileImportForm
          {...props}
          onImport={onImport}
          onSuccess={jest.fn()}
        />
      );
      fireEvent.change(screen.getByRole('textbox'), { target: { value } });
      fireEvent.click(screen.getByRole('button', { name: props.title }));

      expect(screen.getByRole('alert')).toBeTruthy();
      expect(onImport).not.toHaveBeenCalled();
    }
  );

  it('preserves input and shows an error when the request fails', async () => {
    const onImport = jest.fn().mockRejectedValue(new Error('Request failed'));
    const onSuccess = jest.fn();
    render(
      <ProfileImportForm {...props} onImport={onImport} onSuccess={onSuccess} />
    );
    const input = screen.getByRole('textbox') as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: '["abc12"]' } });
    fireEvent.click(screen.getByRole('button', { name: props.title }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(input.value).toBe('["abc12"]');
    expect(onImport).toHaveBeenCalledWith(['abc12'], props.token);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('allows an empty list for liked songs', async () => {
    const onImport = jest.fn().mockResolvedValue(undefined);
    const onSuccess = jest.fn();
    render(
      <ProfileImportForm
        {...props}
        allowEmpty
        onImport={onImport}
        onSuccess={onSuccess}
      />
    );
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '[]' } });
    fireEvent.click(screen.getByRole('button', { name: props.title }));

    await screen.findByRole('button', { name: props.title });
    expect(onImport).toHaveBeenCalledWith([], props.token);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});
