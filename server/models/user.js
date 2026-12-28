const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    nickname: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    passwordSalt: { type: String, required: true },
    role: {
      type: String,
      enum: ['student', 'faculty', 'admin'],
      default: 'student',
    },
    collegeName: {
      type: String,
      required: true,
      default: 'Dr. Kalaignar Government Arts College, Kulithalai',
      trim: true,
    },
    department: { type: String, required: true, trim: true },
    // Keep this as text: 17-digit values exceed JavaScript's safe integer range.
    registerNumber: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      match: [/^\d{17}$/, 'Register number must contain exactly 17 digits.'],
    },
    batch: { type: String, default: '2026', trim: true },
    bio: { type: String, default: '', maxlength: 300 },
    avatarUrl: { type: String, default: '' },

    // Strictly Private Fields (Owner & Admin Verification Only)
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
      match: [/^\+91\d{10}$/, 'Phone number must be a +91 number followed by 10 digits.'],
    },
    idCardUrl: { type: String, required: true },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    rejectionReason: { type: String, default: '' },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, default: '' },

    // Social Graph
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Appearance & Theme Preferences (matches Appearance & Theme mockup)
    themePreferences: {
      mode: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
      accent: {
        type: String,
        enum: ['navy-emerald', 'slate-blue', 'high-contrast', 'forest-green'],
        default: 'navy-emerald',
      },
      chatWallpaper: {
        type: String,
        enum: ['solid', 'grid', 'dots'],
        default: 'solid',
      },
      density: {
        type: String,
        enum: ['compact', 'comfortable', 'spacious'],
        default: 'comfortable',
      },
      fontSize: { type: Number, enum: [14, 16, 18, 20], default: 16 },
      monoCode: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

/**
 * Returns only verified public academic identifiers (never phoneNumber, idCardUrl, or 2FA secret).
 */
userSchema.methods.toPublicProfile = function () {
  return {
    _id: this._id,
    fullName: this.fullName,
    nickname: this.nickname,
    role: this.role,
    collegeName: this.collegeName,
    department: this.department,
    registerNumber: this.registerNumber,
    batch: this.batch,
    bio: this.bio,
    avatarUrl: this.avatarUrl,
    verificationStatus: this.verificationStatus,
    followersCount: this.followers?.length || 0,
    followingCount: this.following?.length || 0,
    followers: this.followers,
    following: this.following,
    createdAt: this.createdAt,
  };
};

/**
 * Returns owner-only account settings payload (omits passwordHash, passwordSalt, and raw twoFactorSecret).
 */
userSchema.methods.toPrivateAccount = function () {
  return {
    ...this.toPublicProfile(),
    email: this.email,
    phoneNumber: this.phoneNumber,
    idCardUrl: this.idCardUrl,
    rejectionReason: this.rejectionReason,
    twoFactorEnabled: this.twoFactorEnabled,
    themePreferences: this.themePreferences,
  };
};

module.exports = mongoose.model('User', userSchema);
