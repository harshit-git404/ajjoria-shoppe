import type { SceneId } from '@/features/studio/data/types';

/**
 * Real jobs and reviews from the contractors we work with. The section stays off the site until something is added.
 *
 * Adding a job:
 *   1. Put its photos and videos in client/public/work/ (photos about 1600px wide, videos as short .mp4 files).
 *   2. Add an entry to `projects`. Always name the contractor: this is their work, done before Ajjoria.
 *   3. Get a written yes from the contractor, and from the homeowner if their home or name can be recognised.
 *
 * Reviews must be word for word, from a customer who paid for the job. Never tidy one up.
 */
interface Credit {
  service: SceneId;
  contractor: string;
  /** Area or city, never a full address. */
  area: string;
  year: number;
  /** Only `true` is allowed, so an entry without a written yes doesn't compile. */
  permission: true;
}

export type WorkMedia = { kind: 'photo'; file: string; alt: string } | { kind: 'video'; file: string; /** Still picture shown before it plays. */ poster: string; alt: string };

export interface WorkProject extends Credit {
  title: string;
  media: [WorkMedia, ...WorkMedia[]];
}

export interface WorkReview extends Credit {
  quote: string;
  customer: string;
  /** Link to the original, such as a Google review, when there is one. */
  source?: string;
}

/*
Example project:
  {
    title: 'L-shaped kitchen', service: 'modular-kitchen', contractor: 'Name of contractor', area: 'Rajpur Road, Dehradun', year: 2025, permission: true,
    media: [
      { kind: 'photo', file: 'kitchen-1.jpg', alt: 'Green kitchen cabinets with a stone counter' },
      { kind: 'video', file: 'kitchen-1.mp4', poster: 'kitchen-1-poster.jpg', alt: 'Walk through the finished kitchen' },
    ],
  },
Example review:
  { quote: 'Their exact words.', customer: 'R. Sharma', service: 'modular-kitchen', contractor: 'Name of contractor', area: 'Dehradun', year: 2025, permission: true },
*/
export const projects: WorkProject[] = [];

export const reviews: WorkReview[] = [];
