// Extract Japan from Natural Earth 1:10m (public domain, via the world-atlas npm package)
const fs = require('fs');
const path = require('path');
const topojson = require(process.argv[2] + '/topojson-client');
const world = require(process.argv[2] + '/world-atlas/countries-10m.json');
const countries = topojson.feature(world, world.objects.countries);
const jp = countries.features.find((f) => f.properties.name === 'Japan');
if (!jp) throw new Error('Japan not found');
const out = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { name: 'Japan', source: 'Natural Earth 1:10m Admin 0 (public domain) via world-atlas' }, geometry: jp.geometry }] };
fs.writeFileSync(process.argv[3], JSON.stringify(out));
console.log('polygons:', jp.geometry.coordinates.length);
