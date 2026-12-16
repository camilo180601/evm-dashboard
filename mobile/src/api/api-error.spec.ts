import { ApiError, generalMessages, networkError, NETWORK_ERROR_MESSAGE } from './api-error';

const NAME_EMPTY = 'El nombre no puede estar vacío';
const UNKNOWN_FIELD = 'El campo color no está permitido';

describe('generalMessages', () => {
  it('leaves out the messages that a field of the form shows', () => {
    const error = new ApiError(400, [NAME_EMPTY, UNKNOWN_FIELD], {
      name: [NAME_EMPTY],
      color: [UNKNOWN_FIELD],
    });

    expect(generalMessages(error, ['name', 'statusDate'])).toEqual([UNKNOWN_FIELD]);
  });

  it('keeps every message of an error that is not about fields', () => {
    expect(generalMessages(networkError(), ['name'])).toEqual([NETWORK_ERROR_MESSAGE]);
  });
});
