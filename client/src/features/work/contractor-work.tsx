import { projects, reviews, type WorkMedia, type WorkProject, type WorkReview } from '@/content/work';
import type { SceneId } from '@/features/studio/data/types';

const file = (name: string) => `${import.meta.env.BASE_URL}work/${name}`;

/** Jobs and reviews by the people who do the work. Shows nothing until there is real material for it. */
export function ContractorWork({ service }: { service?: SceneId }) {
  const matches = (entry: { service: SceneId }) => !service || entry.service === service;
  const shownProjects = projects.filter(matches);
  const shownReviews = reviews.filter(matches);

  if (shownProjects.length === 0 && shownReviews.length === 0) {
    return null;
  }

  return (
    <section id={service ? undefined : 'work'} className="bg-[#f5f3f2] py-20 md:py-28">
      <div className="container-luxury">
        <div className="mb-12 max-w-2xl space-y-4">
          <h2 className="section-heading text-primary">Work by our contractors</h2>
          <p className="text-base leading-7 text-muted-foreground">Ajjoria is new. The people who build for us are not. These are jobs they did for their own customers, with their names on them.</p>
        </div>
        {shownProjects.length > 0 ? (
          <ul className="grid gap-x-6 gap-y-12 md:grid-cols-2">
            {shownProjects.map((project) => (
              <Project key={`${project.contractor}-${project.media[0].file}`} project={project} />
            ))}
          </ul>
        ) : null}
        {shownReviews.length > 0 ? (
          <ul className={`grid gap-10 md:grid-cols-2 lg:grid-cols-3 ${shownProjects.length > 0 ? 'mt-16' : ''}`}>
            {shownReviews.map((review) => (
              <Review key={`${review.customer}-${review.quote}`} review={review} />
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

function Project({ project }: { project: WorkProject }) {
  const several = project.media.length > 1;
  return (
    <li className="min-w-0">
      {/* Swipe sideways through the job. Focusable, so the arrow keys work too. */}
      <div role="group" aria-label={`${project.title}, ${project.media.length} ${several ? 'pictures' : 'picture'}`} tabIndex={several ? 0 : undefined} className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-[1.25rem]">
        {project.media.map((item) => (
          <Media key={item.file} item={item} several={several} />
        ))}
      </div>
      <h3 className="mt-5 font-display text-2xl text-primary">{project.title}</h3>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        By {project.contractor}. {project.area}, {project.year}
      </p>
    </li>
  );
}

function Media({ item, several }: { item: WorkMedia; several: boolean }) {
  // With several, the next one peeks in from the side to show there is more.
  const shape = `aspect-[4/3] shrink-0 snap-start rounded-[1.25rem] bg-primary object-cover ${several ? 'w-[88%]' : 'w-full'}`;
  return item.kind === 'photo' ? (
    <img src={file(item.file)} alt={item.alt} loading="lazy" className={shape} />
  ) : (
    // preload="none": a video costs the visitor no mobile data until they press play.
    <video src={file(item.file)} poster={file(item.poster)} aria-label={item.alt} controls playsInline preload="none" className={shape} />
  );
}

function Review({ review }: { review: WorkReview }) {
  return (
    <li>
      <figure className="flex h-full flex-col justify-between gap-5 border-t border-primary/25 pt-6">
        <blockquote className="text-lg leading-8 text-primary">“{review.quote}”</blockquote>
        <figcaption className="text-sm leading-6 text-muted-foreground">
          <span className="block font-semibold text-primary">{review.customer}, {review.area}</span>
          Customer of {review.contractor}, {review.year}
          {review.source ? (
            <a href={review.source} target="_blank" rel="noreferrer" className="block w-fit text-primary underline underline-offset-4">Read the original</a>
          ) : null}
        </figcaption>
      </figure>
    </li>
  );
}
