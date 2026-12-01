import {Map, TileLayer, Control, DomUtil, DomEvent, Marker } from 'leaflet';
import { GeoSearchControl, OpenStreetMapProvider } from 'leaflet-geosearch';
const provider = new OpenStreetMapProvider();
const searchConstrol = new GeoSearchControl({
        provider: provider,
});

const map = new Map('map').setView([33.2148, -97.1331], 13);
new TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);
map.addControl(searchConstrol);

map.on('contextmenu', (e) => {
	new Marker(e.latlng).addTo(map);
});