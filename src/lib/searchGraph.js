import { SITE_URL, publicRoutes, servicePages } from './siteRoutes.js'

export function searchGraph(page) {
  const home = SITE_URL + '/'
  const agency = { '@id': home + '#organization' }
  const site = { '@id': home + '#website' }
  const url = SITE_URL + page.path
  const graph = [
    {
      '@type': 'Organization', ...agency, name: 'Ascore Creative',
      legalName: 'ASCORE CREATIVE FZC LLC', url: home,
      description: publicRoutes.find(route => route.id === 'home').description,
      logo: SITE_URL + '/ascore-logo-official.png',
      sameAs: ['https://www.instagram.com/ascore.creative/'],
      email: 'info@ascore.ae', telephone: '+971543878726',
      address: { '@type': 'PostalAddress', addressLocality: 'Ajman', addressCountry: 'AE' },
      areaServed: ['Dubai', 'Ajman', 'United Arab Emirates']
    },
    { '@type': 'WebSite', ...site, url: home, name: 'Ascore Creative', alternateName: 'Ascore', publisher: agency },
  ]
  const document = {
    '@type': ({ about: 'AboutPage', contact: 'ContactPage', services: 'CollectionPage', work: 'CollectionPage' })[page.id] || 'WebPage',
    '@id': url + '#webpage', url, name: page.title, description: page.description,
    isPartOf: site, publisher: agency, inLanguage: 'en'
  }
  if (page.service) {
    document.mainEntity = {
      '@type': 'Service', '@id': url + '#service', url, name: page.label,
      description: page.description, provider: agency, areaServed: 'United Arab Emirates'
    }
  } else if (page.id === 'services') {
    document.mainEntity = { '@type': 'ItemList', itemListElement: servicePages.map((service, i) => ({
      '@type': 'ListItem', position: i + 1, name: service.name, url: SITE_URL + service.path
    })) }
  } else if (['home', 'about', 'contact'].includes(page.id)) {
    document.about = agency
  }
  if (page.path !== '/') {
    const crumbs = [['Home', '/'], ...(page.service ? [['Services', '/services/']] : []), [page.label, page.path]]
    document.breadcrumb = { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, path], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: SITE_URL + path
    })) }
  }
  return { '@context': 'https://schema.org', '@graph': [...graph, document] }
}
