import { useCallback, useState } from 'react';
import type { ApiError } from '../api/api-error';
import { useAction } from './use-action';

export interface DialogAction<TTarget, TArgs extends unknown[]> {
  /** null while closed; otherwise what the dialog acts on, which may itself be null (create). */
  dialog: { target: TTarget } | null;
  open: (target: TTarget) => void;
  close: () => void;
  /** Runs the action on the target and closes the dialog only if it succeeded. */
  submit: (...args: TArgs) => void;
  pending: boolean;
  error: ApiError | null;
}

/** A dialog that writes to the API, such as a form or a delete confirmation. */
export function useDialogAction<TTarget, TArgs extends unknown[]>(
  action: (target: TTarget, ...args: TArgs) => Promise<unknown>,
): DialogAction<TTarget, TArgs> {
  const [dialog, setDialog] = useState<{ target: TTarget } | null>(null);
  const { run, pending, error, reset } = useAction(action);

  const open = useCallback(
    (target: TTarget) => {
      reset();
      setDialog({ target });
    },
    [reset],
  );
  const close = useCallback(() => setDialog(null), []);
  const submit = (...args: TArgs) => {
    if (dialog === null) {
      return;
    }
    void run(dialog.target, ...args).then((succeeded) => {
      if (succeeded) {
        setDialog(null);
      }
    });
  };

  return { dialog, open, close, submit, pending, error };
}
