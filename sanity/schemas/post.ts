import { defineField, defineType } from 'sanity'

export const postSchema = defineType({
  name: 'post',
  title: 'Blog Post',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Titre',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title' },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'status',
      title: 'Statut',
      type: 'string',
      options: {
        list: [
          { title: 'Brouillon', value: 'draft' },
          { title: 'Programmé (en ligne à la date de publication)', value: 'scheduled' },
          { title: 'Publié', value: 'published' },
        ],
        layout: 'radio',
      },
      initialValue: 'draft',
    }),
    defineField({
      name: 'excerpt',
      title: 'Extrait',
      description: 'Résumé affiché dans les listes (max 160 caractères)',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'seoTitle',
      title: 'Titre Google',
      description: 'Titre affiché dans Google (50 à 60 caractères). Vide = titre de l\'article.',
      type: 'string',
    }),
    defineField({
      name: 'body',
      title: 'Corps de l\'article (Markdown)',
      type: 'text',
      rows: 25,
    }),
    defineField({
      name: 'tags',
      title: 'Tags',
      type: 'array',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
    }),
    defineField({
      name: 'youtubeUrl',
      title: 'URL YouTube',
      type: 'url',
    }),
    defineField({
      name: 'coverImageUrl',
      title: 'Image de couverture (URL)',
      description: 'Auto-remplie depuis la miniature YouTube',
      type: 'url',
    }),
    defineField({
      name: 'instagramUrl',
      title: 'URL Instagram',
      type: 'url',
    }),
    defineField({
      name: 'video',
      title: 'Vidéo YouTube (remplie automatiquement)',
      type: 'object',
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({ name: 'id', title: 'ID', type: 'string' }),
        defineField({ name: 'title', title: 'Titre', type: 'string' }),
        defineField({ name: 'uploadDate', title: 'Mise en ligne', type: 'string' }),
        defineField({ name: 'duration', title: 'Durée (ISO 8601)', type: 'string' }),
        defineField({ name: 'short', title: 'Format vertical', type: 'boolean' }),
      ],
    }),
    defineField({
      name: 'sources',
      title: 'Vidéos utilisées (évite de refaire un article)',
      type: 'array',
      of: [{ type: 'string' }],
      readOnly: true,
    }),
    defineField({
      name: 'quality',
      title: 'Contrôles automatiques',
      type: 'text',
      rows: 4,
      readOnly: true,
    }),
    defineField({
      name: 'publishedAt',
      title: 'Date de publication',
      type: 'datetime',
      options: { dateFormat: 'DD/MM/YYYY', timeFormat: 'HH:mm' },
    }),
  ],
  preview: {
    select: { title: 'title', status: 'status', date: 'publishedAt' },
    prepare({ title, status, date }) {
      const statusLabel = status === 'published' ? '✓' : status === 'scheduled' ? '⏱' : '✎'
      const dateStr = date ? new Date(date).toLocaleDateString('fr-FR') : ''
      return { title: `${statusLabel} ${title}`, subtitle: dateStr }
    },
  },
})
