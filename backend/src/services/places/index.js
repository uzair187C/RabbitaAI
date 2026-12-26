import { createGooglePlaces } from './google.js';
import { createSamplePlaces } from './sample.js';

export const createPlaces = (config) =>
  config.GOOGLE_MAPS_API_KEY ? createGooglePlaces(config.GOOGLE_MAPS_API_KEY) : createSamplePlaces();
