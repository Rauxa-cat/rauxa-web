const RESTIAL_SITE = 'https://rauxa-lab.restial.es';

// The booking engine. `location` is the restaurant's slug in Restial.
export const RESTIAL = {
  location: 'rauxa-lab',
  embedUrl: `${RESTIAL_SITE}/embed.js`,
  privacyUrl: 'https://restial.es/legal/privacidad',
};

const ADDRESS = {
  street: 'Avinguda de Cerdanyola, 52',
  postalCode: '08172',
  locality: 'Sant Cugat del Vallès',
  region: 'Barcelona',
};

export const LAB = {
  address: ADDRESS,
  // Portal 52 as CartoCiudad and the ICGC geocode it; OpenStreetMap only knows
  // the street, and its centroid lands a block away.
  coordinates: [2.09115, 41.47382] as [number, number],
  // The place id routes to the Google listing, not just the street number;
  // Google still requires `destination` alongside it, as a fallback.
  directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `Rauxa Lab, ${ADDRESS.street}, ${ADDRESS.postalCode} ${ADDRESS.locality}`,
  )}&destination_place_id=ChIJhd8wPQCXpBIRC6hbzdjyf40`,
  phoneE164: '+34647250728',
  googleMapsUrl: 'https://maps.app.goo.gl/2h1L8gqj5xnxW64d6',
  // Must match the Google Maps listing; change both together.
  openingHours: [
    {
      days: ['Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '12:00',
      closes: '23:00',
    },
    { days: ['Sunday'], opens: '12:00', closes: '18:00' },
  ],
  anchors: { menu: 'carta', booking: 'reservar', location: 'ubicacion' },
  bookingUrl: (locale: string) =>
    `${RESTIAL_SITE}/${RESTIAL.location}/book?lang=${locale}`,
};
