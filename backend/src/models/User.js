import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, unique: true },
    email: String,
    name: String,
    phone: String,
    bio: { type: String, default: '' },
    preferences: {
      radiusKm: { type: Number, default: 5 },
      priceRange: { type: String, default: 'mid' },
      minRating: { type: Number, default: 4 },
      defaultArea: String,
      defaultLat: Number,
      defaultLng: Number,
      exactAddress: String,
      timing: [String],
      language: { type: String, default: 'English' },
    },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);

export function isProfileComplete(user) {
  const p = user.preferences ?? {};
  return Boolean(user.name && user.phone && p.exactAddress && p.defaultLat != null && p.defaultLng != null);
}

export function serializeUser(user) {
  const p = user.preferences ?? {};
  return {
    name: user.name ?? '',
    email: user.email ?? '',
    phone: user.phone ?? '',
    bio: user.bio ?? '',
    preferences: {
      radiusKm: p.radiusKm ?? 5,
      priceRange: p.priceRange ?? 'mid',
      minRating: p.minRating ?? 4,
      defaultArea: p.defaultArea ?? '',
      defaultLat: p.defaultLat ?? null,
      defaultLng: p.defaultLng ?? null,
      exactAddress: p.exactAddress ?? '',
      timing: [...(p.timing ?? [])],
      language: p.language ?? 'English',
    },
    profileComplete: isProfileComplete(user),
  };
}
