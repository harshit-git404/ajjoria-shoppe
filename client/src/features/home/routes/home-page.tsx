import { Link } from 'react-router-dom';

import { ContactForm } from '@/features/contact/contact-form';
import { contactEmail, createContactUrl, whatsappLabel } from '@/features/contact/contact-channel';
import { DayEvening } from '@/features/home/components/day-evening';
import { RoomHero } from '@/features/home/components/room-hero';
import { ContractorWork } from '@/features/work/contractor-work';
import { lookImage, services } from '@/features/studio/data/services';

const steps = [
  { title: 'Design it here', body: 'Choose materials, colours and sizes. Add every room you like to one project.' },
  { title: 'We visit, free', body: 'We come to your home in Dehradun with real samples, measure, and give you a written quote for the exact design.' },
  { title: 'We get it done', body: 'We manage the carpenters, electricians and installers. You only ever call us.' },
];

// Column spans for a 6-column grid: a wide pair, a row of three, then a closing pair.
const spans = ['md:col-span-4', 'md:col-span-2', 'md:col-span-2', 'md:col-span-2', 'md:col-span-2', 'md:col-span-3', 'md:col-span-3'];

export function HomePage() {
  return (
    <div>
      <RoomHero />

      <section id="services" className="mx-auto max-w-[1600px] px-4 py-20 md:px-8 md:py-28">
        <div className="mb-12 grid gap-4 md:grid-cols-[1.2fr_1fr] md:items-end">
          <h2 className="max-w-2xl text-balance font-display text-4xl leading-tight text-primary md:text-5xl">Everything except the construction.</h2>
          <p className="max-w-lg text-base leading-7 text-muted-foreground md:justify-self-end">Open any service to design it live in 3D. Start with one wall or bring us the whole home.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-6">
          {services.map((service, index) => (
            <Link key={service.slug} to={`/services/${service.slug}`} className={`group relative h-[320px] overflow-hidden rounded-[1.25rem] bg-primary md:h-[420px] ${spans[index]}`}>
              <img
                // The hero already shows the first interior look, so its card shows a different one.
                src={lookImage(service, service.looks[service.slug === 'interior-design' ? 4 : 0].id)}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-primary/95 via-primary/25 via-45% to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-6 text-white md:p-7">
                <span className="block font-display text-3xl">{service.name}</span>
                <span className="mt-1.5 block max-w-sm text-sm leading-6 text-white/84">{service.short}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="hero-gradient text-white">
        <div className="mx-auto grid max-w-[1600px] items-center gap-10 px-4 py-16 md:px-8 md:py-24 lg:grid-cols-[1.45fr_1fr] lg:gap-16">
          <img src={`${import.meta.env.BASE_URL}looks/your-wall.webp`} alt="A plain painted wall on the left, and the same wall with fluted walnut panels on the right" width={1500} height={1000} loading="lazy" className="w-full rounded-[1.25rem]" />
          <div className="space-y-6">
            <h2 className="section-heading text-balance">Now try it on your own wall.</h2>
            <p className="max-w-md text-base leading-7 text-white/80">Take a photo of your room and see real 3D panels on your wall, behind your sofa, in your light. The photo stays on your phone.</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/your-wall" className="rounded-full bg-[#e7c185] px-7 py-4 text-sm font-semibold text-[#281900] hover:bg-[#edd09d]">
                Try it on your wall
              </Link>
              <Link to="/your-ceiling" className="rounded-full border border-white/35 px-7 py-4 text-sm font-semibold text-white hover:bg-white/10">
                Or your ceiling
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f5f3f2] py-20 md:py-28">
        <div className="container-luxury">
          <div className="mb-10 max-w-2xl space-y-4">
            <h2 className="section-heading text-primary">You live in it after sunset too.</h2>
            <p className="text-base leading-7 text-muted-foreground">Colours that glow at noon can turn flat under a tube light. Every design here can be checked by day and by evening. Drag to try it.</p>
          </div>
          <DayEvening />
        </div>
      </section>

      <section className="container-luxury py-20 md:py-28">
        <h2 className="section-heading mb-12 text-primary">From screen to finished room</h2>
        <ol className="grid gap-10 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="border-t border-primary/25 pt-6">
              <h3 className="font-display text-2xl text-primary">
                {index + 1}. {step.title}
              </h3>
              <p className="mt-3 text-base leading-7 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <ContractorWork />

      <section id="contact" className="hero-gradient">
        <div className="container-luxury grid items-start gap-12 py-20 md:grid-cols-[0.8fr_1.2fr] md:py-28">
          <div className="space-y-6 text-white">
            <h2 className="section-heading">Tell us about your home.</h2>
            <p className="text-base leading-7 text-white/80">A rough idea is enough. Tell us your area in Dehradun, which rooms, and when you’d like to start. The home visit is free.</p>
            {whatsappLabel ? (
              <a href={createContactUrl('Hello Ajjoria, I would like to know more.')} target="_blank" rel="noreferrer" className="block w-fit text-xl text-[#e7c185] underline underline-offset-4">
                WhatsApp {whatsappLabel}
              </a>
            ) : null}
            <a href={`mailto:${contactEmail}`} className="block w-fit text-base text-[#e7c185] underline underline-offset-4">
              {contactEmail}
            </a>
            <p className="text-base text-white/80">Dehradun, India</p>
          </div>
          <ContactForm topics={['Not sure yet', ...services.map((service) => service.name)]} />
        </div>
      </section>
    </div>
  );
}
