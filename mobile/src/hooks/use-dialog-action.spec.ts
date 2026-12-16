import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ApiError } from '../api/api-error';
import { useDialogAction } from './use-dialog-action';

const NOT_FOUND = new ApiError(404, ['Proyecto no encontrado']);

describe('useDialogAction', () => {
  it('runs the action on the target it was opened with and then closes', async () => {
    const action = jest.fn<Promise<void>, [string, string]>(() => Promise.resolve());
    const { result } = await renderHook(() => useDialogAction(action));

    await act(() => {
      result.current.open('project-1');
    });
    expect(result.current.dialog).toEqual({ target: 'project-1' });
    await act(() => {
      result.current.submit('Nuevo nombre');
    });

    await waitFor(() => expect(result.current.dialog).toBeNull());
    expect(action).toHaveBeenCalledWith('project-1', 'Nuevo nombre');
  });

  it('stays open with the error when the action fails, and forgets it when opened again', async () => {
    const action = jest.fn(() => Promise.reject(NOT_FOUND));
    const { result } = await renderHook(() => useDialogAction(action));

    await act(() => {
      result.current.open(null);
    });
    await act(() => {
      result.current.submit();
    });

    await waitFor(() => expect(result.current.error).toBe(NOT_FOUND));
    expect(result.current.dialog).toEqual({ target: null });
    await act(() => {
      result.current.close();
    });
    await act(() => {
      result.current.open(null);
    });
    expect(result.current.error).toBeNull();
  });

  it('does nothing when submitted while closed', async () => {
    const action = jest.fn(() => Promise.resolve());
    const { result } = await renderHook(() => useDialogAction(action));

    await act(() => {
      result.current.submit();
    });

    expect(action).not.toHaveBeenCalled();
  });
});
