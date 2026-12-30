import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://lab.camiicode.dev',
  integrations: [
    starlight({
      title: 'Chispa ✦',
      description:
        'Documentación del lenguaje de programación Chispa: manual, biblioteca estándar, especificación, CLI y API.',
      defaultLocale: 'es',
      locales: {
        root: { label: 'Español', lang: 'es' },
      },
      favicon: '/favicon.svg',
      customCss: ['./src/styles/starlight.css'],
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/camiicode/Chispa',
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/camiicode/Chispa/edit/dev/',
      },
      sidebar: [
        {
          label: 'Empezar',
          items: [
            { label: 'Índice de la documentación', link: '/docs/' },
            { label: 'Presentación del proyecto', link: '/docs/readme/' },
            { label: 'Manual del lenguaje', link: '/docs/manual/' },
            { label: 'Recetario y errores frecuentes', link: '/docs/recetario/' },
            { label: 'Línea de comandos', link: '/docs/cli/' },
          ],
        },
        {
          label: 'Referencia',
          items: [
            { label: 'Biblioteca estándar', link: '/docs/biblioteca/' },
            { label: 'Especificación', link: '/docs/especificacion/' },
            { label: 'API de JavaScript', link: '/docs/api/' },
          ],
        },
        {
          label: 'Proyecto',
          items: [
            { label: 'Arquitectura', link: '/docs/arquitectura/' },
            { label: 'Cómo contribuir', link: '/docs/contribuir/' },
            { label: 'Hoja de ruta', link: '/docs/hoja-de-ruta/' },
            { label: 'Historial de cambios', link: '/docs/cambios/' },
            { label: 'Sitio web y GitHub Pages', link: '/docs/sitio/' },
            { label: 'Guía para agentes de IA', link: '/docs/agents/' },
          ],
        },
      ],
    }),
  ],
});
