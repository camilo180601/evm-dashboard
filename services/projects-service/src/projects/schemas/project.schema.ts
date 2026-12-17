import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';
import { Activity, ActivitySchema } from './activity.schema';

@Schema({ collection: 'projects', timestamps: true })
export class Project {
  @Prop({ required: true })
  name!: string;

  @Prop({ type: String, default: null })
  description!: string | null;

  /** Status (cut-off) date as YYYY-MM-DD: informative, used by no calculation (D-004). */
  @Prop({ required: true })
  statusDate!: string;

  @Prop({ type: [ActivitySchema], default: [] })
  activities!: Activity[];

  createdAt!: Date;

  updatedAt!: Date;
}

export type ProjectDocument = HydratedDocument<Project>;

export const ProjectSchema = SchemaFactory.createForClass(Project);
