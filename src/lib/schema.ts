/**
 * JSON-LD (spec §14). Una sola entidad de negocio con @id estable; el resto
 * de páginas la referencian. Sin AggregateRating ni Review (spec §18). Las
 * preguntas frecuentes de la Home llevan microdatos FAQPage en el propio
 * HTML (Faq.astro), no JSON-LD.
 */
import { site, absoluta } from '@data/site';

export const ID_NEGOCIO = absoluta('/#business');

/** Zona atendida: municipio (City) o barrio/distrito de Madrid capital (Place dentro de Madrid) */
export interface ZonaSchema {
  nombre: string;
  dentroDeMadrid?: boolean;
}

const MADRID = { '@type': 'City', name: 'Madrid' } as const;

export const lugar = (z: ZonaSchema) =>
  z.dentroDeMadrid
    ? { '@type': 'Place' as const, name: z.nombre, containedInPlace: MADRID }
    : { '@type': 'City' as const, name: z.nombre };

/** Entidad completa del negocio: solo en la Home */
export function negocio(zonasReady: ZonaSchema[]) {
  const areaServed = [{ '@type': 'AdministrativeArea' as const, name: 'Madrid' }, ...zonasReady.map(lugar)];

  return {
    '@context': 'https://schema.org',
    '@type': 'Locksmith',
    '@id': ID_NEGOCIO,
    name: site.nombre,
    alternateName: [site.marca],
    url: absoluta('/'),
    telephone: site.telefonoLink,
    image: [absoluta(site.imagenOg)],
    logo: absoluta(site.logo),
    sameAs: [site.perfilGoogle],
    foundingDate: String(site.fundacion),
    areaServed,
    knowsLanguage: ['es'],
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '00:00',
        closes: '23:59',
      },
    ],
    // address y geo: decisión pendiente (TODO-CLIENTE, spec §14). No se inventan.
    ...(site.publicarDireccionEnSchema
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: site.legal.calle,
            postalCode: site.legal.cp,
            addressLocality: site.legal.ciudad,
            addressRegion: site.legal.provincia,
            addressCountry: 'ES',
          },
        }
      : {}),
  };
}

/**
 * El sitio web (solo en la Home). Es la señal principal que usa Google para el
 * nombre del sitio en los resultados: name debe coincidir con og:site_name y
 * con el name del negocio. alternateName, por orden de preferencia; el dominio
 * va el último, como respaldo (Google Search Central, «Nombres de sitio»).
 */
export function sitioWeb() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': absoluta('/#website'),
    name: site.nombre,
    alternateName: [site.marca, new URL(site.dominio).hostname],
    url: absoluta('/'),
    inLanguage: 'es',
    publisher: { '@id': ID_NEGOCIO },
  };
}

export function servicio(opts: { nombre: string; descripcion: string; ruta: string; area?: string; areaEnMadrid?: boolean }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': absoluta(`${opts.ruta}#servicio`),
    serviceType: opts.nombre,
    name: opts.nombre,
    description: opts.descripcion,
    url: absoluta(opts.ruta),
    provider: { '@id': ID_NEGOCIO },
    areaServed: opts.area
      ? lugar({ nombre: opts.area, dentroDeMadrid: opts.areaEnMadrid })
      : { '@type': 'AdministrativeArea', name: 'Madrid' },
  };
}

/** Página «Quiénes somos»: describe al negocio por su @id */
export function paginaSobreNosotros(opts: { nombre: string; descripcion: string; ruta: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': absoluta(`${opts.ruta}#pagina`),
    name: opts.nombre,
    description: opts.descripcion,
    url: absoluta(opts.ruta),
    inLanguage: 'es',
    about: { '@id': ID_NEGOCIO },
  };
}

/** Noticia del blog. El autor y el editor son la empresa, por su @id */
export function noticia(opts: {
  titulo: string;
  descripcion: string;
  ruta: string;
  imagen: string;
  publicado: Date;
  actualizado: Date;
}) {
  const empresa = { '@type': 'Organization', '@id': ID_NEGOCIO, name: site.nombre, url: absoluta('/') };
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': absoluta(`${opts.ruta}#noticia`),
    headline: opts.titulo,
    description: opts.descripcion,
    url: absoluta(opts.ruta),
    mainEntityOfPage: absoluta(opts.ruta),
    image: [absoluta(opts.imagen)],
    datePublished: opts.publicado.toISOString(),
    dateModified: opts.actualizado.toISOString(),
    inLanguage: 'es',
    author: empresa,
    publisher: { ...empresa, logo: { '@type': 'ImageObject', url: absoluta(site.logo) } },
  };
}

export interface Miga {
  nombre: string;
  ruta: string;
}

export function migas(items: Miga[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.nombre,
      item: absoluta(item.ruta),
    })),
  };
}
