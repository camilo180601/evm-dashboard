import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { Types } from 'mongoose';

/** Activity embedded in its project document (D-003). Percentages go from 0 to 100 (D-005). */
@Schema()
export class Activity {
  _id!: Types.ObjectId;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true })
  budgetAtCompletion!: number;

  @Prop({ required: true })
  plannedPercent!: number;

  @Prop({ required: true })
  actualPercent!: number;

  @Prop({ required: true })
  actualCost!: number;
}

export const ActivitySchema = SchemaFactory.createForClass(Activity);
