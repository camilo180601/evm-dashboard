import {
  type ArgumentMetadata,
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';
import { isObjectIdOrHexString } from 'mongoose';
import { validationMessages } from './validation-messages';

const DEFAULT_PARAMETER_NAME = 'id';

/** Rejects ids that are not 24-character hexadecimal ObjectIds with 400 instead of 404 (D-020). */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string, metadata: ArgumentMetadata): string {
    if (!isObjectIdOrHexString(value)) {
      const parameterName = metadata.data ?? DEFAULT_PARAMETER_NAME;
      throw new BadRequestException(validationMessages.malformedId(parameterName));
    }
    return value;
  }
}
