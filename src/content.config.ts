/**
 * Colecciones de contenido (spec §4, §37, §38). Presentación, datos y textos
 * van separados: los textos viven en src/content y las plantillas no cambian
 * al añadir localidades, servicios o casos.
 */
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const faq = z.object({ p: z.string(), r: z.string() });

const estado = z.enum(['draft', 'ready']).default('draft');

const tiposDeTrabajo = z.enum(['apertura', 'cambio-cerradura', 'cerrojo', 'bombin', 'alta-seguridad', 'otro']);

/**
 * Localidades: solo existen donde uno de nuestros cerrajeros trabaja en la
 * zona (spec §27) o, en barrios de Madrid capital, donde se va desde la sede
 * (2026-12-07): el barrio de la sede (`sede`) y los que se atienden desde ella
 * (`desde la sede`). Estos no cuentan como «zonas con cerrajero propio» ni
 * salen en el mapa. Nacen en draft y pasan a ready cuando cumplen los mínimos
 * de src/lib/gate.ts. El texto se escribe solo con datos de la empresa o
 * comprobados.
 */
const localidades = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/localidades' }),
  schema: ({ image }) =>
    z.object({
      nombre: z.string(),
      status: estado,
      cerrajeroPropio: z.boolean(),
      tipoPresencia: z.enum(['cerrajero del equipo', 'sede', 'desde la sede']).default('cerrajero del equipo'),
      /** Barrio o distrito de Madrid capital, no un municipio (schema.org: Place dentro de Madrid) */
      dentroDeMadrid: z.boolean().default(false),
      /** Solo las zonas con cerrajero propio salen en el mapa esquemático */
      grupoMapa: z.enum(['noroeste', 'oeste', 'sur', 'sureste', 'este']).optional(),
      ordenMapa: z.number().int().positive().optional(),
      seoTitle: z.string(),
      seoDescription: z.string(),
      intro: z.string().optional(),
      barrios: z.array(z.string()).default([]),
      observacionesLocales: z.array(z.string()).default([]),
      /** Preguntas reales de clientes de la zona, con su respuesta (spec §38) */
      faqs: z.array(faq).default([]),
      /** «Consejo para <zona>»: un consejo práctico real del cerrajero de la zona (v2.3) */
      consejo: z.string().optional(),
      /** Solo si la empresa lo mide (spec §38). Si no, no se muestra. */
      tiempoLlegada: z.string().optional(),
      /** Foto de la zona (vertical 3:4, ideal 1200×1600): va junto a la intro larga, bajo el hero */
      image: image().optional(),
      imageAlt: z.string().optional(),
      /** Autoría o licencia de la foto, si la pide (p. ej. Wikimedia Commons) */
      imageCredito: z.string().optional(),
      /** Altura (0-1) del recorte horizontal para compartir (scripts/og-localidades.mjs) */
      imageOgFoco: z.number().min(0).max(1).optional(),
      nearby: z.array(reference('localidades')).default([]),
      updatedAt: z.coerce.date(),
    }).superRefine((d, ctx) => {
      // Cerrajero propio = zona del mapa; sede o «desde la sede» = barrio de Madrid sin cerrajero propio
      if (d.cerrajeroPropio && d.tipoPresencia !== 'cerrajero del equipo')
        ctx.addIssue({ code: 'custom', message: 'Con cerrajeroPropio: true, tipoPresencia debe ser «cerrajero del equipo»' });
      if (d.cerrajeroPropio && (!d.grupoMapa || !d.ordenMapa))
        ctx.addIssue({ code: 'custom', message: 'Las zonas con cerrajero propio necesitan grupoMapa y ordenMapa (salen en el mapa)' });
      if (d.tipoPresencia !== 'cerrajero del equipo' && !d.dentroDeMadrid)
        ctx.addIssue({ code: 'custom', message: 'La sede y los barrios atendidos desde ella son de Madrid capital: dentroDeMadrid: true' });
    }),
});

const servicios = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/servicios' }),
  schema: ({ image }) =>
    z.object({
      titulo: z.string(),
      h1: z.string(),
      status: estado,
      seoTitle: z.string(),
      seoDescription: z.string(),
      resumen: z.string(),
      intro: z.string(),
      proceso: z.array(z.string()).default([]),
      /** Preguntas frecuentes visibles (con microdatos FAQPage). Solo con datos de la empresa */
      faqs: z.array(faq).default([]),
      tiposDeCaso: z.array(tiposDeTrabajo).default([]),
      relacionados: z.array(reference('servicios')).default([]),
      image: image().optional(),
      imageAlt: z.string().optional(),
      orden: z.number().int().default(99),
      updatedAt: z.coerce.date(),
    }),
});

/**
 * «Trabajos reales» (spec §37). Un caso = una foto real + tipo + zona + qué se
 * hizo, aportado por la empresa. Sin verificado: true no se publica.
 */
const casos = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/casos' }),
  schema: ({ image }) =>
    z.object({
      localidad: reference('localidades'),
      tipo: tiposDeTrabajo,
      barrio: z.string().optional(),
      fecha: z.coerce.date().optional(),
      foto: image(),
      alt: z.string().min(15),
      resumen: z.string().min(30),
      verificado: z.literal(true),
    }),
});

/**
 * Blog (2026-12-31). Cada noticia es un .md; el nombre del fichero es su URL
 * (/blog/<fichero>/). Los datos que se citan llevan su fuente al final del
 * texto. En draft no se genera la página.
 */
const blog = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      titulo: z.string(),
      status: estado,
      seoTitle: z.string(),
      seoDescription: z.string(),
      /** Una o dos frases para la tarjeta del listado */
      resumen: z.string(),
      publicado: z.coerce.date(),
      updatedAt: z.coerce.date(),
      image: image(),
      imageAlt: z.string(),
      /** Altura (0-1) del recorte horizontal para compartir (npm run og) */
      imageOgFoco: z.number().min(0).max(1).optional(),
      relacionados: z.array(reference('servicios')).default([]),
    }),
});

export const collections = { localidades, servicios, casos, blog };
