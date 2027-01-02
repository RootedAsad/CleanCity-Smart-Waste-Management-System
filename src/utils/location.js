function text(value) {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).trim()
    : '';
}

export function formatNominatimAddress(address) {
  if (!address || typeof address !== 'object') return '';

  const street = [
    text(address.house_number),
    text(address.road || address.street || address.pedestrian || address.residential || address.footway),
  ].filter(Boolean).join(' ');
  const parts = [
    street,
    text(address.neighbourhood),
    text(address.quarter),
    text(address.locality),
    text(address.hamlet),
    text(address.suburb),
    text(address.city_district),
    text(address.city || address.town || address.village || address.municipality),
    text(address.district),
    text(address.county),
    text(address.state_district),
    text(address.state || address.province),
    text(address.postcode),
    text(address.country),
  ].filter(Boolean);

  return parts.filter((part, index) =>
    parts.findIndex((candidate) => candidate.toLowerCase() === part.toLowerCase()) === index
  ).join(', ');
}
